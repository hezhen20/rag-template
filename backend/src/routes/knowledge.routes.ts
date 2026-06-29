import { Router } from 'express'
import multer from 'multer'
import path from 'node:path'
import crypto from 'node:crypto'
import {
  editKnowledge,
  getKnowledgeCategories,
  getKnowledgeDetail,
  getKnowledgeList,
  removeKnowledge,
  reprocessKnowledge,
  uploadKnowledge
} from '../controllers/knowledge.controller.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()
const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads/knowledge',
    filename(_req, file, cb) {
      // 修复 busboy 对 UTF-8 文件名的 Latin-1 误读
      const decoded = /[-ÿ]/.test(file.originalname)
        ? Buffer.from(file.originalname, 'latin1').toString('utf8')
        : file.originalname
      const ext = path.extname(decoded)
      cb(null, `${crypto.randomUUID()}${ext}`)
    }
  })
})

router.get('/list', requireAuth, asyncHandler(getKnowledgeList))
router.get('/categories', requireAuth, asyncHandler(getKnowledgeCategories))
router.post('/upload', requireAuth, requireAdmin, upload.single('file'), asyncHandler(uploadKnowledge))
router.get('/:id', requireAuth, asyncHandler(getKnowledgeDetail))
router.put('/:id', requireAuth, requireAdmin, asyncHandler(editKnowledge))
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(removeKnowledge))
router.post('/:id/reprocess', requireAuth, requireAdmin, asyncHandler(reprocessKnowledge))

export default router
