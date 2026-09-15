"use client"

import { useRef, useState, type ChangeEvent } from "react"
import Image from "next/image"
import { ImagePlus, Loader2, Trash2 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

interface SignatureResponse {
  cloudName: string
  apiKey: string
  timestamp: string
  signature: string
  folder: string
}

interface ImageUploaderProps {
  value?: string | null
  onChange: (url: string | null) => void
}

export default function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const { api } = useAuth()
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError(null)
    try {
      const { cloudName, apiKey, timestamp, signature, folder } =
        await api<SignatureResponse>("/api/client/upload-signature")

      const form = new FormData()
      form.append("file", file)
      form.append("api_key", apiKey)
      form.append("timestamp", timestamp)
      form.append("signature", signature)
      form.append("folder", folder)

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: form }
      )
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.error?.message ?? t("Upload failed"))
      }
      onChange(data.secure_url as string)
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Upload failed"))
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        {value ? (
          <Image
            src={value}
            alt={t("Preview")}
            width={56}
            height={56}
            unoptimized
            className="size-14 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-border text-muted-foreground">
            <ImagePlus size={18} />
          </div>
        )}
        <div className="flex flex-col items-start gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading && <Loader2 size={14} className="animate-spin" />}
            {value ? t("Replace image") : t("Upload image")}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => onChange(null)}
            >
              <Trash2 size={14} />
              {t("Remove")}
            </Button>
          )}
        </div>
      </div>
      {uploading && (
        <p className="text-xs text-muted-foreground">{t("Uploading…")}</p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}