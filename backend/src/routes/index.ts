import { Router } from 'express'
import aiConfigRoutes from './ai-config.routes.js'
import chatRoutes from './chat.routes.js'
import kbChunksRoutes from './kb-chunks.routes.js'
import knowledgeRoutes from './knowledge.routes.js'
import mcpRoutes from './mcp.routes.js'
import statsRoutes from './stats.routes.js'
import userRoutes from './user.routes.js'

const router = Router()

router.get('/health', (_req, res) => {
  res.json({ code: 200, message: 'success', data: { status: 'ok' } })
})

router.use('/user', userRoutes)
router.use('/chat', chatRoutes)
router.use('/v2/chat', chatRoutes)
router.use('/knowledge', knowledgeRoutes)
router.use('/v2/kb', knowledgeRoutes)
router.use('/kb/chunks', kbChunksRoutes)
router.use('/mcp', mcpRoutes)
router.use('/admin/ai-config', aiConfigRoutes)
router.use('/stats', statsRoutes)
router.use('/v2/stats', statsRoutes)

export default router
