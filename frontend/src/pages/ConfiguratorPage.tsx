import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { MotorcycleIllustration } from '../components/MotorcycleIllustration'
import { btn } from '../components/styles'
import { ErrorAlert, Spinner } from '../components/ui'
import { api, ApiError, errorMessage } from '../services/api'
import { calculatePrice } from '../services/pricing'
import type { Accessory, Configuration, ConfigurationInput, ModelDetail, ModelSummary } from '../types'
import { formatPrice } from '../utils/format'

const selectedCard = 'border-red-600 ring-1 ring-red-600'
const idleCard = 'border-zinc-200 hover:border-zinc-400'

/**
 * Configurador. Duas rotas usam esta página:
 *  - /configurador/:slug        → nova configuração (o modelo vem do URL)
 *  - /minhas-motas/:id/editar   → editar (o modelo vem da configuração guardada)
 */
export function ConfiguratorPage() {
  const params = useParams<{ slug?: string; id?: string }>()
  const editId = params.id !== undefined ? Number(params.id) : null
  const invalidId = editId !== null && !(Number.isInteger(editId) && editId > 0)
  const navigate = useNavigate()

  const [models, setModels] = useState<ModelSummary[]>([])
  // Na edição, o modelo vem da configuração (ou do seletor "Modelo")
  const [editSlug, setEditSlug] = useState<string | null>(null)
  const slug = params.slug ?? editSlug
  const [loaded, setLoaded] = useState<{ slug: string; model: ModelDetail | null; error: string | null } | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0) // incrementar = voltar a carregar

  const [versionId, setVersionId] = useState<number | null>(null)
  const [colorId, setColorId] = useState<number | null>(null)
  const [accessoryIds, setAccessoryIds] = useState<Set<number>>(new Set())
  const [name, setName] = useState<string | null>(null) // null = nome automático ("Modelo Versão")

  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Lista de modelos, para o seletor "Modelo"
  useEffect(() => {
    api.get<ModelSummary[]>('/models').then(setModels).catch(() => setModels([]))
  }, [])

  // Edição: carregar a configuração guardada e pré-preencher as escolhas
  useEffect(() => {
    if (editId === null || invalidId) return
    api
      .get<Configuration>(`/configurations/${editId}`)
      .then((c) => {
        setVersionId(c.version.id)
        setColorId(c.color.id)
        setAccessoryIds(new Set(c.accessories.map((a) => a.id)))
        setName(c.name)
        setEditSlug(c.model.slug) // dispara o carregamento do modelo (efeito seguinte)
      })
      .catch((e) => setEditError(e instanceof ApiError && e.status === 404 ? 'Configuração não encontrada' : errorMessage(e)))
  }, [editId, invalidId, attempt])

  // Carregar o modelo (com versões, cores e acessórios) sempre que o slug muda
  useEffect(() => {
    if (!slug) return
    let cancelled = false // evita usar a resposta de um pedido antigo se o utilizador mudar de modelo depressa
    api
      .get<ModelDetail>(`/models/${slug}`)
      .then((m) => {
        if (cancelled) return
        setLoaded({ slug, model: m, error: null })
        // Mantém as escolhas que existem neste modelo (ex.: as da configuração em edição);
        // caso contrário usa a primeira versão e a primeira cor. Acessórios: só os compatíveis.
        setVersionId((v) => (m.versions.some((x) => x.id === v) ? v : (m.versions[0]?.id ?? null)))
        setColorId((c) => (m.colors.some((x) => x.id === c) ? c : (m.colors[0]?.id ?? null)))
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
  }, [slug, attempt])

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

  function changeModel(newSlug: string) {
    if (editId === null) navigate(`/configurador/${newSlug}`, { replace: true })
    else setEditSlug(newSlug)
  }

  const defaultName = model && version ? `${model.name} ${version.name}` : ''
  const effectiveName = name ?? defaultName

  // Guardar: POST (nova) ou PUT (edição). O servidor valida e volta a calcular o preço.
  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!version || !color) return
    if (!effectiveName.trim()) return setSaveError('Dê um nome à configuração.')

    const input: ConfigurationInput = {
      name: effectiveName.trim(),
      versionId: version.id,
      colorId: color.id,
      accessoryIds: [...accessoryIds],
    }
    setSaving(true)
    setSaveError(null)
    try {
      const saved =
        editId === null
          ? await api.post<Configuration>('/configurations', input)
          : await api.put<Configuration>(`/configurations/${editId}`, input)
      navigate(`/minhas-motas/${saved.id}`, { state: { saved: editId === null ? 'created' : 'updated' } })
    } catch (err) {
      setSaveError(errorMessage(err))
      setSaving(false)
    }
  }

  const loadError = invalidId ? 'Configuração não encontrada' : (editError ?? current?.error)
  if (loadError) {
    return (
      <div className="space-y-4">
        <ErrorAlert
          onRetry={
            loadError.includes('não encontrad')
              ? undefined
              : () => {
                  setEditError(null)
                  setLoaded(null)
                  setAttempt((a) => a + 1)
                }
          }
        >
          {loadError}
        </ErrorAlert>
        <Link to={editId === null ? '/modelos' : '/minhas-motas'} className={btn.secondary}>
          Voltar
        </Link>
      </div>
    )
  }
  if (!model) return <Spinner />

  return (
    <form onSubmit={handleSave} className="grid gap-8 pb-24 lg:grid-cols-[1fr_360px] lg:pb-0">
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-500">{editId === null ? 'Nova configuração' : 'Editar configuração'}</p>
            <p className="text-sm font-semibold tracking-wide text-red-700 uppercase">{model.category}</p>
            <h1 className="text-3xl font-bold tracking-tight">{model.name}</h1>
            <p className="max-w-xl text-sm text-zinc-600">{model.description}</p>
          </div>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-zinc-700">Modelo</span>
            <select
              value={model.slug}
              onChange={(e) => changeModel(e.target.value)}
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
            className="mx-auto w-full max-w-lg"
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

          <div className="space-y-1">
            <label htmlFor="config-name" className="block text-sm font-medium text-zinc-800">
              Nome da configuração
            </label>
            <input
              id="config-name"
              value={effectiveName}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              className="block w-full rounded-lg border border-zinc-300 px-3 py-2 shadow-sm focus:border-red-500 focus:ring-2 focus:ring-red-200 focus:outline-none"
            />
          </div>

          {saveError && <ErrorAlert>{saveError}</ErrorAlert>}

          <button type="submit" className={`${btn.primary} w-full`} disabled={saving || !version || !color}>
            {saving ? 'A guardar…' : editId === null ? 'Guardar configuração' : 'Guardar alterações'}
          </button>
          <Link to={editId === null ? '/modelos' : `/minhas-motas/${editId}`} className={`${btn.secondary} w-full`}>
            Cancelar
          </Link>
        </div>
      </aside>

      {/* Barra fixa com o total em ecrãs pequenos */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          {/* miniatura: em telemóvel a ilustração grande sai do ecrã quando se escolhem cores e acessórios */}
          <MotorcycleIllustration color={color?.hexCode ?? '#888'} category={model.category} className="w-16 shrink-0" />
          <div>
            <p className="text-xs text-zinc-500">Preço total</p>
            <p className="text-lg font-bold">{formatPrice(price.total)}</p>
          </div>
        </div>
        <a href="#resumo" className={btn.primary}>
          Ver resumo
        </a>
      </div>
    </form>
  )
}
