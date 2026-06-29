import type { Request, Response } from 'express'
import SSE from 'express-sse'
import {
  deleteConversation,
  exportConversation,
  getAgentTrace,
  listConversations,
  listMessages,
  updateMessageFeedback
} from '../services/chat.service.js'
import { streamRagChat } from '../services/rag.service.js'
import { ok } from '../utils/response.js'

export async function streamChat(req: Request, res: Response) {
  const message = String(req.query.message ?? '')
  const sse = new SSE([], { isSerialized: false })

  // express-sse broadcasts through one instance, so each chat request gets a
  // short-lived instance. That keeps private answer streams isolated per user.
  sse.init(req, res)

  try {
    await streamRagChat({
      userId: req.user!.userId,
      message,
      conversationId: req.query.conversationId ? String(req.query.conversationId) : undefined,
      kbIds: req.query.kbIds ? String(req.query.kbIds) : undefined,
      send: (event, data) => sse.send(data, event)
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '生成失败，请重试'
    sse.send({ message: errorMessage }, 'error')
  } finally {
    res.end()
  }
}

export async function getConversationList(req: Request, res: Response) {
  const current = Number(req.query.current ?? 1)
  const size = Number(req.query.size ?? 20)
  return ok(res, await listConversations(req.user!.userId, current, size))
}

export async function getConversationHistory(req: Request, res: Response) {
  const current = Number(req.query.current ?? 1)
  const size = Number(req.query.size ?? 50)
  return ok(res, await listMessages(String(req.params.conversationId), current, size))
}

export async function removeConversation(req: Request, res: Response) {
  await deleteConversation(String(req.params.conversationId))
  return ok(res, null)
}

export async function submitFeedback(req: Request, res: Response) {
  await updateMessageFeedback(String(req.body?.messageId), Number(req.body?.rating))
  return ok(res, null)
}

export async function getMessageAgentTrace(req: Request, res: Response) {
  return ok(res, await getAgentTrace(String(req.params.messageId)))
}

export async function getRetrievalLog(_req: Request, res: Response) {
  return ok(res, { retrievalSteps: [] })
}

export async function exportConversationMarkdown(req: Request, res: Response) {
  const conversationId = String(req.params.conversationId)
  const content = await exportConversation(conversationId)
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="conversation-${conversationId}.md"`)
  res.send(content)
}
