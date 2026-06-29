import { AppDataSource } from '../config/data-source.js'
import { Conversation } from '../entities/Conversation.js'
import { Message } from '../entities/Message.js'
import { HttpError } from '../utils/http-error.js'
import { streamDeepSeekChat, type ChatMessage } from './llm.service.js'
import { retrieveRelevantChunks, type RetrievedChunk } from './retriever.service.js'

const conversationRepo = () => AppDataSource.getRepository(Conversation)
const messageRepo = () => AppDataSource.getRepository(Message)

export interface RagEventMap {
  meta: {
    conversationId: number
    userMessageId: number
  }
  rewrite: {
    rewritten: string
    fromCache: boolean
  }
  retrieval: {
    totalCount: number
    topK: number
  }
  token: {
    content: string
  }
  done: {
    conversationId: number
    messageId: number
    sources: RagSource[]
    retrievalLog: RagRetrievalLog
  }
}

export interface RagSource {
  chunkId: number
  kbId: number
  fileName: string
  chunkIndex: number | null
  score: number
  content: string
}

export interface RagRetrievalLog {
  query: string
  rewrittenQuery: string
  retrieved: RagSource[]
}

export type RagEventName = keyof RagEventMap

export type RagEventSender = <T extends RagEventName>(event: T, data: RagEventMap[T]) => void

function parseKbIds(raw?: string) {
  return raw
    ?.split(',')
    .map((id) => id.trim())
    .filter(Boolean)
}

function toNumberId(value: string) {
  return Number(value)
}

function buildTitle(message: string) {
  return message.trim().slice(0, 40) || '新会话'
}

async function getOrCreateConversation(params: {
  userId: number
  message: string
  conversationId?: string
  kbIds?: string[]
}) {
  if (params.conversationId) {
    const existing = await conversationRepo().findOne({
      where: {
        id: params.conversationId,
        userId: String(params.userId),
        deleted: 0
      }
    })
    if (existing) return existing
  }

  return conversationRepo().save(
    conversationRepo().create({
      userId: String(params.userId),
      title: buildTitle(params.message),
      kbIds: params.kbIds?.length ? params.kbIds : null,
      messageCount: 0,
      lastActive: new Date(),
      deleted: 0
    })
  )
}

function buildSources(chunks: RetrievedChunk[]): RagSource[] {
  return chunks.map((chunk) => ({
    chunkId: toNumberId(chunk.chunkId),
    kbId: toNumberId(chunk.kbId),
    fileName: chunk.fileName,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
    content: chunk.content
  }))
}

function buildContextBlock(chunks: RetrievedChunk[]) {
  if (chunks.length === 0) return '未检索到可用知识库片段。'

  return chunks
    .map((chunk, index) => {
      const sourceNo = index + 1
      return [
        `[${sourceNo}] 文件：${chunk.fileName}`,
        `知识库ID：${chunk.kbId}，切片ID：${chunk.chunkId}，相似度：${chunk.score.toFixed(4)}`,
        chunk.content
      ].join('\n')
    })
    .join('\n\n---\n\n')
}

function buildMessages(question: string, rewrittenQuery: string, chunks: RetrievedChunk[]): ChatMessage[] {
  const context = buildContextBlock(chunks)
  return [
    {
      role: 'system',
      content: [
        '你是一个严谨的企业知识库问答助手。',
        '回答必须优先依据“知识库资料”。不要编造资料中不存在的事实。',
        '如果资料不足以回答问题，请明确说明“根据当前知识库资料无法确认”。',
        '回答尽量简洁、结构清晰；涉及资料依据时，用 [1]、[2] 这样的编号标注来源。'
      ].join('\n')
    },
    {
      role: 'user',
      content: [
        `用户原始问题：${question}`,
        `检索用问题：${rewrittenQuery}`,
        '',
        '知识库资料：',
        context,
        '',
        '请基于以上资料回答用户问题。'
      ].join('\n')
    }
  ]
}

/**
 * Query rewriting hook.
 *
 * First version keeps the original question unchanged. Keeping it as an
 * explicit step is useful because multi-turn RAG usually needs to turn vague
 * follow-up questions like “那它怎么配置？” into standalone retrieval queries.
 */
async function rewriteQuery(message: string) {
  return message.trim()
}

/**
 * Main RAG workflow for chat.
 *
 * Controller code should only translate HTTP/SSE concerns. This service owns
 * the business sequence: conversation, persistence, retrieval, prompt building,
 * streaming generation, and final assistant-message persistence.
 */
export async function streamRagChat(params: {
  userId: number
  message: string
  conversationId?: string
  kbIds?: string
  send: RagEventSender
}) {
  const startedAt = Date.now()
  const message = params.message.trim()
  if (!message) throw new HttpError(400, 'message不能为空')

  const kbIds = parseKbIds(params.kbIds)
  const conversation = await getOrCreateConversation({
    userId: params.userId,
    message,
    conversationId: params.conversationId,
    kbIds
  })

  const userMessage = await messageRepo().save(
    messageRepo().create({
      conversationId: conversation.id,
      role: 'user',
      content: message,
      feedback: 0
    })
  )

  params.send('meta', {
    conversationId: Number(conversation.id),
    userMessageId: Number(userMessage.id)
  })

  const rewrittenQuery = await rewriteQuery(message)
  params.send('rewrite', {
    rewritten: rewrittenQuery,
    fromCache: false
  })

  const retrievedChunks = await retrieveRelevantChunks({
    query: rewrittenQuery,
    kbIds
  })
  const sources = buildSources(retrievedChunks)
  const retrievalLog: RagRetrievalLog = {
    query: message,
    rewrittenQuery,
    retrieved: sources
  }

  params.send('retrieval', {
    totalCount: retrievedChunks.length,
    topK: retrievedChunks.length
  })

  let answer = ''
  const messages = buildMessages(message, rewrittenQuery, retrievedChunks)

  for await (const token of streamDeepSeekChat(messages)) {
    answer += token
    params.send('token', { content: token })
  }

  const assistantMessage = await messageRepo().save(
    messageRepo().create({
      conversationId: conversation.id,
      role: 'assistant',
      content: answer || '根据当前知识库资料无法生成回答。',
      sources,
      agentTrace: [
        { step: 'rewrite', query: rewrittenQuery },
        { step: 'retrieval', count: retrievedChunks.length }
      ],
      mcpCalls: [],
      reflectionLog: [],
      feedback: 0,
      responseTime: Date.now() - startedAt
    })
  )

  conversation.messageCount += 2
  conversation.lastActive = new Date()
  await conversationRepo().save(conversation)

  params.send('done', {
    conversationId: Number(conversation.id),
    messageId: Number(assistantMessage.id),
    sources,
    retrievalLog
  })
}
