import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { MotorcycleIllustration } from '../components/MotorcycleIllustration'
import { ErrorAlert, Spinner } from '../components/ui'
import { btn } from '../components/styles'
import { useAuth } from '../context/auth'
import { api, errorMessage } from '../services/api'
import { formatPrice } from '../utils/format'
import type { ModelSummary } from '../types'

export function CatalogPage() {
  const { user } = useAuth()
  const [models, setModels] = useState<ModelSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0) // incrementar = voltar a pedir
  const [selectedColors, setSelectedColors] = useState<Record<number,string>>({})
  useEffect(() => {
    api.get<ModelSummary[]>('/models').then(setModels).catch((e) => setError(errorMessage(e)))
  }, [attempt])

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Configure a sua mota</h1>
        <p className="max-w-2xl text-zinc-600">
          Escolha um modelo e personalize a versão, a cor e os acessórios. O preço total é atualizado a cada escolha, e
          pode guardar as suas configurações para comparar mais tarde.
        </p>
        {!user && (
          <p className="text-sm text-zinc-500">
            Para configurar e guardar, <Link to="/login" className="font-medium text-red-700 underline">inicie sessão</Link> ou{' '}
            <Link to="/registo" className="font-medium text-red-700 underline">crie uma conta</Link>.
          </p>
        )}
      </section>

      {error && (
        <ErrorAlert
          onRetry={() => {
            setError(null)
            setAttempt((a) => a + 1)
          }}
        >
          {error}
        </ErrorAlert>
      )}
      {!models && !error && <Spinner />}

      {models && models.length === 0 && <p className="text-zinc-600">Ainda não há modelos no catálogo.</p>}

      {models && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {models.map((m) => {
            const activeColor = selectedColors[m.id] ?? m.colorSwatches[0] ?? '#888';
          
          return(
            <li key={m.id} className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm group transition-all duration-200 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <div className="bg-gradient-to-b from-zinc-100 to-white px-6 pt-6 text-zinc-900 transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <MotorcycleIllustration color={activeColor} category={m.category} title={m.name} />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-red-700 uppercase">{m.category}</p>
                  <h2 className="text-xl font-bold">{m.name}</h2>
                </div>
                <p className="flex-1 text-sm text-zinc-600">{m.description}</p>
                <div className="flex items-center gap-1.5" aria-label="Cores disponíveis">
                  {m.colorSwatches.map((hex) => {
                    const isSelected = activeColor === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Ver cor ${hex}`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedColors((prev) => ({ ...prev, [m.id]: hex }))}
                        className={`size-4 rounded-full border transition-transform duration-150 hover:scale-125 focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 ${isSelected ? 'scale-110 ring-2 ring-zinc-900 ring-offset-1 border-white' : 'border-zinc-300'
                          }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-end justify-between gap-2">
                  <p className="text-sm text-zinc-500">
                    desde{' '}
                    <span className="block text-lg font-bold text-zinc-900">
                      {m.startingPrice !== null ? formatPrice(m.startingPrice) : '—'}
                    </span>
                  </p>
                  <Link to={`/configurador/${m.slug}`} className={btn.primary} >
                    Configurar
                  </Link>
                </div>
              </div>
            </li>
          );
})}
        </ul>
      )}
    </div>
  )
}
