import { AppDataSource } from '../config/data-source.js'
import { Conversation } from '../entities/Conversation.js'
import { Message } from '../entities/Message.js'
import { toIso, toNumber } from '../utils/mapper.js'
import { page } from '../utils/response.js'

const conversationRepo = () => AppDataSource.getRepository(Conversation)
const messageRepo = () => AppDataSource.getRepository(Message)

function conversationDto(item: Conversation) {
  return {
    id: toNumber(item.id),
    title: item.title,
    userId: toNumber(item.userId),
    messageCount: item.messageCount,
    lastActive: toIso(item.lastActive),
    createTime: toIso(item.createTime)
  }
}

function messageDto(item: Message) {
  return {
    id: toNumber(item.id),
    conversationId: toNumber(item.conversationId),
    role: item.role,
    content: item.content,
    sources: item.sources,
    agentTrace: item.agentTrace,
    mcpCalls: item.mcpCalls,
    reflectionLog: item.reflectionLog,
    feedback: item.feedback,
    responseTime: item.responseTime,
    createTime: toIso(item.createTime)
  }
}

export async function listConversations(userId: number, current: number, size: number) {
  const [records, total] = await conversationRepo().findAndCount({
    where: { userId: String(userId), deleted: 0 },
    skip: (current - 1) * size,
    take: size,
    order: { lastActive: 'DESC', id: 'DESC' }
  })

  return page(records.map(conversationDto), total, current, size)
}

export async function listMessages(conversationId: string, current: number, size: number) {
  const [records, total] = await messageRepo().findAndCount({
    where: { conversationId },
    skip: (current - 1) * size,
    take: size,
    order: { createTime: 'ASC' }
  })

  return page(records.map(messageDto), total, current, size)
}

export async function deleteConversation(conversationId: string) {
  await conversationRepo().update(conversationId, { deleted: 1 })
}

export async function updateMessageFeedback(messageId: string, rating: number) {
  await messageRepo().update(messageId, { feedback: rating })
}

export async function getAgentTrace(messageId: string) {
  const message = await messageRepo().findOneBy({ id: messageId })
  return message?.agentTrace ?? []
}

export async function exportConversation(conversationId: string) {
  const records = await messageRepo().find({
    where: { conversationId },
    order: { createTime: 'ASC' }
  })

  return records.map((item) => `## ${item.role}\n\n${item.content}`).join('\n\n')
}
