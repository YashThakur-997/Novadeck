"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

export interface AuthUser {
  id: string
  email: string
  role: "ADMIN" | "CLIENT"
  restaurantId: string | null
}

interface StoredAuth {
  token: string
  user: AuthUser
}

export interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => void
  api: <T>(path: string, options?: RequestInit) => Promise<T>
}

const STORAGE_KEY = "vyntrasaas_auth"

const AuthContext = createContext<AuthContextValue | null>(null)

export { AuthContext }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.resolve().then(() => {
      if (cancelled) return
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw) setAuth(JSON.parse(raw) as StoredAuth)
      } catch {
        // ignore corrupt storage
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const login = async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      throw new Error(data?.error ?? "Login failed")
    }
    const stored: StoredAuth = { token: data.token, user: data.user }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    setAuth(stored)
    return stored.user
  }

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY)
    setAuth(null)
  }

  const api = async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> | undefined),
    }
    if (auth?.token) headers.Authorization = `Bearer ${auth.token}`
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json"
    }

    const res = await fetch(path, { ...options, headers })

    if (res.status === 401) {
      localStorage.removeItem(STORAGE_KEY)
      setAuth(null)
      throw new Error("Session expired. Please log in again.")
    }

    const data = await res.json().catch(() => null)
    if (!res.ok) {
      throw new Error(data?.error ?? "Request failed")
    }
    return data as T
  }

  return (
    <AuthContext.Provider
      value={{ user: auth?.user ?? null, loading, login, logout, api }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}