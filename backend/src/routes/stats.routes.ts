import { Router } from 'express'
import {
  getDashboard,
  getHotKnowledge,
  getOverview,
  getResponseTime,
  getToolUsageDistribution,
  getTrend
} from '../controllers/stats.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()

router.use(requireAuth)
router.get('/dashboard', asyncHandler(getDashboard))
router.get('/overview', asyncHandler(getOverview))
router.get('/trend', asyncHandler(getTrend))
router.get('/hot-kb', asyncHandler(getHotKnowledge))
router.get('/tool-distribution', asyncHandler(getToolUsageDistribution))
router.get('/response-time', asyncHandler(getResponseTime))

export default router
