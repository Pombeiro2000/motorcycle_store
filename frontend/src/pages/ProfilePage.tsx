import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Donut, ExportControl, FamilyTable } from '../components/classification'
import { btn } from '../components/styles'
import { ErrorAlert, Spinner } from '../components/ui'
import { useAuth } from '../context/auth'
import { api, errorMessage } from '../services/api'
import type { Statistics } from '../types'
import { formatDate } from '../utils/format'
import { PageHeader } from '../components/cabecalhosHeader'
export function ProfilePage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<Statistics | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<Statistics>('/classification/stats').then(setStats).catch((e) => setError(errorMessage(e)))
  }, [])

  if (!stats) return error ? <ErrorAlert>{error}</ErrorAlert> : <Spinner />

  const cards = [
    { label: 'Objetos observados', value: stats.total },
    { label: 'Corretamente classificados', value: stats.correct },
    { label: 'Acerto', value: `${stats.percentage}%` },
    { label: 'Sessões', value: stats.sessionCount },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Estatísticas"
        title={`Perfil de ${user?.name ?? ''}`}
        subtitle="Resumo do teu progresso na chave dicotómica e histórico de sessões."
        action={stats.total > 0 && <ExportControl label="Exportar tudo" />}
      />

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-zinc-200 bg-white p-4 text-center shadow-sm">
            <dt className="text-sm text-zinc-600">{c.label}</dt>
            <dd className="text-3xl font-bold">{c.value}</dd>
          </div>
        ))}
      </dl>

      {stats.total === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <p className="font-medium">Ainda não classificaste nenhum objeto.</p>
          <Link to="/classificar" className={`${btn.primary} mt-4`}>
            Começar
          </Link>
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-semibold">Acertos e erros</h2>
            <Donut correct={stats.correct} total={stats.total} />
          </section>
          <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-3 font-semibold">Por família</h2>
            <FamilyTable families={stats.families} />
          </section>
          <section className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="mb-3 font-semibold">Histórico de sessões</h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 text-zinc-600">
                <tr>
                  <th className="py-2 pr-3 font-medium">Data</th>
                  <th className="py-2 pr-3 font-medium">Tema</th>
                  <th className="py-2 pr-3 font-medium">Respondidos</th>
                  <th className="py-2 pr-3 font-medium">Corretos</th>
                  <th className="py-2 pr-3 font-medium">Acerto</th>
                  <th className="py-2 font-medium">
                    <span className="sr-only">Abrir</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.sessions.map((s) => (
                  <tr key={s.id} className="border-b border-zinc-100">
                    <td className="py-2 pr-3">{formatDate(s.createdAt)}</td>
                    <td className="py-2 pr-3">{s.keyName}</td>
                    <td className="py-2 pr-3">
                      {s.total}/{s.size}
                    </td>
                    <td className="py-2 pr-3">{s.correct}</td>
                    <td className="py-2 pr-3">{s.percentage}%</td>
                    <td className="py-2">
                      <Link to={`/classificar/${s.id}`} className="font-medium text-red-700 underline">
                        {s.finishedAt ? 'Ver' : 'Continuar'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  )
}
