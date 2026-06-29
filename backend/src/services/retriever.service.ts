import { AppDataSource } from '../config/data-source.js'
import { env } from '../config/env.js'
import { KnowledgeBase } from '../entities/KnowledgeBase.js'
import { KnowledgeChunk } from '../entities/KnowledgeChunk.js'
import { similaritySearchWithScore } from './vector-store.service.js'

const chunkRepo = () => AppDataSource.getRepository(KnowledgeChunk)
const knowledgeRepo = () => AppDataSource.getRepository(KnowledgeBase)

export interface RetrievedChunk {
  chunkId: string
  vectorId: string | null
  kbId: string
  fileName: string
  chunkIndex: number | null
  content: string
  score: number
  metadata: unknown
}

function toStringId(value: unknown) {
  if (value === null || value === undefined) return ''
  return String(value)
}

function normalizeScore(score: number) {
  // Milvus/LangChain exposes the raw vector-store score. For COSINE search this is
  // usually higher-is-better, but keeping it raw makes debugging retrieval easier.
  return Number.isFinite(score) ? score : 0
}

function extractFileName(chunk: KnowledgeChunk, kbNameById: Map<string, string>) {
  const metadata = chunk.metadata
  if (metadata && typeof metadata === 'object' && 'fileName' in metadata) {
    const fileName = String((metadata as { fileName?: unknown }).fileName ?? '').trim()
    if (fileName) return fileName
  }
  return kbNameById.get(chunk.kbId) ?? `knowledge-${chunk.kbId}`
}

function buildContext(chunks: RetrievedChunk[]) {
  let usedChars = 0
  const selected: RetrievedChunk[] = []

  for (const chunk of chunks) {
    if (usedChars >= env.rag.maxContextChars) break
    const remaining = env.rag.maxContextChars - usedChars
    const content =
      chunk.content.length > remaining ? `${chunk.content.slice(0, Math.max(0, remaining - 20))}\n...` : chunk.content

    selected.push({ ...chunk, content })
    usedChars += content.length
  }

  return selected
}

/**
 * Custom enterprise-style retriever.
 *
 * Framework retrievers can do a simple similarity search, but real knowledge
 * systems usually need business rules around the search: selected knowledge
 * bases, ready/deleted status, source packaging, de-duplication, and context
 * length control. Keeping that logic here makes the RAG orchestration service
 * read like a workflow instead of a pile of vector-store details.
 */
export async function retrieveRelevantChunks(params: {
  query: string
  kbIds?: string[]
  topK?: number
  candidateK?: number
}) {
  const topK = params.topK ?? env.rag.topK
  const candidateK = Math.max(params.candidateK ?? env.rag.candidateK, topK)
  const vectorHits = await similaritySearchWithScore({
    query: params.query,
    k: candidateK,
    kbIds: params.kbIds
  })

  const vectorIds = vectorHits
    .map(([doc]) => toStringId(doc.metadata.vectorId))
    .filter(Boolean)

  if (vectorIds.length === 0) return []

  const chunks = await chunkRepo()
    .createQueryBuilder('chunk')
    .where('chunk.vectorId IN (:...vectorIds)', { vectorIds })
    .getMany()

  const chunksByVectorId = new Map(chunks.map((chunk) => [chunk.vectorId, chunk]))
  const kbIds = [...new Set(chunks.map((chunk) => chunk.kbId))]
  const readyKnowledgeBases =
    kbIds.length === 0
      ? []
      : await knowledgeRepo()
          .createQueryBuilder('kb')
          .where('kb.id IN (:...kbIds)', { kbIds })
          .andWhere('kb.deleted = 0')
          .andWhere('kb.status = :status', { status: 'ready' })
          .getMany()

  const readyKbIds = new Set(readyKnowledgeBases.map((kb) => kb.id))
  const kbNameById = new Map(readyKnowledgeBases.map((kb) => [kb.id, kb.name]))
  const deduped = new Map<string, RetrievedChunk>()

  for (const [doc, rawScore] of vectorHits) {
    const vectorId = toStringId(doc.metadata.vectorId)
    const chunk = chunksByVectorId.get(vectorId)
    if (!chunk || !readyKbIds.has(chunk.kbId)) continue

    const score = normalizeScore(rawScore)
    if (env.rag.scoreThreshold > 0 && score < env.rag.scoreThreshold) continue
    if (deduped.has(chunk.id)) continue

    deduped.set(chunk.id, {
      chunkId: chunk.id,
      vectorId: chunk.vectorId,
      kbId: chunk.kbId,
      fileName: extractFileName(chunk, kbNameById),
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      score,
      metadata: chunk.metadata
    })
  }

  return buildContext([...deduped.values()].slice(0, topK))
}
