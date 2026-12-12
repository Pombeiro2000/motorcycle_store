import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Donut, ExportControl, FamilyTable } from '../components/classification'
import { btn } from '../components/styles'
import { ErrorAlert, Spinner } from '../components/ui'
import { api, errorMessage } from '../services/api'
import type { KeyNode, Observation, SessionDetail } from '../types'



/** Percorre a chave com as escolhas já feitas e devolve a pergunta atual. */
function currentNode(root: KeyNode, choices: number[]): KeyNode {
  return choices.reduce((node, choice) => node.options[choice]!.next as KeyNode, root)
}

function ObjectImage({ observation }: { observation: Observation }) {
  if (!observation.image) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-zinc-600">
        Este objeto não tem imagem.
      </p>
    )
  }


  return (

     <div className="mx-auto w-full max-w-xl overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <img
        src={observation.image}
        alt={`Objeto ${observation.position} a classificar`}
        className="aspect-[3/2] w-full cursor-zoom-in object-contain transition-transform duration-300 ease-out hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100"
      />
    </div>
  )
}

export function SessionPage() {
  const { id } = useParams()
  const [session, setSession] = useState<SessionDetail | null>(null)
  const [position, setPosition] = useState(1)
  const [choices, setChoices] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [showSummary, setShowSummary] = useState(false)

  useEffect(() => {
    api
      .get<SessionDetail>(`/classification/sessions/${id}`)
      .then((data) => {
        setSession(data)
        setPosition(data.observations.find((o) => !o.answered)?.position ?? 1)
        setShowSummary(data.finishedAt !== null)
      })
      .catch((e) => setError(errorMessage(e)))
  }, [id])

  if (!session) return error ? <ErrorAlert>{error}</ErrorAlert> : <Spinner />

  const observation = session.observations.find((o) => o.position === position)!
  const next = session.observations.find((o) => !o.answered)

  function goTo(target: number) {
    setPosition(target)
    setChoices([])
    setShowSummary(false)
    setError(null)
  }

  async function choose(choice: number) {
    const path = [...choices, choice]
    const option = currentNode(session!.root, choices).options[choice]!
    if (typeof option.next !== 'string') {
      setChoices(path)
      return
    }
    setBusy(true)
    setError(null)
    try {
      setSession(await api.post<SessionDetail>(`/classification/sessions/${id}/observations/${position}`, { choices: path }))
      setChoices([])
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const progress = (
    <nav aria-label="Objetos da sessão" className="flex flex-wrap justify-center gap-1">
      {session.observations.map((o) => {
        const active = !showSummary && o.position === position
        const color = o.answered
          ? o.correct
            ? 'bg-green-600 text-white'
            : 'bg-red-600 text-white'
          : 'bg-zinc-200 text-zinc-700'
        return (
          <button
            key={o.position}
            type="button"
            onClick={() => goTo(o.position)}
            aria-current={active ? 'step' : undefined}
            aria-label={`Objeto ${o.position}${o.answered ? (o.correct ? ', correto' : ', errado') : ''}`}
            className={`size-9 rounded-md text-sm font-semibold ${color} ${active ? 'ring-2 ring-zinc-900 ring-offset-2' : ''}`}
          >
            {o.position}
          </button>
        )
      })}
    </nav>
  )

  if (showSummary) {
    return (
      <div
      
        className="mx-auto max-w-3xl space-y-6 "
      >
        {progress}
        <h1 className="text-center text-3xl font-bold">Resultado da sessão</h1>
        <p className="text-center text-zinc-600">
          Acertaste {session.correct} de {session.total} objetos observados.
        </p>
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <Donut correct={session.correct} total={session.total} />
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <FamilyTable families={session.families} />
        </div>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 font-semibold">Objetos classificados</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 text-zinc-600">
              <tr>
                <th className="py-2 pr-3 font-medium">Nº</th>
                <th className="py-2 pr-3 font-medium">Era</th>
                <th className="py-2 pr-3 font-medium">Identificaste</th>
                <th className="py-2 font-medium">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {session.observations
                .filter((o) => o.answered)
                .map((o) => (
                  <tr key={o.position} className="border-b border-zinc-100">
                    <td className="py-2 pr-3">{o.position}</td>
                    <td className="py-2 pr-3">{o.target!.name}</td>
                    <td className="py-2 pr-3">{o.identified!.name}</td>
                    <td className={`py-2 font-medium ${o.correct ? 'text-green-700' : 'text-red-700'}`}>
                      {o.correct ? 'Correto' : 'Errado'}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <ExportControl sessionId={session.id} />
          <div className="flex flex-wrap gap-2">
            <Link to="/perfil" className={btn.secondary}>
              O meu perfil
            </Link>
            <Link to="/classificar" className={btn.primary}>
              Nova sessão
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const node = observation.answered ? null : currentNode(session.root, choices)

  return (
    <div
    key={`${position}-${choices.length}-${observation.answered}`}
    className="mx-auto max-w-3xl space-y-5 animate-step-in">
      {progress}
      {error && <ErrorAlert>{error}</ErrorAlert>}
      <ObjectImage observation={observation} />

      {node ? (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <h1 className="bg-zinc-200 px-4 py-3 font-semibold">{node.question}</h1>
          {node.options.map((option, i) => (
            <button
              key={`${choices.join('')}-${i}`}
              type="button"
              disabled={busy}
              onClick={() => choose(i)}
              className="flex w-full items-center gap-4 border-t border-zinc-200 px-4 py-4 text-left hover:bg-red-50 disabled:opacity-60 transition-all duration-150 hover:translate-x-0.5 hover:border-zinc-300 motion-reduce:transition-none motion-reduce:hover:translate-x-0"
            >
              <span className="text-3xl font-light text-zinc-500">{i === 0 ? 'A' : 'B'}</span>
              <span>{option.label}</span>
            </button>
          ))}
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-t border-zinc-200 px-4 py-3">
            <span className="text-sm text-zinc-500">Decisão {choices.length + 1}</span>
            {choices.length > 0 && (
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-800"
                onClick={() => setChoices(choices.slice(0, -1))}
              >
                <span aria-hidden>←</span> Voltar à pergunta anterior
              </button>
            )}
          </div>
        </section>
      ) : (
        <section
          role="status"
          className={`space-y-3 rounded-xl border p-5 ${observation.correct ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}
        >
          <h1 className="text-xl font-bold">Identificaste: {observation.identified!.name}</h1>
          <p>{observation.correct ? 'Resposta correta!' : `Resposta errada. Era: ${observation.target!.name}.`}</p>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">Ver as tuas {observation.steps.length} decisões</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {observation.steps.map((s) => (
                <li key={s.question}>
                  {s.question} <strong>{s.answer}</strong>
                </li>
              ))}
            </ol>
          </details>
          {next ? (
            <button type="button" className={btn.primary} onClick={() => goTo(next.position)}>
              Próximo objeto
            </button>
          ) : (
            <button type="button" className={btn.primary} onClick={() => setShowSummary(true)}>
              Ver resultado da sessão
            </button>
          )}
        </section>
      )}
    </div>
  )
}
