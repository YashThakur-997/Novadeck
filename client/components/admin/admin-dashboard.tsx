"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  Check,
  ExternalLink,
  Loader2,
  Plus,
  Store,
  Trash2,
  Users,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import DashboardShell from "@/components/dashboard/dashboard-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface AdminClient {
  id: string
  email: string
  role: string
  restaurantId: string | null
  createdAt: string
  restaurant: {
    name: string
    slug: string
    isActive: boolean
  } | null
}

export default function AdminDashboard() {
  const { api } = useAuth()
  const [clients, setClients] = useState<AdminClient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const load = async () => {
    try {
      setClients(await api<AdminClient[]>("/api/admin/clients"))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clients")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    api<AdminClient[]>("/api/admin/clients")
      .then((data) => {
        if (cancelled) return
        setClients(data)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Failed to load clients")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [api])

  const handleDelete = async (client: AdminClient) => {
    const ok = window.confirm(
      `Delete "${client.restaurant?.name ?? client.email}"? This also removes their restaurant and menu.`
    )
    if (!ok) return
    setDeleting(client.id)
    try {
      await api(`/api/admin/clients/${client.id}`, { method: "DELETE" })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete client")
    } finally {
      setDeleting(null)
    }
  }

  return (
    <DashboardShell
      role="ADMIN"
      navItems={[{ id: "clients", label: "Clients", icon: Users }]}
      activeId="clients"
      onNavigate={() => {}}
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            Restaurants on the platform
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          New client
        </Button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 size={18} className="animate-spin" />
          Loading clients…
        </p>
      ) : clients.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            No clients yet. Create your first one.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {clients.map((client) => (
            <Card key={client.id}>
              <CardHeader className="sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-muted">
                    <Store size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CardTitle className="truncate">
                        {client.restaurant?.name ?? "Unassigned"}
                      </CardTitle>
                      <span
                        className={cn(
                          "flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                          client.restaurant?.isActive
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {client.restaurant?.isActive ? (
                          <Check size={12} />
                        ) : null}
                        {client.restaurant?.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{client.email}</p>
                    <p className="text-sm text-muted-foreground">
                      /{client.restaurant?.slug} · Created{" "}
                      {new Date(client.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
                  {client.restaurant && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        window.open(`/${client.restaurant!.slug}`, "_blank")
                      }
                    >
                      <ExternalLink size={14} />
                      View menu
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={deleting === client.id}
                    onClick={() => handleDelete(client)}
                  >
                    {deleting === client.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Delete
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      <CreateClientDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async () => {
          setCreateOpen(false)
          await load()
        }}
      />
    </DashboardShell>
  )
}

interface CreateClientDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}

function CreateClientDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateClientDialogProps) {
  const { api } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [restaurantName, setRestaurantName] = useState("")
  const [slug, setSlug] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const slugify = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")

  const reset = () => {
    setEmail("")
    setPassword("")
    setRestaurantName("")
    setSlug("")
    setError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api("/api/admin/clients", {
        method: "POST",
        body: JSON.stringify({ email, password, restaurantName, slug }),
      })
      reset()
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create client")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New client</DialogTitle>
          <DialogDescription>
            Creates the restaurant and a login for its owner.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cx-name">Restaurant name</Label>
            <Input
              id="cx-name"
              value={restaurantName}
              onChange={(e) => {
                setRestaurantName(e.target.value)
                if (!slug || slug === slugify(restaurantName)) {
                  setSlug(slugify(e.target.value))
                }
              }}
              placeholder="Tasty Bites"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cx-slug">Slug (QR URL)</Label>
            <Input
              id="cx-slug"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="tasty-bites"
              required
            />
            <p className="text-xs text-muted-foreground">
              Customers will scan a QR code pointing to /{slug}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cx-email">Owner email</Label>
            <Input
              id="cx-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@tastybites.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cx-password">Password</Label>
            <Input
              id="cx-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 size={15} className="animate-spin" />}
              Create client
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}