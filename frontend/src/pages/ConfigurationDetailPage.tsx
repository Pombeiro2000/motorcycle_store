import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { DeleteButton } from '../components/DeleteButton'
import { MotorcycleIllustration } from '../components/MotorcycleIllustration'
import { ErrorAlert, Spinner } from '../components/ui'
import { btn } from '../components/styles'
import { api, ApiError, errorMessage } from '../services/api'
import { formatDate, formatPrice } from '../utils/format'
import type { Configuration } from '../types'

export function ConfigurationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const saved = (location.state as { saved?: 'created' | 'updated' } | null)?.saved

  // Resultado guardado com o id a que pertence, para não mostrar dados de outra configuração
  const [loaded, setLoaded] = useState<{ id: string; config: Configuration | null; error: string | null } | null>(null)
  const current = loaded?.id === id ? loaded : null
  const config = current?.config ?? null
  const error = current?.error ?? null
  const setError = (message: string) => setLoaded({ id: id!, config, error: message })

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!id) return
    api
      .get<Configuration>(`/configurations/${id}`)
      .then((c) => setLoaded({ id, config: c, error: null }))
      .catch((e) =>
        setLoaded({
          id,
          config: null,
          error: e instanceof ApiError && e.status === 404 ? 'Configuração não encontrada' : errorMessage(e),
        }),
      )
  }, [id, attempt])

  async function handleDelete() {
    try {
      await api.delete(`/configurations/${id}`)
      navigate('/minhas-motas', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const notFound = error === 'Configuração não encontrada'
  if (error && !config) {
    return (
      <div className="space-y-4">
        <ErrorAlert
          onRetry={
            notFound
              ? undefined
              : () => {
                  setLoaded(null)
                  setAttempt((a) => a + 1)
                }
          }
        >
          {error}
        </ErrorAlert>
        <Link to="/minhas-motas" className={btn.secondary}>
          Voltar a As minhas motas
        </Link>
      </div>
    )
  }
  if (!config) return <Spinner />

  return (
    <div className="space-y-6">
      <Link to="/minhas-motas" className="text-sm text-zinc-600 hover:underline">
        ← As minhas motas
      </Link>

      {saved && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {saved === 'created' ? 'Configuração guardada com sucesso.' : 'Alterações guardadas.'}
        </div>
      )}
      {error && <ErrorAlert>{error}</ErrorAlert>}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold tracking-wide text-red-700 uppercase">{config.model.category}</p>
            <h1 className="text-3xl font-bold tracking-tight">{config.name}</h1>
            <p className="text-sm text-zinc-500">
              Criada em {formatDate(config.createdAt)}
              {config.updatedAt !== config.createdAt && ` · atualizada em ${formatDate(config.updatedAt)}`}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-gradient-to-b from-zinc-100 to-white px-4 pt-4 text-zinc-900 sm:px-12">
            <MotorcycleIllustration
              color={config.color.hexCode}
              category={config.model.category}
              title={`${config.model.name} em ${config.color.name}`}
              className="mx-auto w-full max-w-xl"
            />
          </div>
          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-zinc-200 bg-white p-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-zinc-500">Modelo</dt>
              <dd className="font-medium">{config.model.name}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Versão</dt>
              <dd className="font-medium">{config.version.name}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Motor</dt>
              <dd className="font-medium">
                {config.version.engineCc} cc · {config.version.powerHp} cv
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Cor</dt>
              <dd className="flex items-center gap-1.5 font-medium">
                <span className="inline-block size-3 rounded-full border border-zinc-300" style={{ backgroundColor: config.color.hexCode }} />
                {config.color.name}
              </dd>
            </div>
          </dl>
        </div>

        <aside className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm lg:self-start">
          <h2 className="text-lg font-semibold">Preço</h2>
          <table className="w-full text-sm">
            <caption className="sr-only">Discriminação do preço</caption>
            <tbody className="divide-y divide-zinc-100">
              <tr>
                <th scope="row" className="py-1.5 text-left font-normal text-zinc-600">
                  Versão {config.version.name}
                </th>
                <td className="py-1.5 text-right font-medium">{formatPrice(config.version.basePrice)}</td>
              </tr>
              <tr>
                <th scope="row" className="py-1.5 text-left font-normal text-zinc-600">
                  Cor {config.color.name}
                </th>
                <td className="py-1.5 text-right font-medium">{formatPrice(config.color.extraPrice)}</td>
              </tr>
              {config.accessories.map((a) => (
                <tr key={a.id}>
                  <th scope="row" className="py-1.5 text-left font-normal text-zinc-600">
                    {a.name}
                  </th>
                  <td className="py-1.5 text-right font-medium">{formatPrice(a.price)}</td>
                </tr>
              ))}
              {config.accessories.length === 0 && (
                <tr>
                  <td colSpan={2} className="py-1.5 text-zinc-500">
                    Sem acessórios
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-zinc-200">
                <th scope="row" className="pt-3 text-left font-semibold">
                  Total
                </th>
                <td className="pt-3 text-right text-2xl font-bold">{formatPrice(config.totalPrice)}</td>
              </tr>
            </tfoot>
          </table>
          <div className="flex flex-wrap gap-2">
            <Link to={`/minhas-motas/${config.id}/editar`} className={btn.primary}>
              Editar
            </Link>
            <DeleteButton onConfirm={handleDelete} />
          </div>
        </aside>
      </div>
    </div>
  )
}
