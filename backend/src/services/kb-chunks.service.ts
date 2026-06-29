import { AppDataSource } from '../config/data-source.js'
import { KnowledgeChunk } from '../entities/KnowledgeChunk.js'
import { toNumber } from '../utils/mapper.js'
import { page } from '../utils/response.js'
import { HttpError } from '../utils/http-error.js'

const chunkRepo = () => AppDataSource.getRepository(KnowledgeChunk)

function chunkDto(item: KnowledgeChunk) {
  return {
    id: toNumber(item.id),
    kbId: toNumber(item.kbId),
    content: item.content,
    chunkIndex: item.chunkIndex,
    metadata: item.metadata ? JSON.stringify(item.metadata) : ''
  }
}

export async function listKnowledgeChunks(params: { kbId?: string; current: number; size: number }) {
  const { kbId, current, size } = params
  if (!kbId) throw new HttpError(400, 'kbId不能为空')

  const [records, total] = await chunkRepo().findAndCount({
    where: { kbId },
    skip: (current - 1) * size,
    take: size,
    order: { chunkIndex: 'ASC' }
  })

  return page(records.map(chunkDto), total, current, size)
}

export async function searchKnowledgeChunks(params: { kbId?: string; keyword?: string }) {
  const { kbId, keyword } = params
  if (!kbId || !keyword) throw new HttpError(400, 'kbId和keyword不能为空')

  const records = await chunkRepo()
    .createQueryBuilder('chunk')
    .where('chunk.kb_id = :kbId', { kbId })
    .andWhere('chunk.content LIKE :keyword', { keyword: `%${keyword}%` })
    .limit(20)
    .getMany()

  return records.map(chunkDto)
}

export async function getKnowledgeChunk(id: string) {
  const item = await chunkRepo().findOneBy({ id })
  if (!item) throw new HttpError(404, '切片不存在')
  return chunkDto(item)
}
