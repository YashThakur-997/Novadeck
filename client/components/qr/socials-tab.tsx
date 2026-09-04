"use client";

import { Camera, ThumbsUp, Globe, Phone, Mail, ExternalLink } from "lucide-react";
import type { Restaurant } from "@/lib/api";

interface SocialsTabProps {
  restaurant: Restaurant;
}

const links = [
  { key: "instagram", label: "Instagram", icon: Camera, url: (id: string) => `https://instagram.com/${id}` },
  { key: "facebook", label: "Facebook", icon: ThumbsUp, url: (id: string) => `https://facebook.com/${id}` },
  { key: "website", label: "Website", icon: Globe, url: (id: string) => id },
  { key: "phone", label: "Phone", icon: Phone, url: (id: string) => `tel:${id}` },
  { key: "email", label: "Email", icon: Mail, url: (id: string) => `mailto:${id}` },
];

export default function SocialsTab({ restaurant }: SocialsTabProps) {
  const socials = restaurant.socialLinks ?? {};

  const available = links.filter((link) => socials[link.key]);

  if (available.length === 0) {
    return (
      <p className="px-5 py-16 text-center text-sm text-muted-foreground">
        No social links available yet.
      </p>
    );
  }

  return (
    <div className="space-y-3 px-5 py-4">
      {available.map((link) => {
        const Icon = link.icon;
        const id = socials[link.key]!;
        return (
          <a
            key={link.key}
            href={link.url(id)}
            target={link.key === "phone" || link.key === "email" ? undefined : "_blank"}
            rel={link.key === "phone" || link.key === "email" ? undefined : "noopener noreferrer"}
            className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-muted"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-[var(--accent)]">
              <Icon size={20} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">{link.label}</span>
              <span className="block truncate text-sm text-muted-foreground">{id}</span>
            </span>
            <ExternalLink size={16} className="text-muted-foreground" />
          </a>
        );
      })}
    </div>
  );
}
