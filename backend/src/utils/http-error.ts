export class HttpError extends Error {
  constructor(
    public readonly code: number,
    message: string,
    public readonly httpStatus = 200
  ) {
    super(message)
    this.name = 'HttpError'
  }
}
