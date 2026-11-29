import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { MotorcycleIllustration } from '../components/MotorcycleIllustration'
import { btn } from '../components/styles'
import { ErrorAlert, Spinner } from '../components/ui'
import { api, ApiError, errorMessage } from '../services/api'
import { calculatePrice } from '../services/pricing'
import type { Accessory, ModelDetail, ModelSummary } from '../types'
import { formatPrice } from '../utils/format'

const selectedCard = 'border-red-600 ring-1 ring-red-600'
const idleCard = 'border-zinc-200 hover:border-zinc-400'

/** Configurador: /configurador/:slug. O modelo vem do URL; versão, cor e acessórios ficam em estado local. */
export function ConfiguratorPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()

  const [models, setModels] = useState<ModelSummary[]>([])
  const [loaded, setLoaded] = useState<{ slug: string; model: ModelDetail | null; error: string | null } | null>(null)

  const [versionId, setVersionId] = useState<number | null>(null)
  const [colorId, setColorId] = useState<number | null>(null)
  const [accessoryIds, setAccessoryIds] = useState<Set<number>>(new Set())

  // Lista de modelos, para o seletor "Modelo"
  useEffect(() => {
    api.get<ModelSummary[]>('/models').then(setModels).catch(() => setModels([]))
  }, [])

  // Carregar o modelo (com versões, cores e acessórios) sempre que o slug do URL muda
  useEffect(() => {
    if (!slug) return
    let cancelled = false // evita usar a resposta de um pedido antigo se o utilizador mudar de modelo depressa
    api
      .get<ModelDetail>(`/models/${slug}`)
      .then((m) => {
        if (cancelled) return
        setLoaded({ slug, model: m, error: null })
        // Escolhas por omissão: primeira versão e primeira cor; mantém só os acessórios compatíveis
        setVersionId(m.versions[0]?.id ?? null)
        setColorId(m.colors[0]?.id ?? null)
        setAccessoryIds((ids) => new Set([...ids].filter((id) => m.accessories.some((a) => a.id === id))))
      })
      .catch((e) => {
        if (cancelled) return
        const message = e instanceof ApiError && e.status === 404 ? 'Modelo não encontrado' : errorMessage(e)
        setLoaded({ slug, model: null, error: message })
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  // Só usamos o resultado se corresponder ao slug atual (enquanto o novo carrega, mostra o spinner)
  const current = loaded?.slug === slug ? loaded : null
  const model = current?.model ?? null

  const version = model?.versions.find((v) => v.id === versionId) ?? null
  const color = model?.colors.find((c) => c.id === colorId) ?? null
  const selectedAccessories = useMemo(
    () => model?.accessories.filter((a) => accessoryIds.has(a.id)) ?? [],
    [model, accessoryIds],
  )

  // Preço em tempo real: recalculado em cada render, ou seja, a cada escolha
  const price = calculatePrice(version, color, selectedAccessories)

  // Acessórios agrupados por categoria (Bagagem, Conforto, ...)
  const accessoriesByCategory = useMemo(() => {
    const groups = new Map<string, Accessory[]>()
    for (const a of model?.accessories ?? []) groups.set(a.category, [...(groups.get(a.category) ?? []), a])
    return [...groups.entries()]
  }, [model])

  function toggleAccessory(id: number) {
    setAccessoryIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (current?.error) {
    return (
      <div className="space-y-4">
        <ErrorAlert>{current.error}</ErrorAlert>
        <Link to="/" className={btn.secondary}>
          Voltar aos modelos
        </Link>
      </div>
    )
  }
  if (!model) return <Spinner />

  return (
    <div className="grid gap-8 pb-24 lg:grid-cols-[1fr_360px] lg:pb-0">
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-wide text-red-700 uppercase">{model.category}</p>
            <h1 className="text-3xl font-bold tracking-tight">{model.name}</h1>
            <p className="max-w-xl text-sm text-zinc-600">{model.description}</p>
          </div>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-zinc-700">Modelo</span>
            <select
              value={model.slug}
              onChange={(e) => navigate(`/configurador/${e.target.value}`, { replace: true })}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 shadow-sm focus:border-red-500 focus:ring-2 focus:ring-red-200 focus:outline-none"
            >
              {(models.length ? models : [model]).map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-gradient-to-b from-zinc-100 to-white px-4 pt-4 text-zinc-900 sm:px-12">
          <MotorcycleIllustration
            color={color?.hexCode ?? '#888'}
            category={model.category}
            title={`${model.name}${color ? ` em ${color.name}` : ''}`}
            className="mx-auto w-full max-w-xl"
          />
        </div>

        {/* 1. Versão: radio buttons escondidos, o cartão inteiro é clicável */}
        <fieldset>
          <legend className="mb-3 text-lg font-semibold">1. Versão</legend>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {model.versions.map((v) => (
              <label
                key={v.id}
                className={`cursor-pointer rounded-xl border bg-white p-4 shadow-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-300 ${v.id === versionId ? selectedCard : idleCard}`}
              >
                <input type="radio" name="version" className="sr-only" checked={v.id === versionId} onChange={() => setVersionId(v.id)} />
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{v.name}</span>
                  <span className="text-sm font-semibold">{formatPrice(v.basePrice)}</span>
                </span>
                <span className="mt-1 block text-xs text-zinc-500">
                  {v.engineCc} cc · {v.powerHp} cv
                </span>
                <span className="mt-2 block text-sm text-zinc-600">{v.description}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* 2. Cor */}
        <fieldset>
          <legend className="mb-3 text-lg font-semibold">2. Cor</legend>
          <div className="flex flex-wrap gap-3">
            {model.colors.map((c) => (
              <label
                key={c.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white py-2 pr-4 pl-2 shadow-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-300 ${c.id === colorId ? selectedCard : idleCard}`}
              >
                <input type="radio" name="color" className="sr-only" checked={c.id === colorId} onChange={() => setColorId(c.id)} />
                <span className="size-8 rounded-full border border-zinc-300" style={{ backgroundColor: c.hexCode }} />
                <span className="text-sm">
                  <span className="block font-medium">{c.name}</span>
                  <span className="text-zinc-500">{c.extraPrice ? `+ ${formatPrice(c.extraPrice)}` : 'Sem custo'}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* 3. Acessórios: checkboxes, só os compatíveis com este modelo */}
        <fieldset>
          <legend className="mb-3 text-lg font-semibold">3. Acessórios</legend>
          {accessoriesByCategory.length === 0 && <p className="text-sm text-zinc-500">Não há acessórios para este modelo.</p>}
          <div className="space-y-5">
            {accessoriesByCategory.map(([category, items]) => (
              <div key={category}>
                <h3 className="mb-2 text-sm font-semibold tracking-wide text-zinc-500 uppercase">{category}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map((a) => (
                    <label
                      key={a.id}
                      className={`flex cursor-pointer gap-3 rounded-xl border bg-white p-3 shadow-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-300 ${accessoryIds.has(a.id) ? selectedCard : idleCard}`}
                    >
                      <input
                        type="checkbox"
                        className="mt-1 size-4 accent-red-600"
                        checked={accessoryIds.has(a.id)}
                        onChange={() => toggleAccessory(a.id)}
                      />
                      <span className="flex-1 text-sm">
                        <span className="flex justify-between gap-2">
                          <span className="font-medium">{a.name}</span>
                          <span className="font-semibold whitespace-nowrap">{formatPrice(a.price)}</span>
                        </span>
                        <span className="text-zinc-600">{a.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      </div>

      {/* Resumo com a discriminação do preço; fica fixo ao fazer scroll em ecrãs grandes */}
      <aside id="resumo" className="lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Resumo</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-600">
                {model.name} {version?.name}
              </dt>
              <dd className="font-medium whitespace-nowrap">{formatPrice(price.base)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-600">Cor: {color?.name}</dt>
              <dd className="font-medium whitespace-nowrap">{formatPrice(price.color)}</dd>
            </div>
            {selectedAccessories.map((a) => (
              <div key={a.id} className="flex justify-between gap-2">
                <dt className="text-zinc-600">{a.name}</dt>
                <dd className="font-medium whitespace-nowrap">{formatPrice(a.price)}</dd>
              </div>
            ))}
          </dl>
          {/* aria-live: os leitores de ecrã anunciam o novo total quando muda */}
          <div className="flex items-baseline justify-between border-t border-zinc-200 pt-3" aria-live="polite">
            <span className="font-semibold">Preço total</span>
            <span className="text-2xl font-bold">{formatPrice(price.total)}</span>
          </div>
          <p className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-500">Guardar a configuração fica disponível na próxima fase.</p>
        </div>
      </aside>

      {/* Barra fixa com o total em ecrãs pequenos */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div>
          <p className="text-xs text-zinc-500">Preço total</p>
          <p className="text-lg font-bold">{formatPrice(price.total)}</p>
        </div>
        <a href="#resumo" className={btn.primary}>
          Ver resumo
        </a>
      </div>
    </div>
  )
}
