import { Router } from 'express'
import { getChunkDetail, getChunkList, searchChunks } from '../controllers/kb-chunks.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()

router.use(requireAuth)
router.get('/', asyncHandler(getChunkList))
router.get('/search', asyncHandler(searchChunks))
router.get('/:id', asyncHandler(getChunkDetail))

export default router
