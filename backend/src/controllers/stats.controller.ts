import type { Request, Response } from 'express'
import { getDashboardStats, getOverviewStats, getResponseTimeStats, getToolDistribution } from '../services/stats.service.js'
import { ok } from '../utils/response.js'

export async function getDashboard(_req: Request, res: Response) {
  return ok(res, await getDashboardStats())
}

export async function getOverview(_req: Request, res: Response) {
  return ok(res, await getOverviewStats())
}

export async function getTrend(_req: Request, res: Response) {
  return ok(res, [])
}

export async function getHotKnowledge(_req: Request, res: Response) {
  return ok(res, [])
}

export async function getToolUsageDistribution(_req: Request, res: Response) {
  return ok(res, await getToolDistribution())
}

export async function getResponseTime(_req: Request, res: Response) {
  return ok(res, await getResponseTimeStats())
}
