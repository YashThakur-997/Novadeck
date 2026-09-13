"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  Armchair,
  Check,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Layers,
  Loader2,
  Power,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  Utensils,
  XCircle,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import DashboardShell from "@/components/dashboard/dashboard-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
    id?: string
    name: string
    slug: string
    isActive: boolean
    tableCount?: number
    imageUrl?: string | null
    themeConfig?: any
    _count?: {
      categories: number
      items: number
      orders: number
      sessions: number
    }
  } | null
}

export default function AdminDashboard() {
  const { api } = useAuth()
  const [clients, setClients] = useState<AdminClient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<AdminClient | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toggling, setToggling] = useState<string | null>(null)

  const load = async () => {
    try {
      setClients(await api<AdminClient[]>("/api/admin/clients"))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clients")
    } finally {
      setLoading(false)
    }
  };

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
      `Delete "${client.restaurant?.name ?? client.email}"? This permanently removes their restaurant, menu, and orders.`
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

  const handleToggleStatus = async (client: AdminClient) => {
    setToggling(client.id)
    try {
      await api(`/api/admin/clients/${client.id}/toggle-status`, {
        method: "POST",
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle status")
    } finally {
      setToggling(null)
    }
  }

  const totalClients = clients.length
  const activeClients = clients.filter((c) => c.restaurant?.isActive).length
  const totalTables = clients.reduce((sum, c) => sum + (c.restaurant?.tableCount ?? 0), 0)
  const totalMenuItems = clients.reduce((sum, c) => sum + (c.restaurant?._count?.items ?? 0), 0)

  return (
    <DashboardShell
      role="ADMIN"
      navItems={[{ id: "clients", label: "Clients", icon: Users }]}
      activeId="clients"
      onNavigate={() => {}}
    >
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">Client Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage restaurant tenants, adjust table capacities, and oversee platform menus
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
          <Plus size={16} className="mr-1.5" />
          Add Restaurant Client
        </Button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive font-medium">
          {error}
        </p>
      )}

      {/* Platform Metrics Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="rounded-2xl border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
              <Store size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Total Restaurants</p>
              <p className="text-xl font-black">{totalClients}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Active Tenants</p>
              <p className="text-xl font-black">{activeClients}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
              <Armchair size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Configured Tables</p>
              <p className="text-xl font-black">{totalTables}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300">
              <Utensils size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Total Menu Items</p>
              <p className="text-xl font-black">{totalMenuItems}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground justify-center">
          <Loader2 size={18} className="animate-spin text-emerald-600" />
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
            <Card key={client.id} className="rounded-2xl overflow-hidden transition-all hover:shadow-md">
              <CardHeader className="p-5 flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted text-foreground">
                    <Store size={22} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-lg font-bold truncate">
                        {client.restaurant?.name ?? "Unassigned"}
                      </CardTitle>
                      <span
                        className={cn(
                          "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                          client.restaurant?.isActive
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300/40"
                            : "bg-muted text-muted-foreground border border-border"
                        )}
                      >
                        {client.restaurant?.isActive ? (
                          <Check size={12} strokeWidth={3} />
                        ) : null}
                        {client.restaurant?.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{client.email}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Slug: <span className="font-semibold text-foreground">/{client.restaurant?.slug}</span> · Created{" "}
                      {new Date(client.createdAt).toLocaleDateString()}
                    </p>

                    {/* Stats pills */}
                    {client.restaurant && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          <Armchair size={12} className="text-emerald-600" />
                          {client.restaurant.tableCount ?? 20} Tables
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          <Utensils size={12} className="text-purple-600" />
                          {client.restaurant._count?.items ?? 0} Items
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                          <Layers size={12} className="text-blue-600" />
                          {client.restaurant._count?.categories ?? 0} Categories
                        </span>
                        {(client.restaurant._count?.sessions ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                            <span className="size-1.5 rounded-full bg-rose-500 animate-pulse" />
                            {client.restaurant._count?.sessions} Live Dining
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 md:self-center pt-2 md:pt-0 border-t md:border-t-0 border-border">
                  {client.restaurant && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs font-semibold h-9"
                        onClick={() =>
                          window.open(`/${client.restaurant!.slug}`, "_blank")
                        }
                        title="View the customer QR Menu"
                      >
                        <ExternalLink size={14} className="mr-1.5 text-emerald-600" />
                        View Menu
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs font-semibold h-9"
                        onClick={() =>
                          window.open(`/${client.restaurant!.slug}/order`, "_blank")
                        }
                        title="Test the live table ordering experience"
                      >
                        <ShoppingBag size={14} className="mr-1.5 text-sky-600" />
                        Order Flow
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs font-semibold h-9"
                        onClick={() => setEditingClient(client)}
                        title="Edit restaurant name, slug, tables or reset password"
                      >
                        <Edit2 size={14} className="mr-1.5 text-amber-600" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "text-xs font-semibold h-9",
                          client.restaurant.isActive
                            ? "text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            : "text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                        )}
                        disabled={toggling === client.id}
                        onClick={() => handleToggleStatus(client)}
                        title={client.restaurant.isActive ? "Deactivate restaurant" : "Activate restaurant"}
                      >
                        {toggling === client.id ? (
                          <Loader2 size={14} className="animate-spin mr-1.5" />
                        ) : (
                          <Power size={14} className="mr-1.5" />
                        )}
                        {client.restaurant.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    className="text-xs font-semibold h-9"
                    disabled={deleting === client.id}
                    onClick={() => handleDelete(client)}
                    title="Delete client restaurant"
                  >
                    {deleting === client.id ? (
                      <Loader2 size={14} className="animate-spin mr-1.5" />
                    ) : (
                      <Trash2 size={14} className="mr-1.5" />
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

      {editingClient && (
        <EditClientDialog
          client={editingClient}
          open={Boolean(editingClient)}
          onOpenChange={(open) => {
            if (!open) setEditingClient(null)
          }}
          onUpdated={async () => {
            setEditingClient(null)
            await load()
          }}
        />
      )}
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
          <DialogTitle>New Client Restaurant</DialogTitle>
          <DialogDescription>
            Creates the restaurant tenant and a login for its manager/owner.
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
            <Button type="submit" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              {busy && <Loader2 size={15} className="animate-spin mr-1.5" />}
              Create client
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface EditClientDialogProps {
  client: AdminClient
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated: () => void
}

function EditClientDialog({
  client,
  open,
  onOpenChange,
  onUpdated,
}: EditClientDialogProps) {
  const { api } = useAuth()
  const [email, setEmail] = useState(client.email)
  const [restaurantName, setRestaurantName] = useState(client.restaurant?.name ?? "")
  const [slug, setSlug] = useState(client.restaurant?.slug ?? "")
  const [tableCount, setTableCount] = useState(client.restaurant?.tableCount ?? 20)
  const [newPassword, setNewPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const payload: Record<string, any> = {
        email: email.trim(),
        restaurantName: restaurantName.trim(),
        slug: slug.trim(),
        tableCount: Number(tableCount),
      }
      if (newPassword.trim()) {
        payload.password = newPassword.trim()
      }
      await api(`/api/admin/clients/${client.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      })
      onUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update client")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Restaurant Client</DialogTitle>
          <DialogDescription>
            Update restaurant settings, table limits, and manager credentials.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Restaurant Name</Label>
            <Input
              id="edit-name"
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="edit-slug">Slug (URL)</Label>
              <Input
                id="edit-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-tables">Physical Tables</Label>
              <Input
                id="edit-tables"
                type="number"
                min={1}
                max={200}
                value={tableCount}
                onChange={(e) => setTableCount(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-email">Login Email</Label>
            <Input
              id="edit-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-password">New Password (leave blank to keep current)</Label>
            <Input
              id="edit-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
            />
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              {busy && <Loader2 size={15} className="animate-spin mr-1.5" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}