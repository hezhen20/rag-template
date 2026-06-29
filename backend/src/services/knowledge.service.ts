import path from 'node:path'
import { AppDataSource } from '../config/data-source.js'
import { KnowledgeBase } from '../entities/KnowledgeBase.js'
import { toIso, toNumber } from '../utils/mapper.js'
import { page } from '../utils/response.js'
import { HttpError } from '../utils/http-error.js'
import { processDocument, resolveKnowledgeFilePath } from './document.service.js'

const knowledgeRepo = () => AppDataSource.getRepository(KnowledgeBase)

/** 修复 busboy/multer 对 UTF-8 文件名的 Latin-1 误读 */
function fixFileName(name: string): string {
  // 检测是否包含 Latin-1 高位字节误读特征（0x80-0xFF 范围的非 ASCII）
  if (/[\u0080-\u00ff]/.test(name)) {
    return Buffer.from(name, 'latin1').toString('utf8')
  }
  return name
}

function knowledgeDto(item: KnowledgeBase) {
  return {
    id: toNumber(item.id),
    name: item.name,
    category: item.category,
    description: item.description,
    fileUrl: item.fileUrl,
    fileType: item.fileType,
    fileSize: item.fileSize ? Number(item.fileSize) : null,
    chunkCount: item.chunkCount,
    status: item.status,
    errorMsg: item.errorMsg,
    userId: toNumber(item.userId),
    createTime: toIso(item.createTime),
    updateTime: toIso(item.updateTime)
  }
}

export async function listKnowledgeBases(params: {
  current: number
  size: number
  category?: unknown
  status?: unknown
}) {
  const { current, size, category, status } = params
  const qb = knowledgeRepo().createQueryBuilder('kb').where('kb.deleted = 0')

  if (category) qb.andWhere('kb.category = :category', { category })
  if (status) qb.andWhere('kb.status = :status', { status })

  const [records, total] = await qb
    .orderBy('kb.id', 'DESC')
    .skip((current - 1) * size)
    .take(size)
    .getManyAndCount()

  return page(records.map(knowledgeDto), total, current, size)
}

export async function listKnowledgeCategories() {
  const rows = await knowledgeRepo()
    .createQueryBuilder('kb')
    .select('DISTINCT kb.category', 'category')
    .where('kb.deleted = 0')
    .getRawMany<{ category: string | null }>()

  return rows.map((row) => row.category).filter(Boolean)
}

export async function createKnowledgeBase(params: {
  file?: Express.Multer.File
  userId: number
  name?: string
  category?: string
  description?: string
}) {
  const { file, userId, name, category, description } = params
  if (!file) throw new HttpError(400, '文件不能为空')

  const item = knowledgeRepo().create({
    name: fixFileName(name ?? file.originalname),
    category: category ?? '通用',
    description: description ?? null,
    fileUrl: `/uploads/knowledge/${file.filename}`,
    fileType: path.extname(fixFileName(file.originalname)).replace('.', '').toLowerCase(),
    fileSize: String(file.size),
    status: 'processing',
    userId: String(userId),
    deleted: 0
  })

  const saved = await knowledgeRepo().save(item)
  await processDocument(saved, {
    path: file.path,
    originalname: fixFileName(file.originalname),
    mimetype: file.mimetype
  })
  return Number(saved.id)
}

export async function getKnowledgeBase(id: string) {
  const item = await knowledgeRepo().findOne({ where: { id, deleted: 0 } })
  if (!item) throw new HttpError(404, '知识库不存在')
  return knowledgeDto(item)
}

export async function updateKnowledgeBase(
  id: string,
  payload: { name?: string; description?: string; category?: string }
) {
  await knowledgeRepo().update(id, payload)
}

export async function deleteKnowledgeBase(id: string) {
  await knowledgeRepo().update(id, { deleted: 1 })
}

export async function reprocessKnowledgeBase(id: string) {
  const item = await knowledgeRepo().findOne({ where: { id, deleted: 0 } })
  if (!item) throw new HttpError(404, '知识库不存在')

  await processDocument(item, {
    path: resolveKnowledgeFilePath(item),
    originalname: item.name
  })
}
