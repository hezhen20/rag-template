import type { Request, Response } from 'express'
import {
  getCurrentUser,
  listUsers,
  loginUser,
  registerUser,
  resetPassword,
  updateCurrentUser,
  updateUserAvatar,
  updateUserPreference,
  updateUserRole,
  updateUserStatus
} from '../services/user.service.js'
import { ok } from '../utils/response.js'

export async function login(req: Request, res: Response) {
  return ok(res, await loginUser(req.body?.username, req.body?.password))
}

export async function register(req: Request, res: Response) {
  await registerUser(req.body ?? {})
  return ok(res, null)
}

export async function sendResetCode(_req: Request, res: Response) {
  // TODO: 接入真实短信/邮件验证码服务，并把验证码及过期时间写入 Redis 或数据库。
  return ok(res, null, '验证码已发送')
}

export async function resetUserPassword(req: Request, res: Response) {
  // TODO: 在 resetPassword 前校验 req.body.code，避免仅凭手机号重置密码。
  await resetPassword(req.body?.phone, req.body?.newPassword)
  return ok(res, null, '密码重置成功')
}

export async function getInfo(req: Request, res: Response) {
  return ok(res, await getCurrentUser(req.user!.userId))
}

export async function updateInfo(req: Request, res: Response) {
  await updateCurrentUser(req.user!.userId, req.body ?? {})
  return ok(res, null)
}

export async function updatePreference(req: Request, res: Response) {
  const preference = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body
  await updateUserPreference(req.user!.userId, preference)
  return ok(res, null)
}

export async function uploadAvatar(req: Request, res: Response) {
  const avatar = await updateUserAvatar(req.user!.userId, req.file)
  return ok(res, avatar, '头像更新成功')
}

export async function getUserList(req: Request, res: Response) {
  const current = Number(req.query.current ?? 1)
  const size = Number(req.query.size ?? 10)
  const keyword = String(req.query.keyword ?? '')
  return ok(res, await listUsers({ current, size, keyword }))
}

export async function changeUserStatus(req: Request, res: Response) {
  await updateUserStatus(String(req.params.userId), Number(req.query.status))
  return ok(res, null)
}

export async function changeUserRole(req: Request, res: Response) {
  await updateUserRole(String(req.params.userId), String(req.query.role))
  return ok(res, null)
}
