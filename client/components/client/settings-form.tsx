"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  AtSign,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  Palette,
  Phone,
  QrCode,
  Star,
  ThumbsUp,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface RestaurantSettings {
  name: string
  slug: string
  themeConfig: { primaryColor?: string; font?: string } | null
  socialLinks: Record<string, string> | null
}

interface SocialField {
  key: string
  label: string
  icon: typeof Globe
  placeholder: string
}

const socialFields: SocialField[] = [
  { key: "instagram", label: "Instagram", icon: AtSign, placeholder: "your_handle" },
  { key: "facebook", label: "Facebook", icon: ThumbsUp, placeholder: "your_page" },
  { key: "website", label: "Website", icon: Globe, placeholder: "https://your-site.com" },
  { key: "phone", label: "Phone", icon: Phone, placeholder: "+1 555 000 1234" },
  { key: "email", label: "Email", icon: Mail, placeholder: "hello@restaurant.com" },
  { key: "googleReviewId", label: "Google Review place ID", icon: Star, placeholder: "google review place id" },
]

export default function SettingsForm() {
  const { api } = useAuth()
  const [settings, setSettings] = useState<RestaurantSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    api<RestaurantSettings>("/api/client/settings")
      .then((data) => {
        if (cancelled) return
        setSettings(data)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Failed to load settings")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [api])

  const update = (patch: Partial<RestaurantSettings>) =>
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev))

  const setSocial = (key: string, value: string) =>
    setSettings((prev) =>
      prev
        ? { ...prev, socialLinks: { ...prev.socialLinks, [key]: value } }
        : prev
    )

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!settings) return
    setBusy(true)
    setSaved(false)
    try {
      await api("/api/client/settings", {
        method: "PATCH",
        body: JSON.stringify({
          name: settings.name,
          themeConfig: settings.themeConfig ?? {},
          socialLinks: settings.socialLinks ?? {},
        }),
      })
      setSaved(true)
      setError(null)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings")
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 size={18} className="animate-spin" />
        Loading settings…
      </p>
    )
  }

  if (!settings) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        Unable to load settings.
      </p>
    )
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Restaurant details, theme, and social links shown to customers
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Restaurant</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="st-name">Restaurant name</Label>
            <Input
              id="st-name"
              value={settings.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>QR menu URL</Label>
            <div className="flex items-center gap-2">
              <div className="flex h-10 flex-1 items-center gap-2 rounded-2xl border border-border bg-muted/50 px-3 text-sm text-muted-foreground">
                <QrCode size={16} className="shrink-0" />
                /{settings.slug}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.open(`/${settings.slug}`, "_blank")}
              >
                <ExternalLink size={15} />
                Open
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Point your table QR codes to this URL. Slug cannot be changed here.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette size={16} />
            Theme
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center gap-4">
            <div className="space-y-2">
              <Label htmlFor="st-color">Primary color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="st-color"
                  type="color"
                  value={settings.themeConfig?.primaryColor ?? "#16a34a"}
                  onChange={(e) =>
                    update({
                      themeConfig: {
                        ...settings.themeConfig,
                        primaryColor: e.target.value,
                      },
                    })
                  }
                  className="size-10 shrink-0 cursor-pointer rounded-xl border border-border bg-background p-1"
                />
                <Input
                  value={settings.themeConfig?.primaryColor ?? "#16a34a"}
                  onChange={(e) =>
                    update({
                      themeConfig: {
                        ...settings.themeConfig,
                        primaryColor: e.target.value,
                      },
                    })
                  }
                  className="w-32"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Used as your accent color on the customer-facing menu page.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Social links</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {socialFields.map((field) => {
            const Icon = field.icon
            return (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={`sl-${field.key}`} className="flex items-center gap-1.5">
                  <Icon size={14} className="text-muted-foreground" />
                  {field.label}
                </Label>
                <Input
                  id={`sl-${field.key}`}
                  value={settings.socialLinks?.[field.key] ?? ""}
                  onChange={(e) => setSocial(field.key, e.target.value)}
                  placeholder={field.placeholder}
                />
              </div>
            )
          })}
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          Save settings
        </Button>
        {saved && (
          <span className="text-sm font-medium text-primary">
            Settings saved
          </span>
        )}
      </div>
    </form>
  )
}