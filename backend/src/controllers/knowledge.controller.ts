import type { Request, Response } from 'express'
import {
  createKnowledgeBase,
  deleteKnowledgeBase,
  getKnowledgeBase,
  listKnowledgeBases,
  listKnowledgeCategories,
  reprocessKnowledgeBase,
  updateKnowledgeBase
} from '../services/knowledge.service.js'
import { ok } from '../utils/response.js'

export async function getKnowledgeList(req: Request, res: Response) {
  const current = Number(req.query.current ?? req.query.page ?? 1)
  const size = Number(req.query.size ?? 10)
  return ok(
    res,
    await listKnowledgeBases({
      current,
      size,
      category: req.query.category,
      status: req.query.status
    })
  )
}

export async function getKnowledgeCategories(_req: Request, res: Response) {
  return ok(res, await listKnowledgeCategories())
}

export async function uploadKnowledge(req: Request, res: Response) {
  const id = await createKnowledgeBase({
    file: req.file,
    userId: req.user!.userId,
    name: req.body?.name,
    category: req.body?.category,
    description: req.body?.description
  })
  return ok(res, id, '上传成功，等待后续解析处理')
}

export async function getKnowledgeDetail(req: Request, res: Response) {
  return ok(res, await getKnowledgeBase(String(req.params.id)))
}

export async function editKnowledge(req: Request, res: Response) {
  await updateKnowledgeBase(String(req.params.id), req.body ?? {})
  return ok(res, null)
}

export async function removeKnowledge(req: Request, res: Response) {
  await deleteKnowledgeBase(String(req.params.id))
  return ok(res, null)
}

export async function reprocessKnowledge(req: Request, res: Response) {
  await reprocessKnowledgeBase(String(req.params.id))
  return ok(res, null, '已重新提交处理')
}
