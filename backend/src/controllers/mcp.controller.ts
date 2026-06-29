import type { Request, Response } from 'express'
import { getMcpStats, getMcpTool, listMcpTools, testMcpTool, updateMcpToolStatus } from '../services/mcp.service.js'
import { ok } from '../utils/response.js'

export async function getMcpToolList(_req: Request, res: Response) {
  return ok(res, await listMcpTools())
}

export async function getMcpToolDetail(req: Request, res: Response) {
  return ok(res, await getMcpTool(String(req.params.id)))
}

export async function changeMcpToolStatus(req: Request, res: Response) {
  await updateMcpToolStatus(String(req.params.id), String(req.body?.status))
  return ok(res, null)
}

export async function runMcpToolTest(req: Request, res: Response) {
  return ok(res, await testMcpTool(String(req.params.id)))
}

export async function getMcpToolStats(_req: Request, res: Response) {
  return ok(res, await getMcpStats())
}
