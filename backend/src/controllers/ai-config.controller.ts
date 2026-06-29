import type { Request, Response } from 'express'
import {
  listAiConfigs,
  listAiModels,
  resetAiConfigGroup,
  resetAllAiConfigs,
  updateAiConfigs
} from '../services/ai-config.service.js'
import { ok } from '../utils/response.js'

export async function getAiConfigList(_req: Request, res: Response) {
  return ok(res, await listAiConfigs())
}

export async function batchUpdateAiConfigs(req: Request, res: Response) {
  await updateAiConfigs((req.body ?? {}) as Record<string, unknown>)
  return ok(res, null)
}

export async function resetAiConfigByGroup(req: Request, res: Response) {
  await resetAiConfigGroup(String(req.params.groupName))
  return ok(res, null)
}

export async function resetAiConfigs(_req: Request, res: Response) {
  await resetAllAiConfigs()
  return ok(res, null)
}

export async function getAiModels(_req: Request, res: Response) {
  return ok(res, listAiModels())
}
