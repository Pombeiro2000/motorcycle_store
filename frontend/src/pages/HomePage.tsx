import { Link } from 'react-router'
import { btn } from '../components/styles'
import { useAuth } from '../context/auth'

// Página inicial (pública). Na fase 2 passa a mostrar o catálogo de modelos.
export function HomePage() {
  const { user } = useAuth()

  return (
    <section className="space-y-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Configure a sua mota</h1>
      <p className="max-w-2xl text-zinc-600">
        Escolha o modelo, a versão, a cor e os acessórios, veja o preço total em tempo real e guarde as suas
        configurações.
      </p>
      {user ? (
        <Link to="/minhas-motas" className={btn.primary}>
          Ir para As minhas motas
        </Link>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link to="/registo" className={btn.primary}>
            Criar conta
          </Link>
          <Link to="/login" className={btn.secondary}>
            Iniciar sessão
          </Link>
        </div>
      )}
    </section>
  )
}
