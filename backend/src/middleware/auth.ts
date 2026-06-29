import type { NextFunction, Request, Response } from 'express'
import { fail } from '../utils/response.js'
import { verifyToken } from '../utils/jwt.js'

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header('Authorization')
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined
  const token = header?.startsWith('Bearer ') ? header.slice(7) : queryToken

  if (!token) {
    return fail(res, 401, '未登录')
  }

  try {
    req.user = verifyToken(token)
    return next()
  } catch {
    return fail(res, 401, '登录已过期')
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return fail(res, 403, '权限不足')
  }
  return next()
}
