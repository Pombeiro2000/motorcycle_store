import { Link } from 'react-router'
import { btn } from '../components/styles'

const steps = [
  { title: 'Observa', text: 'Vês a fotografia de uma mota, sem o nome.', image: '/images/step-1-observa.svg', alt: 'Lupa' },
  { title: 'Decide', text: 'Respondes a perguntas com apenas duas alternativas.', image: '/images/step-2-decide.svg', alt: 'Bifurcação de escolha' },
  { title: 'Confirma', text: 'Ficas a saber o tipo que identificaste e se acertaste.', image: '/images/step-3-confirma.svg', alt: 'Troféu' },
]

export function HomePage() {
  return (
    <div className="space-y-10">
      <section className="overflow-hidden rounded-2xl bg-zinc-900 px-6 py-10 text-white shadow-md md:px-10 md:py-12">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className="space-y-4 text-left">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Conheces as motas tanto como achas?
            </h1>
            <p className="text-zinc-300">
              Aprende a distinguir 12 tipos de mota com uma chave dicotómica, o mesmo método que os biólogos usam para
              classificar seres vivos.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 justify-start">
              <Link to="/classificar" className={btn.primary}>
                Começar a classificar
              </Link>
              <Link to="/modelos" className={btn.secondary}>
                Ver o catálogo
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <img
              src="/images/hero-moto.svg"
              alt="Ilustração de mota no banner"
              className="max-h-64 w-full max-w-md object-contain transition-transform duration-300 ease-out hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100"
            />
          </div>
        </div>
      </section>

      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="grid size-8 place-items-center rounded-md bg-red-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <span className="grid size-9 place-items-center rounded-lg bg-red-50 p-1.5 text-red-600 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <img src={s.image} alt={s.alt} className="size-full object-contain" />
              </span>
            </div>
            <h2 className="mt-3 font-semibold">{s.title}</h2>
            <p className="text-sm text-zinc-600">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}