import { useEffect, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { btn } from '../components/styles'
import { ErrorAlert } from '../components/ui'
import { api, errorMessage } from '../services/api'
import type { SessionDetail, SessionSummary } from '../types'
import { PageHeader } from '../components/cabecalhosHeader'
/** Início de uma sessão de classificação (com a chave de motas ou com regras carregadas). */
export function ClassifyPage() {
  const navigate = useNavigate()
  const [pending, setPending] = useState<SessionSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get<SessionSummary[]>('/classification/sessions')
      .then((list) => setPending(list.find((s) => !s.finishedAt) ?? null))
      .catch((e) => setError(errorMessage(e)))
  }, [])

  async function start(key?: unknown) {
    setBusy(true)
    setError(null)
    try {
      const session = await api.post<SessionDetail>('/classification/sessions', { key })
      navigate(`/classificar/${session.id}`)
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite escolher o mesmo ficheiro depois de o corrigir
    if (!file) return
    let key: unknown
    try {
      key = JSON.parse(await file.text())
    } catch {
      setError('O ficheiro não contém JSON válido')
      return
    }
    await start(key)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Chave dicotómica"
        title="Classifique as motas"
        subtitle="Cada sessão tem 10 motas. Não há limite de tempo."
      />

      {error && <ErrorAlert>{error}</ErrorAlert>}

      {pending && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm">
            Tens uma sessão por terminar ({pending.total} de {pending.size} respondidas).
          </p>
          <Link to={`/classificar/${pending.id}`} className={btn.secondary}>
            Continuar
          </Link>
        </div>
      )}

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Nova sessão</h2>
        <p className="mt-1 text-sm text-zinc-600">Usa a chave dicotómica dos 12 tipos de mota.</p>
        <button type="button" className={`${btn.primary} mt-4`} disabled={busy} onClick={() => start()}>
          Iniciar sessão
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Carregar outras regras</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Podes classificar outro conjunto de objetos com um ficheiro JSON.{' '}
          <a href="/api/classification/key" download="chave-motas.json" className="font-medium text-red-700 underline">
            Descarregar o exemplo
          </a>
        </p>
        {/* O campo de ficheiro do browser fica escondido: o botão é a etiqueta */}
        <label
          className={`${btn.secondary} mt-4 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-zinc-500`}
        >
          Escolher ficheiro JSON
          <input type="file" accept="application/json,.json" className="sr-only" disabled={busy} onChange={handleFile} />
        </label>
      </div>
    </div>
  )
}
