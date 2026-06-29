import { Router } from 'express'
import {
  exportConversationMarkdown,
  getConversationHistory,
  getConversationList,
  getMessageAgentTrace,
  getRetrievalLog,
  removeConversation,
  streamChat,
  submitFeedback
} from '../controllers/chat.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/async-handler.js'

const router = Router()

router.use(requireAuth)
router.get('/stream', asyncHandler(streamChat))
router.get('/conversations', asyncHandler(getConversationList))
router.get('/history/:conversationId', asyncHandler(getConversationHistory))
router.delete('/conversations/:conversationId', asyncHandler(removeConversation))
router.post('/feedback', asyncHandler(submitFeedback))
router.get('/agent-trace/:messageId', asyncHandler(getMessageAgentTrace))
router.get('/retrieval-log/:messageId', asyncHandler(getRetrievalLog))
router.get('/export/:conversationId', asyncHandler(exportConversationMarkdown))

export default router
