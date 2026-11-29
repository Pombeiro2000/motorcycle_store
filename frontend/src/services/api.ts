// Todas as chamadas vão para /api: o Vite (dev) e o nginx (prod) fazem proxy para o backend,
// por isso o cookie de sessão é enviado automaticamente (mesma origem).

export class ApiError extends Error {
  readonly status: number
  readonly details: { field: string; message: string }[]

  constructor(status: number, message: string, details: { field: string; message: string }[] = []) {
    super(message)
    this.status = status
    this.details = details
  }
}

let onUnauthorized: (() => void) | null = null

/** O AuthContext regista aqui o que fazer quando a sessão expira. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Não foi possível contactar o servidor. Verifique a ligação.')
  }

  if (res.status === 204) return undefined as T

  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const err = (data ?? {}) as { error?: string; details?: { field: string; message: string }[] }
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.()
    throw new ApiError(res.status, err.error ?? `Erro ${res.status}`, err.details)
  }
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}

/** Mensagem legível para mostrar ao utilizador. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.details.length) return err.details.map((d) => d.message).join(' · ')
    return err.message
  }
  return 'Ocorreu um erro inesperado'
}
