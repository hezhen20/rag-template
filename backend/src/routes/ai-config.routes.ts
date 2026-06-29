import { Router } from 'express'
import {
  batchUpdateAiConfigs,
  getAiConfigList,
  getAiModels,
  resetAiConfigByGroup,
  resetAiConfigs
} from '../controllers/ai-config.controller.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()

router.use(requireAuth, requireAdmin)
router.get('/list', asyncHandler(getAiConfigList))
router.put('/batch', asyncHandler(batchUpdateAiConfigs))
router.post('/reset/:groupName', asyncHandler(resetAiConfigByGroup))
router.post('/reset-all', asyncHandler(resetAiConfigs))
router.get('/models', asyncHandler(getAiModels))

export default router
