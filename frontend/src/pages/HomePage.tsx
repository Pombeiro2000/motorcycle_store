import { Link } from 'react-router'
import { btn } from '../components/styles'

const steps = [
  { title: 'Observa', text: 'Vês a fotografia de uma mota, sem o nome.' },
  { title: 'Decide', text: 'Respondes a perguntas com apenas duas alternativas.' },
  { title: 'Confirma', text: 'Ficas a saber o tipo que identificaste e se acertaste.' },
]

export function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-zinc-900 px-6 py-12 text-center text-white">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Conheces as motas tanto como achas?</h1>
        <p className="mx-auto mt-3 max-w-2xl text-zinc-300">
          Aprende a distinguir 12 tipos de mota com uma chave dicotómica, o mesmo método que os biólogos usam para
          classificar seres vivos.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/classificar" className={btn.primary}>
            Começar a classificar
          </Link>
          <Link to="/modelos" className={btn.secondary}>
            Ver o catálogo
          </Link>
        </div>
      </section>

      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <span className="grid size-8 place-items-center rounded-md bg-red-600 text-sm font-bold text-white">{i + 1}</span>
            <h2 className="mt-3 font-semibold">{s.title}</h2>
            <p className="text-sm text-zinc-600">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
