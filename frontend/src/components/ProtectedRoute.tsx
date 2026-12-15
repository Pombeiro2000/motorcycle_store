import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/auth'
import { Spinner } from './ui'

/** Só deixa passar utilizadores autenticados; os outros vão para o login e voltam depois. */
export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
