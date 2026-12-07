import axios, { AxiosError } from "axios"

const TOKEN_KEY = "bioskop_token"

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const api = axios.create({
  baseURL: "/api",
  headers: { Accept: "application/json" },
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear()
      window.dispatchEvent(new Event("auth:logout"))
    }
    return Promise.reject(error)
  },
)

interface LaravelError {
  message?: string
  errors?: Record<string, string[]>
}

/** Ambil pesan error yang ramah pengguna dari response Laravel. */
export function errorMessage(error: unknown, fallback = "Terjadi kesalahan. Silakan coba lagi.") {
  if (error instanceof AxiosError) {
    const data = error.response?.data as LaravelError | undefined
    if (data?.errors) {
      const first = Object.values(data.errors)[0]?.[0]
      if (first) return first
    }
    if (data?.message) return data.message
  }
  return fallback
}

/** Error validasi per field dari response 422 Laravel. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof AxiosError) {
    const data = error.response?.data as LaravelError | undefined
    if (data?.errors) {
      return Object.fromEntries(Object.entries(data.errors).map(([k, v]) => [k, v[0]]))
    }
  }
  return {}
}
