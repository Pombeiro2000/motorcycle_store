import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null }

/**
 * Apanha erros de JavaScript durante o render de qualquer componente filho.
 * Sem isto, um erro inesperado deixava a página inteira em branco.
 * (Os Error Boundaries ainda só podem ser escritos como class components.)
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro na interface:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Algo correu mal</h1>
        <p className="text-zinc-600">Ocorreu um erro inesperado ao mostrar esta página. Pode tentar recarregá-la.</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Recarregar
          </button>
          <a href="/" className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">
            Ir para o início
          </a>
        </div>
      </div>
    )
  }
}
