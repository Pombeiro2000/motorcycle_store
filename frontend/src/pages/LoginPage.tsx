import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { ErrorAlert, Field } from '../components/ui'
import { btn } from '../components/styles'
import { useAuth } from '../context/auth'
import { errorMessage } from '../services/api'

export function LoginPage() {
  const { user, login, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/minhas-motas'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user && !submitting) return <Navigate to={from} replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">Iniciar sessão</h1>
        {sessionExpired ? (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            A sua sessão expirou. Inicie sessão novamente.
          </p>
        ) : (
          location.state?.from && <p className="text-sm text-zinc-600">Inicie sessão para continuar.</p>
        )}
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm" noValidate>
        {error && <ErrorAlert>{error}</ErrorAlert>}
        <Field id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className={`${btn.primary} w-full`} disabled={submitting}>
          {submitting ? 'A entrar…' : 'Entrar'}
        </button>
      </form>
      <p className="text-center text-sm text-zinc-600">
        Ainda não tem conta?{' '}
        <Link to="/registo" state={location.state} className="font-medium text-red-700 underline">
          Criar conta
        </Link>
      </p>
    </div>
  )
}
