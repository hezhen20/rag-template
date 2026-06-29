import { Router } from 'express'
import multer from 'multer'
import {
  changeUserRole,
  changeUserStatus,
  getInfo,
  getUserList,
  login,
  register,
  resetUserPassword,
  sendResetCode,
  updateInfo,
  updatePreference,
  uploadAvatar
} from '../controllers/user.controller.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()
const upload = multer({ dest: 'uploads/avatars' })

router.post('/login', asyncHandler(login))
router.post('/register', asyncHandler(register))
router.post('/forgot-password/send-code', asyncHandler(sendResetCode))
router.post('/forgot-password/reset', asyncHandler(resetUserPassword))
router.get('/info', requireAuth, asyncHandler(getInfo))
router.put('/info', requireAuth, asyncHandler(updateInfo))
router.put('/preference', requireAuth, asyncHandler(updatePreference))
router.post('/avatar', requireAuth, upload.single('file'), asyncHandler(uploadAvatar))
router.get('/list', requireAuth, requireAdmin, asyncHandler(getUserList))
router.put('/:userId/status', requireAuth, requireAdmin, asyncHandler(changeUserStatus))
router.put('/:userId/role', requireAuth, requireAdmin, asyncHandler(changeUserRole))

export default router
