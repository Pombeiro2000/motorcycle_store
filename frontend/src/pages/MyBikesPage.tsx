import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { DeleteButton } from '../components/DeleteButton'
import { MotorcycleIllustration } from '../components/MotorcycleIllustration'
import { ErrorAlert, Spinner } from '../components/ui'
import { btn } from '../components/styles'
import { api, errorMessage } from '../services/api'
import { formatDate, formatPrice } from '../utils/format'
import type { Configuration } from '../types'
import { PageHeader } from '../components/cabecalhosHeader'
type SortKey = 'recent' | 'oldest' | 'price-asc' | 'price-desc'

const sorters: Record<SortKey, (a: Configuration, b: Configuration) => number> = {
  recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  oldest: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
  'price-asc': (a, b) => a.totalPrice - b.totalPrice,
  'price-desc': (a, b) => b.totalPrice - a.totalPrice,
}

export function MyBikesPage() {
  const [items, setItems] = useState<Configuration[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [sort, setSort] = useState<SortKey>('recent')

  useEffect(() => {
    api.get<Configuration[]>('/configurations').then(setItems).catch((e) => setError(errorMessage(e)))
  }, [attempt])

  const sorted = useMemo(() => (items ? [...items].sort(sorters[sort]) : null), [items, sort])

  async function handleDelete(id: number) {
    try {
      await api.delete(`/configurations/${id}`)
      setItems((prev) => prev?.filter((c) => c.id !== id) ?? null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div className="space-y-6">
  <PageHeader
        eyebrow="Garagem"
        title="As minhas motas"
        subtitle={
          items
            ? items.length === 1
              ? '1 configuração guardada'
              : `${items.length} configurações guardadas`
            : undefined
        }
        action={
          <div className="flex flex-wrap items-end gap-3">
            {items && items.length > 1 && (
              <label className="text-sm">
                <span className="mb-1 block font-medium text-zinc-700">Ordenar por</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 shadow-sm focus:border-red-500 focus:ring-2 focus:ring-red-200 focus:outline-none"
                >
                  <option value="recent">Mais recentes</option>
                  <option value="oldest">Mais antigas</option>
                  <option value="price-asc">Preço: mais baixo</option>
                  <option value="price-desc">Preço: mais alto</option>
                </select>
              </label>
            )}
            <Link to="/modelos" className={btn.primary}>
              Nova configuração
            </Link>
          </div>
        }
      />
      {error && (
        <ErrorAlert
          onRetry={
            items
              ? undefined // erro ao apagar: a lista já está carregada, basta tentar de novo no botão
              : () => {
                  setError(null)
                  setAttempt((a) => a + 1)
                }
          }
        >
          {error}
        </ErrorAlert>
      )}
      {!items && !error && <Spinner />}

      {sorted && sorted.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <p className="font-medium">Ainda não guardou nenhuma configuração.</p>
          <p className="mt-1 text-sm text-zinc-600">Escolha um modelo no catálogo para começar.</p>
          <Link to="/modelos" className={`${btn.primary} mt-4`}>
            Ver modelos
          </Link>
        </div>
      )}

      {sorted && sorted.length > 0 && (
        <ul className="space-y-4">
          {sorted.map((c) => (
            <li key={c.id} className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
              <Link to={`/minhas-motas/${c.id}`} className="mx-auto w-48 shrink-0 rounded-lg bg-zinc-100 p-2 text-zinc-900 sm:mx-0 sm:w-44" tabIndex={-1} aria-hidden>
                <MotorcycleIllustration color={c.color.hexCode} category={c.model.category} />
              </Link>
              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="truncate text-lg font-semibold">
                  <Link to={`/minhas-motas/${c.id}`} className="hover:underline">
                    {c.name}
                  </Link>
                </h2>
                <p className="text-sm text-zinc-600">
                  {c.model.name} {c.version.name} ·{' '}
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block size-3 rounded-full border border-zinc-300" style={{ backgroundColor: c.color.hexCode }} />
                    {c.color.name}
                  </span>{' '}
                  · {c.accessories.length === 1 ? '1 acessório' : `${c.accessories.length} acessórios`}
                </p>
                <p className="text-xs text-zinc-500">Atualizada em {formatDate(c.updatedAt)}</p>
              </div>
              <div className="flex flex-col gap-3 sm:items-end">
                <p className="text-xl font-bold">{formatPrice(c.totalPrice)}</p>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/minhas-motas/${c.id}`} className={btn.secondary}>
                    Ver
                  </Link>
                  <Link to={`/minhas-motas/${c.id}/editar`} className={btn.secondary}>
                    Editar
                  </Link>
                  <DeleteButton onConfirm={() => handleDelete(c.id)} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
