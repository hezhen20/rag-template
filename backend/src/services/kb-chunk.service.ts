import { AppDataSource } from '../config/data-source.js'
import { KnowledgeChunk } from '../entities/KnowledgeChunk.js'

const chunkRepo = () => AppDataSource.getRepository(KnowledgeChunk)

export interface SaveChunkInput {
  kbId: string
  content: string
  chunkIndex: number
  metadata: Record<string, unknown>
}

/**
 * 保存一批文档切片到 MySQL。
 *
 * 注意这里还没有写入 vectorId，因为向量库的主键需要和数据库 chunk id 关联。
 * 流程是：先保存 chunk 拿到数据库 id，再生成稳定的 vectorId，最后回写到 chunk 表。
 */
export async function saveChunks(chunks: SaveChunkInput[]): Promise<KnowledgeChunk[]> {
  if (chunks.length === 0) return []

  const entities = chunks.map((chunk) =>
    chunkRepo().create({
      kbId: chunk.kbId,
      content: chunk.content,
      chunkIndex: chunk.chunkIndex,
      metadata: chunk.metadata,
      vectorId: null
    })
  )

  return chunkRepo().save(entities)
}

/**
 * 把 Milvus 中使用的向量主键回写到 MySQL。
 *
 * 后续做问答检索时，Milvus 会返回这个 vectorId；系统可以再通过它定位到
 * MySQL 中的原始 chunk、知识库、文件名等业务信息。
 */
export async function updateChunkVectorIds(
  chunks: Array<Pick<KnowledgeChunk, 'id'>>,
  vectorIds: string[]
) {
  await Promise.all(
    chunks.map((chunk, index) => chunkRepo().update(chunk.id, { vectorId: vectorIds[index] }))
  )
}

/**
 * 重新处理文档前先删除旧切片，避免同一份文档重复切片导致检索结果混乱。
 *
 * 当前表没有 soft delete 字段，所以这里是物理删除。向量库的旧向量由
 * vectorStoreService.deleteByKbId 负责删除。
 */
export async function deleteChunksByKbId(kbId: string) {
  await chunkRepo().delete({ kbId })
}
