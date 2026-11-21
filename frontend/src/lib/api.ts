// Todas as chamadas vão para /api — o Vite faz proxy para o backend em desenvolvimento.
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`)
  if (!res.ok) throw new Error(`GET ${path} falhou: ${res.status}`)
  return res.json() as Promise<T>
}
