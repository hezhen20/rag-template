import { Router } from 'express'
import {
  changeMcpToolStatus,
  getMcpToolDetail,
  getMcpToolList,
  getMcpToolStats,
  runMcpToolTest
} from '../controllers/mcp.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()

router.use(requireAuth)
router.get('/tools', asyncHandler(getMcpToolList))
router.get('/tools/:id', asyncHandler(getMcpToolDetail))
router.put('/tools/:id/status', asyncHandler(changeMcpToolStatus))
router.post('/tools/:id/test', asyncHandler(runMcpToolTest))
router.get('/stats', asyncHandler(getMcpToolStats))

export default router
