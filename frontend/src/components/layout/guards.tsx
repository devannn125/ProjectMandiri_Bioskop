import { Navigate, Outlet, useLocation, useSearchParams } from "react-router"
import { LoadingState } from "@/components/page-state"
import { useAuth } from "@/hooks/use-auth"

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingState />
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }
  return <Outlet />
}

export function RequireAdmin() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingState />
  if (!user) return <Navigate to="/login?redirect=%2Fadmin" replace />
  if (user.role !== "admin") return <Navigate to="/" replace />
  return <Outlet />
}

export function GuestOnly() {
  const { user, loading } = useAuth()
  const [params] = useSearchParams()

  if (loading) return <LoadingState />
  if (user) {
    // Setelah login, kembali ke halaman asal (?redirect=) jika ada
    const redirect = params.get("redirect")
    const fallback = user.role === "admin" ? "/admin" : "/"
    return <Navigate to={redirect && redirect.startsWith("/") ? redirect : fallback} replace />
  }
  return <Outlet />
}
