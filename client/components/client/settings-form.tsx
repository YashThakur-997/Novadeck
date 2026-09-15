"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import {
  AtSign,
  Check,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  Palette,
  Phone,
  Printer,
  QrCode,
  Star,
  ThumbsUp,
} from "lucide-react"
import { QRCodeCanvas } from "qrcode.react"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import ImageUploader from "./image-uploader"
import { useI18n } from "@/lib/i18n"

interface RestaurantSettings {
  name: string
  slug: string
  imageUrl: string | null
  tableCount: number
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
  const { t } = useI18n()
  const [settings, setSettings] = useState<RestaurantSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const qrRef = useRef<HTMLCanvasElement>(null)
  const reviewQrRef = useRef<HTMLCanvasElement>(null)

  const base =
    process.env.NEXT_PUBLIC_BASE_URL ??
    (typeof window !== "undefined" ? window.location.origin : "") ??
    ""
  const orderUrl = `${base}/${settings?.slug ?? ""}/order`
  const reviewUrl = `${base}/${settings?.slug ?? ""}?tab=review`

  const downloadQr = (canvas: HTMLCanvasElement | null, filename: string) => {
    if (!canvas || !settings) return
    const link = document.createElement("a")
    link.href = canvas.toDataURL("image/png")
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const printQr = (canvas: HTMLCanvasElement | null, label: string = "Scan to pick your table", targetUrl: string = orderUrl) => {
    if (!canvas || !settings) return
    const win = window.open("", "_blank", "width=420,height=600")
    if (!win) return
    win.document.write(`
      <html><head><title>QR - ${settings.name}</title>
      <style>
        body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; margin:0; padding:24px; text-align:center; }
        img { width:240px; height:240px; }
        h1 { font-size:20px; margin:0; }
        p { margin:0; color:#555; font-size:13px; }
      </style></head>
      <body>
        <img src="${canvas.toDataURL("image/png")}" alt="QR code" />
        <h1>${settings.name}</h1>
        <p>${label}</p>
        <p style="font-size:11px;color:#888;">${targetUrl}</p>
        <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 300); };<\/script>
      </body></html>
    `)
    win.document.close()
  }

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
        setError(err instanceof Error ? err.message : t("Failed to load settings"))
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
          imageUrl: settings.imageUrl,
          tableCount: settings.tableCount,
          themeConfig: settings.themeConfig ?? {},
          socialLinks: settings.socialLinks ?? {},
        }),
      })
      setSaved(true)
      setError(null)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to save settings"))
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 size={18} className="animate-spin" />
        {t("Loading settings…")}
      </p>
    )
  }

  if (!settings) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        {t("Unable to load settings.")}
      </p>
    )
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("Settings")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("Restaurant details, theme, and social links shown to customers")}
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("Restaurant")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2">
            <Label>{t("Restaurant image")}</Label>
            <ImageUploader
              value={settings.imageUrl}
              onChange={(url) => update({ imageUrl: url })}
            />
            <p className="text-xs text-muted-foreground">
              {t("Shown as a cover photo at the top of your QR menu page.")}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-name">{t("Restaurant name")}</Label>
            <Input
              id="st-name"
              value={settings.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-count">{t("Number of tables")}</Label>
            <Input
              id="st-count"
              type="number"
              min={1}
              max={200}
              value={settings.tableCount}
              onChange={(e) =>
                update({
                  tableCount: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                })
              }
            />
            <p className="text-xs text-muted-foreground">
              {t("Customers pick their seat from these on the table QR. Occupied tables are hidden until the guests leave.")}
            </p>
          </div>
          <div className="space-y-2">
            <Label>{t("Table QR URL")}</Label>
            <div className="flex items-center gap-2">
              <div className="flex h-10 flex-1 items-center gap-2 rounded-2xl border border-border bg-muted/50 px-3 text-sm text-muted-foreground">
                <QrCode size={16} className="shrink-0" />
                /{settings.slug}/order
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.open(`/${settings.slug}/order`, "_blank")}
              >
                <ExternalLink size={15} />
                {t("Open")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("Put this on tables. Guests scan, pick their table, and order.")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted/30 p-4">
              <div className="rounded-xl bg-white p-2 shadow-sm">
                <QRCodeCanvas
                  ref={qrRef}
                  value={orderUrl}
                  size={176}
                  level="M"
                  marginSize={2}
                />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold">{t("Table QR")}</p>
                <p className="break-all text-xs text-muted-foreground">
                  {orderUrl}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadQr(qrRef.current, `${settings?.slug}-table-qr.png`)}
                >
                  <Download size={14} />
                  {t("Save image")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => printQr(qrRef.current, t("Scan to pick your table & order"), orderUrl)}
                >
                  <Printer size={14} />
                  {t("Print")}
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted/30 p-4">
              <div className="rounded-xl bg-white p-2 shadow-sm">
                <QRCodeCanvas
                  ref={reviewQrRef}
                  value={reviewUrl}
                  size={176}
                  level="M"
                  marginSize={2}
                />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold">{t("Review QR")}</p>
                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                >
                  {reviewUrl}
                </a>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadQr(reviewQrRef.current, `${settings?.slug}-review-qr.png`)}
                >
                  <Download size={14} />
                  {t("Save image")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => printQr(reviewQrRef.current, t("Scan to leave a Google Review"), reviewUrl)}
                >
                  <Printer size={14} />
                  {t("Print")}
                </Button>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("Use the Table QR on tables, and the Review QR at the counter for feedback.")}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette size={16} />
            {t("Theme")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center gap-4">
            <div className="space-y-2">
              <Label htmlFor="st-color">{t("Primary color")}</Label>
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
              {t("Used as your accent color on the customer-facing menu page.")}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("Social links")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {socialFields.map((field) => {
            const Icon = field.icon
            return (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={`sl-${field.key}`} className="flex items-center gap-1.5">
                  <Icon size={14} className="text-muted-foreground" />
                  {t(field.label)}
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
          {t("Save settings")}
        </Button>
        {saved && (
          <span className="text-sm font-medium text-primary">
            {t("Settings saved")}
          </span>
        )}
      </div>
    </form>
  )
}
