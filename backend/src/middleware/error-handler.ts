import type { ErrorRequestHandler } from 'express'
import { HttpError } from '../utils/http-error.js'
import { fail } from '../utils/response.js'

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error)
  if (error instanceof HttpError) {
    return fail(res, error.code, error.message, error.httpStatus)
  }
  return fail(res, 500, error instanceof Error ? error.message : '服务器内部错误', 500)
}
