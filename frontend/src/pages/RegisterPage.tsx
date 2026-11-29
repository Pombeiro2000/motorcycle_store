import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { ErrorAlert, Field } from '../components/ui'
import { btn } from '../components/styles'
import { useAuth } from '../context/auth'
import { errorMessage } from '../services/api'

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user && !submitting) return <Navigate to={from} replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError('A password tem de ter pelo menos 8 caracteres.')
    if (password !== confirm) return setError('As passwords não coincidem.')

    setSubmitting(true)
    try {
      await register(name.trim(), email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1 className="text-center text-2xl font-bold">Criar conta</h1>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm" noValidate>
        {error && <ErrorAlert>{error}</ErrorAlert>}
        <Field id="name" label="Nome" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <Field id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          hint="Pelo menos 8 caracteres."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Field
          id="confirm"
          label="Confirmar password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <p className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-600">
          <strong>Proteção de dados:</strong> guardamos apenas o seu nome, email e password (encriptada), usados exclusivamente
          para autenticação e para associar as suas configurações à sua conta. Pode pedir o acesso, a retificação ou o
          apagamento dos seus dados contactando a equipa do projeto.
        </p>
        <button type="submit" className={`${btn.primary} w-full`} disabled={submitting}>
          {submitting ? 'A criar conta…' : 'Criar conta'}
        </button>
      </form>
      <p className="text-center text-sm text-zinc-600">
        Já tem conta?{' '}
        <Link to="/login" state={location.state} className="font-medium text-red-700 underline">
          Iniciar sessão
        </Link>
      </p>
    </div>
  )
}
