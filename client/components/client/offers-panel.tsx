"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  BadgePercent,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ImageUploader from "./image-uploader";

interface Offer {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  menuItemId: string | null;
  menuItem?: { id: string; name: string } | null;
}

interface OfferInput {
  title: string;
  subtitle: string;
  imageUrl: string;
  menuItemId: string;
  isActive: boolean;
}

const EMPTY_FORM: OfferInput = {
  title: "",
  subtitle: "",
  imageUrl: "",
  menuItemId: "",
  isActive: true,
};

export default function OffersPanel() {
  const { api } = useAuth();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [items, setItems] = useState<{ id: string; name: string }[]>([]);
  const [editing, setEditing] = useState<Offer | "new" | null>(null);
  const [form, setForm] = useState<OfferInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const data = await api<{ offers: Offer[] }>("/api/client/offers");
    setOffers(data.offers ?? []);
  };

  useEffect(() => {
    void (async () => {
      try {
        const data = await api<{ offers: Offer[] }>("/api/client/offers");
        setOffers(data.offers ?? []);
        const menu = await api<{ items: { id: string; name: string }[] }>(
          "/api/client/items"
        ).catch(() => null);
        setItems(menu?.items ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load offers"
        );
        setOffers([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEditor = (offer: Offer | "new") => {
    setError(null);
    setEditing(offer);
    if (offer === "new") {
      setForm({ ...EMPTY_FORM, isActive: true });
    } else {
      setForm({
        title: offer.title,
        subtitle: offer.subtitle ?? "",
        imageUrl: offer.imageUrl,
        menuItemId: offer.menuItemId ?? "",
        isActive: offer.isActive,
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    const payload = {
      title: form.title,
      subtitle: form.subtitle || undefined,
      imageUrl: form.imageUrl,
      menuItemId: form.menuItemId || null,
      isActive: form.isActive,
    };
    try {
      if (editing === "new") {
        await api("/api/client/offers", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } else {
        await api(`/api/client/offers/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save offer");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (offer: Offer) => {
    try {
      await api(`/api/client/offers/${offer.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !offer.isActive }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update offer");
    }
  };

  const remove = async (offer: Offer) => {
    if (!window.confirm(`Delete offer "${offer.title}"?`)) return;
    try {
      await api(`/api/client/offers/${offer.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete offer");
    }
  };

  if (offers === null) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <BadgePercent className="size-5 text-emerald-600" />
            Offers &amp; Banners
          </h2>
          <p className="text-sm text-muted-foreground">
            Promotional banners shown in the auto-scrolling strip on the
            customer menu.
          </p>
        </div>
        <Button size="sm" onClick={() => openEditor("new")}>
          <Plus />
          Add offer
        </Button>
      </div>

      {error && (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {editing && (
        <Card>
          <CardContent className="pt-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="offer-title">Title</Label>
                  <Input
                    id="offer-title"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    placeholder="e.g. 20% off all starters"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="offer-subtitle">Subtitle (optional)</Label>
                  <Input
                    id="offer-subtitle"
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm({ ...form, subtitle: e.target.value })
                    }
                    placeholder="e.g. Minimum order ₹299"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Banner image</Label>
                <ImageUploader
                  value={form.imageUrl}
                  onChange={(url) => setForm({ ...form, imageUrl: url ?? "" })}
                />
                {!form.imageUrl && (
                  <p className="text-xs text-muted-foreground">
                    Upload a wide banner image (recommended ratio ~16:9).
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="offer-link">Link to a dish (optional)</Label>
                <div className="flex items-center gap-2">
                  <Link2 className="size-4 text-muted-foreground" />
                  <select
                    id="offer-link"
                    value={form.menuItemId}
                    onChange={(e) =>
                      setForm({ ...form, menuItemId: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-border bg-input/30 px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <option value="">None — no link</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="size-4 accent-emerald-600"
                />
                Active (visible to customers)
              </label>

              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={saving || !form.imageUrl}>
                  {saving && <Loader2 className="animate-spin" />}
                  {editing === "new" ? "Add offer" : "Save changes"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(null)}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {offers.length === 0 && !editing ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No offers yet. Click “Add offer” to create your first banner.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {offers.map((offer) => (
            <Card key={offer.id}>
              <CardContent className="p-0">
                <div className="relative h-32 w-full overflow-hidden">
                  <Image
                    src={offer.imageUrl}
                    alt={offer.title}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <span
                    className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      offer.isActive
                        ? "bg-emerald-500 text-white"
                        : "bg-stone-400 text-white"
                    }`}
                  >
                    {offer.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <p className="font-medium leading-snug">{offer.title}</p>
                    {offer.subtitle && (
                      <p className="text-sm text-muted-foreground">
                        {offer.subtitle}
                      </p>
                    )}
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      {offer.menuItem ? (
                        <>
                          <Link2 className="size-3" />
                          Links to: {offer.menuItem.name}
                        </>
                      ) : (
                        "No dish link"
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => openEditor(offer)}
                    >
                      <Pencil />
                      Edit
                    </Button>
                    <Button
                      size="xs"
                      variant={
                        offer.isActive ? "secondary" : "default"
                      }
                      onClick={() => toggleActive(offer)}
                    >
                      {offer.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="xs"
                      variant="destructive"
                      onClick={() => remove(offer)}
                    >
                      <Trash2 />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}