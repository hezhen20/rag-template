import type { Response } from 'express'

export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export function ok<T>(res: Response, data: T, message = 'success') {
  return res.json({ code: 200, message, data } satisfies ApiResponse<T>)
}

export function fail(res: Response, code: number, message: string, httpStatus = 200) {
  return res.status(httpStatus).json({ code, message, data: null })
}

export function page<T>(records: T[], total: number, current: number, size: number) {
  return { records, total, current, size }
}
