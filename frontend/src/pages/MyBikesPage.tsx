import { useAuth } from '../context/auth'

// Página protegida: só chega aqui quem tem sessão iniciada (ver ProtectedRoute).
// Na fase 2 passa a listar as configurações guardadas.
export function MyBikesPage() {
  const { user } = useAuth()

  return (
    <section className="space-y-2">
      <h1 className="text-3xl font-bold tracking-tight">As minhas motas</h1>
      <p className="text-zinc-600">Sessão iniciada como {user?.email}.</p>
      <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-6 text-zinc-500">
        Ainda não há configurações. O configurador chega na próxima fase.
      </p>
    </section>
  )
}
