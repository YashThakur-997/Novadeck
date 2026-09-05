"use client"

import { useEffect, type ComponentType, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Loader2, LogOut } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { cn } from "@/lib/utils"

export interface ShellNavItem {
  id: string
  label: string
  icon: ComponentType<{ size?: number; className?: string }>
}

interface DashboardShellProps {
  role: "ADMIN" | "CLIENT"
  navItems: ShellNavItem[]
  activeId: string
  onNavigate: (id: string) => void
  embedded?: boolean
  children: ReactNode
}

export default function DashboardShell({
  role,
  navItems,
  activeId,
  onNavigate,
  embedded,
  children,
}: DashboardShellProps) {
  const router = useRouter()
  const { user, loading, logout } = useAuth()

  useEffect(() => {
    if (loading || !user) return
    if (user.role !== role) {
      router.replace(user.role === "ADMIN" ? "/admin" : "/client")
    }
  }, [loading, user, role, router])

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        <Loader2 size={20} className="mr-2 animate-spin" />
        Loading…
      </div>
    )
  }

  if (!user || user.role !== role) return null

  const handleLogout = () => {
    logout()
    if (!embedded) router.replace("/login")
  }

  return (
    <div className={cn("relative bg-muted/40", embedded ? "h-full" : "min-h-dvh")}>
      <aside
        className={cn(
          "inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-background md:flex",
          embedded ? "absolute" : "fixed"
        )}
      >
        <div className="px-6 py-5 text-lg font-bold tracking-tight">
          VyntraSaaS
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeId === item.id
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon size={18} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-border p-4">
          <p className="truncate text-sm font-medium">{user.email}</p>
          <p className="text-xs text-muted-foreground">
            {user.role === "ADMIN" ? "Admin" : "Restaurant"} account
          </p>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background px-4 py-3 md:hidden">
          <span className="font-bold tracking-tight">VyntraSaaS</span>
          <span className="text-sm text-muted-foreground">{user.email}</span>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Logout
          </button>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-border bg-background px-4 py-2 md:hidden">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeId === item.id
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon size={15} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}