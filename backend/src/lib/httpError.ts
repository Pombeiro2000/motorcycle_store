// Erro com código HTTP, tratado pelo errorHandler.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
