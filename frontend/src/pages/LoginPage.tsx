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
  const [showPassword, setShowPassword] = useState(false)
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
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"
        noValidate
      >
        <div className="mb-5 space-y-1 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Iniciar sessão</h1>
          {sessionExpired ? (
            <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              A tua sessão expirou. Inicia sessão novamente para continuar.
            </p>
          ) : (
            location.state?.from && <p className="text-sm text-zinc-600">Inicia sessão para continuar.</p>
          )}
        </div>

        {error && <ErrorAlert>{error}</ErrorAlert>}

        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="space-y-2">
          <Field
            id="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-900"
            >
              {showPassword ? 'Ocultar password' : 'Mostrar password'}
            </button>
          </div>
        </div>

        <button type="submit" className={`${btn.primary} mt-1 w-full`} disabled={submitting}>
          {submitting ? 'A entrar…' : 'Entrar'}
        </button>
      </form>

      <p className="text-center text-sm text-zinc-600">
        Ainda não tens conta?{' '}
        <Link to="/registo" state={location.state} className="font-medium text-red-700 underline">
          Criar conta
        </Link>
      </p>
    </div>
  )
}