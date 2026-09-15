"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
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
import { Textarea } from "@/components/ui/textarea"
import ImageUploader from "./image-uploader"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

interface Item {
  id: string
  name: string
  description: string | null
  price: string
  imageUrl: string | null
  isAvailable: boolean
  categoryId: string
}

interface MenuCategory {
  id: string
  name: string
  sortOrder: number
  items: Item[]
}

const emptyItem = (categoryId: string): Item => ({
  id: "",
  name: "",
  description: "",
  price: "",
  imageUrl: "",
  isAvailable: true,
  categoryId,
})

export default function MenuManager() {
  const { api } = useAuth()
  const { t } = useI18n()
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newCatName, setNewCatName] = useState("")
  const [busyCat, setBusyCat] = useState(false)

  const [itemDraft, setItemDraft] = useState<Item | null>(null)
  const [itemBusy, setItemBusy] = useState(false)

  const [renaming, setRenaming] = useState<{
    open: boolean
    id: string
    name: string
  }>({ open: false, id: "", name: "" })

  const load = async () => {
    try {
      setCategories(await api<MenuCategory[]>("/api/client/categories"))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to load menu"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    api<MenuCategory[]>("/api/client/categories")
      .then((data) => {
        if (cancelled) return
        setCategories(data)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : t("Failed to load menu"))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [api])

  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim() || busyCat) return
    setBusyCat(true)
    try {
      await api("/api/client/categories", {
        method: "POST",
        body: JSON.stringify({ name: newCatName.trim(), sortOrder: categories.length }),
      })
      setNewCatName("")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to add category"))
    } finally {
      setBusyCat(false)
    }
  }

  const deleteCategory = async (cat: MenuCategory) => {
    const ok = window.confirm(
      t("Delete category {name} and all {count} item(s)?", { name: cat.name, count: cat.items.length })
    )
    if (!ok) return
    try {
      await api(`/api/client/categories/${cat.id}`, { method: "DELETE" })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to delete category"))
    }
  }

  const saveRename = async (e: FormEvent) => {
    e.preventDefault()
    if (!renaming.name.trim()) return
    try {
      await api(`/api/client/categories/${renaming.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: renaming.name.trim() }),
      })
      setRenaming({ open: false, id: "", name: "" })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to rename category"))
    }
  }

  const saveItem = async (e: FormEvent) => {
    e.preventDefault()
    if (!itemDraft) return
    if (!itemDraft.name || !itemDraft.price || !itemDraft.categoryId) return
    setItemBusy(true)
    try {
      const payload = {
        name: itemDraft.name,
        description: itemDraft.description || undefined,
        price: itemDraft.price,
        imageUrl: itemDraft.imageUrl || null,
        categoryId: itemDraft.categoryId,
        isAvailable: itemDraft.isAvailable,
      }
      if (itemDraft.id) {
        await api(`/api/client/items/${itemDraft.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      } else {
        await api("/api/client/items", {
          method: "POST",
          body: JSON.stringify(payload),
        })
      }
      setItemDraft(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to save item"))
    } finally {
      setItemBusy(false)
    }
  }

  const deleteItem = async (item: Item) => {
    const ok = window.confirm(t('Delete "{name}"?', { name: item.name }))
    if (!ok) return
    try {
      await api(`/api/client/items/${item.id}`, { method: "DELETE" })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to delete item"))
    }
  }

  const toggleAvailability = async (item: Item) => {
    try {
      await api(`/api/client/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to update item"))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("Your menu")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("Categories and items shown to customers via your QR menu page")}
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <form
        onSubmit={addCategory}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <Input
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder="New category name (e.g. Starters)"
          className="sm:max-w-xs"
        />
        <Button type="submit" disabled={busyCat || !newCatName.trim()}>
          {busyCat ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Plus size={15} />
          )}
          {t("Add category")}
        </Button>
      </form>

      {loading ? (
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 size={18} className="animate-spin" />
          {t("Loading menu…")}
        </p>
      ) : categories.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            {t("No categories yet. Add your first one above.")}
          </CardContent>
        </Card>
      ) : (
        categories.map((cat) => (
          <Card key={cat.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle className="truncate">{cat.name}</CardTitle>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {cat.items.length}
                </span>
                <div className="ml-auto flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Rename category"
                    onClick={() =>
                      setRenaming({ open: true, id: cat.id, name: cat.name })
                    }
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete category"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteCategory(cat)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              {cat.items.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {t("No items yet.")}
                </p>
              ) : (
                cat.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-border p-3"
                  >
                    <button
                      onClick={() => toggleAvailability(item)}
                      aria-label={
                        item.isAvailable ? "Mark unavailable" : "Mark available"
                      }
                      className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                        item.isAvailable
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {item.isAvailable ? (
                        <Play size={12} />
                      ) : (
                        <Pause size={12} />
                      )}
                      {item.isAvailable ? t("Available") : t("Unavailable")}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-sm font-medium",
                          !item.isAvailable && "text-muted-foreground line-through"
                        )}
                      >
                        {item.name}
                      </p>
                      {item.description && (
                        <p className="truncate text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-sm font-medium">
                      ₹
                      {Number(item.price).toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit item"
                      onClick={() => setItemDraft({ ...item })}
                    >
                      <Pencil size={15} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete item"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteItem(item)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                ))
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setItemDraft(emptyItem(cat.id))}
              >
                <Plus size={14} />
                {t("Add item")}
              </Button>
            </CardContent>
          </Card>
        ))
      )}

      <ItemDialog
        draft={itemDraft}
        categories={categories}
        busy={itemBusy}
        onChange={(patch) =>
          setItemDraft((prev) => (prev ? { ...prev, ...patch } : prev))
        }
        onSave={saveItem}
        onClose={() => setItemDraft(null)}
      />

      <Dialog
        open={renaming.open}
        onOpenChange={(open) => setRenaming((r) => ({ ...r, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Rename category")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveRename} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cat-name">{t("Category name")}</Label>
              <Input
                id="cat-name"
                value={renaming.name}
                onChange={(e) => setRenaming((r) => ({ ...r, name: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setRenaming({ open: false, id: "", name: "" })}
              >
                {t("Cancel")}
              </Button>
              <Button type="submit">{t("Save")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ItemDialogProps {
  draft: Item | null
  categories: MenuCategory[]
  busy: boolean
  onChange: (patch: Partial<Item>) => void
  onSave: (e: FormEvent) => void
  onClose: () => void
}

function ItemDialog({
  draft,
  categories,
  busy,
  onChange,
  onSave,
  onClose,
}: ItemDialogProps) {
  if (!draft) return null

  const { t } = useI18n()
  const isEditing = Boolean(draft.id)

  return (
    <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? t("Edit item") : t("Add item")}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? t("Update the item details below.")
              : t("Describe what customers will see on your menu.")}
          </DialogDescription>
        </DialogHeader>

        <DialogForm
          draft={draft}
          categories={categories}
          busy={busy}
          onChange={onChange}
          onSave={onSave}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  )
}

interface DialogFormProps {
  draft: Item
  categories: MenuCategory[]
  busy: boolean
  onChange: (patch: Partial<Item>) => void
  onSave: (e: FormEvent) => void
  onClose: () => void
}

function DialogForm({
  draft,
  categories,
  busy,
  onChange,
  onSave,
  onClose,
}: DialogFormProps) {
  const { t } = useI18n()
  return (
    <form onSubmit={onSave} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="it-name">{t("Name")}</Label>
        <Input
          id="it-name"
          value={draft.name}
          onChange={(e) => onChange({ name: e.target.value })}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="it-desc">{t("Description")}</Label>
        <Textarea
          id="it-desc"
          value={draft.description ?? ""}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="it-price">{t("Price (₹)")}</Label>
          <Input
            id="it-price"
            type="number"
            step="0.01"
            min="0"
            value={draft.price}
            onChange={(e) => onChange({ price: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="it-cat">{t("Category")}</Label>
          <select
            id="it-cat"
            value={draft.categoryId}
            onChange={(e) => onChange({ categoryId: e.target.value })}
            className="flex h-10 w-full rounded-2xl border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t("Image")}</Label>
        <ImageUploader
          value={draft.imageUrl}
          onChange={(url) => onChange({ imageUrl: url ?? "" })}
        />
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={draft.isAvailable}
          onChange={(e) => onChange({ isAvailable: e.target.checked })}
          className="size-4 accent-primary"
        />
        {t("Available to customers")}
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t("Cancel")}
        </Button>
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 size={15} className="animate-spin" />}
          {draft.id ? t("Save changes") : t("Add item")}
        </Button>
      </div>
    </form>
  )
}