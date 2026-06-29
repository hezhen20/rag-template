import bcrypt from 'bcryptjs'
import { Like } from 'typeorm'
import { AppDataSource } from '../config/data-source.js'
import { User } from '../entities/User.js'
import { HttpError } from '../utils/http-error.js'
import { signToken } from '../utils/jwt.js'
import { toIso, toNumber } from '../utils/mapper.js'
import { page } from '../utils/response.js'

const userRepo = () => AppDataSource.getRepository(User)

function publicUser(user: User) {
  return {
    id: toNumber(user.id),
    username: user.username,
    nickname: user.nickname,
    phone: user.phone ?? '',
    avatar: user.avatar,
    role: user.role,
    preference: user.preference ? JSON.stringify(user.preference) : '',
    status: user.status,
    createTime: toIso(user.createTime),
    lastLogin: toIso(user.lastLogin)
  }
}

export async function loginUser(username?: string, password?: string) {
  if (!username || !password) throw new HttpError(400, '用户名和密码不能为空')

  const user = await userRepo().findOne({ where: { username, deleted: 0 } })
  if (!user || user.status !== 1) throw new HttpError(401, '用户名或密码错误')

  const matched = await bcrypt.compare(password, user.password)
  if (!matched) throw new HttpError(401, '用户名或密码错误')

  user.lastLogin = new Date()
  await userRepo().save(user)

  return {
    token: signToken({ userId: Number(user.id), username: user.username, role: user.role }),
    userId: Number(user.id),
    username: user.username,
    nickname: user.nickname ?? '',
    avatar: user.avatar ?? '',
    role: user.role
  }
}

export async function registerUser(params: {
  username?: string
  password?: string
  nickname?: string
  phone?: string
}) {
  const { username, password, nickname, phone } = params
  if (!username || !password) throw new HttpError(400, '用户名和密码不能为空')

  const exists = await userRepo().exists({ where: { username, deleted: 0 } })
  if (exists) throw new HttpError(400, '用户名已存在')

  const user = userRepo().create({
    username,
    password: await bcrypt.hash(password, 10),
    nickname: nickname ?? username,
    phone: phone ?? null,
    role: 'user',
    status: 1,
    deleted: 0
  })

  await userRepo().save(user)
}

export async function resetPassword(phone?: string, newPassword?: string) {
  if (!phone || !newPassword) throw new HttpError(400, '参数不完整')

  const user = await userRepo().findOne({ where: { phone, deleted: 0 } })
  if (!user) throw new HttpError(404, '用户不存在')

  user.password = await bcrypt.hash(newPassword, 10)
  await userRepo().save(user)
}

export async function getCurrentUser(userId: number) {
  const user = await userRepo().findOne({ where: { id: String(userId), deleted: 0 } })
  if (!user) throw new HttpError(404, '用户不存在')
  return publicUser(user)
}

export async function updateCurrentUser(
  userId: number,
  payload: { nickname?: string; avatar?: string; phone?: string }
) {
  const user = await userRepo().findOneBy({ id: String(userId) })
  if (!user) throw new HttpError(404, '用户不存在')

  user.nickname = payload.nickname ?? user.nickname
  user.avatar = payload.avatar ?? user.avatar
  user.phone = payload.phone ?? user.phone
  await userRepo().save(user)
}

export async function updateUserPreference(userId: number, preference: unknown) {
  const user = await userRepo().findOneBy({ id: String(userId) })
  if (!user) throw new HttpError(404, '用户不存在')

  user.preference = preference
  await userRepo().save(user)
}

export async function updateUserAvatar(userId: number, file?: Express.Multer.File) {
  if (!file) throw new HttpError(400, '文件不能为空')

  const user = await userRepo().findOneBy({ id: String(userId) })
  if (!user) throw new HttpError(404, '用户不存在')

  user.avatar = `/uploads/avatars/${file.filename}`
  await userRepo().save(user)
  return user.avatar
}

export async function listUsers(params: { current: number; size: number; keyword: string }) {
  const { current, size, keyword } = params
  const where = keyword
    ? [
        { username: Like(`%${keyword}%`), deleted: 0 },
        { nickname: Like(`%${keyword}%`), deleted: 0 }
      ]
    : { deleted: 0 }

  const [records, total] = await userRepo().findAndCount({
    where,
    skip: (current - 1) * size,
    take: size,
    order: { id: 'ASC' }
  })

  return page(records.map(publicUser), total, current, size)
}

export async function updateUserStatus(userId: string, status: number) {
  await userRepo().update(userId, { status })
}

export async function updateUserRole(userId: string, role: string) {
  await userRepo().update(userId, { role })
}
