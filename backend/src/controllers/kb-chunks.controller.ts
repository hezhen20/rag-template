import type { Request, Response } from 'express'
import { getKnowledgeChunk, listKnowledgeChunks, searchKnowledgeChunks } from '../services/kb-chunks.service.js'
import { ok } from '../utils/response.js'

export async function getChunkList(req: Request, res: Response) {
  const current = Number(req.query.page ?? 1)
  const size = Number(req.query.size ?? 20)
  const data = await listKnowledgeChunks({
    kbId: req.query.kbId ? String(req.query.kbId) : undefined,
    current,
    size
  })
  return ok(res, data)
}

export async function searchChunks(req: Request, res: Response) {
  const data = await searchKnowledgeChunks({
    kbId: req.query.kbId ? String(req.query.kbId) : undefined,
    keyword: req.query.keyword ? String(req.query.keyword) : undefined
  })
  return ok(res, data)
}

export async function getChunkDetail(req: Request, res: Response) {
  const data = await getKnowledgeChunk(String(req.params.id))
  return ok(res, data)
}
