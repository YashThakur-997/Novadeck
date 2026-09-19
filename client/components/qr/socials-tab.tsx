"use client";

import {
  Camera,
  ThumbsUp,
  Globe,
  Phone,
  Mail,
  ExternalLink,
  Star,
  Share2,
  Check,
} from "lucide-react";
import { useState } from "react";
import { copyText } from "@/lib/utils";
import type { Restaurant } from "@/lib/api";

interface SocialsTabProps {
  restaurant: Restaurant;
  variant?: "light" | "dark";
}

export default function SocialsTab({
  restaurant,
  variant = "light",
}: SocialsTabProps) {
  const socials = restaurant.socialLinks ?? {};
  const [copied, setCopied] = useState(false);
  const isDark = variant === "dark";

  const googleReviewUrl = socials.googleReviewId
    ? `https://search.google.com/local/writereview?placeid=${socials.googleReviewId}`
    : null;

  const socialItems = [
    {
      key: "google",
      label: "Google Reviews",
      handle: socials.googleReviewId ? "Rate us 5 Stars on Google" : null,
      desc: "Help others discover our food and service",
      icon: Star,
      iconColor: "text-amber-500",
      iconBg: "bg-amber-500/10 border-amber-500/20",
      actionLabel: "Write Review",
      url: googleReviewUrl,
      isSpecial: true,
    },
    {
      key: "instagram",
      label: "Instagram",
      handle: socials.instagram ? `@${socials.instagram.replace(/^@/, "")}` : null,
      desc: "Daily specials, behind-the-scenes & stories",
      icon: Camera,
      iconColor: "text-pink-500",
      iconBg: "bg-gradient-to-tr from-amber-500/20 via-pink-500/20 to-purple-500/20 border-pink-500/20",
      actionLabel: "Follow",
      url: socials.instagram ? `https://instagram.com/${socials.instagram.replace(/^@/, "")}` : null,
    },
    {
      key: "facebook",
      label: "Facebook",
      handle: socials.facebook,
      desc: "Events, promotions & community updates",
      icon: ThumbsUp,
      iconColor: "text-blue-500",
      iconBg: "bg-blue-500/10 border-blue-500/20",
      actionLabel: "Visit Page",
      url: socials.facebook ? `https://facebook.com/${socials.facebook}` : null,
    },
    {
      key: "website",
      label: "Official Website",
      handle: socials.website,
      desc: "Explore full menu, story & catering services",
      icon: Globe,
      iconColor: "text-emerald-500",
      iconBg: "bg-emerald-500/10 border-emerald-500/20",
      actionLabel: "Visit Site",
      url: socials.website ? (socials.website.startsWith("http") ? socials.website : `https://${socials.website}`) : null,
    },
    {
      key: "phone",
      label: "Phone / WhatsApp",
      handle: socials.phone,
      desc: "Table reservations & direct inquiries",
      icon: Phone,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-500/10 border-emerald-500/20",
      actionLabel: "Call Now",
      url: socials.phone ? `tel:${socials.phone}` : null,
    },
    {
      key: "email",
      label: "Email Support",
      handle: socials.email,
      desc: "Corporate catering, queries & feedback",
      icon: Mail,
      iconColor: "text-violet-500",
      iconBg: "bg-violet-500/10 border-violet-500/20",
      actionLabel: "Email Us",
      url: socials.email ? `mailto:${socials.email}` : null,
    },
  ];

  const activeLinks = socialItems.filter((item) => item.handle || item.url);

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: restaurant.name,
          text: `Check out ${restaurant.name} menu and socials on NovaDeck!`,
          url: window.location.href,
        });
        return;
      } catch {
        // Share sheet dismissed/cancelled — fall through to clipboard copy.
      }
    }
    const ok = await copyText(window.location.href);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const surface = isDark
    ? "border-white/10 bg-[#16161c]"
    : "border-border/80 bg-card";
  const surfaceHover = isDark
    ? "hover:border-white/20 hover:shadow-black/40"
    : "hover:border-border hover:shadow-lg/60";
  const heading = isDark ? "text-stone-100" : "text-foreground";
  const subtle = isDark ? "text-stone-400" : "text-muted-foreground";

  return (
    <div className="px-4 py-5 space-y-6">
      {/* Header Banner Card */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-5 shadow-xs bg-gradient-to-br ${
          isDark
            ? "border-white/10 from-[#16161c] via-[#16161c] to-white/[0.04]"
            : "border-border/80 from-card via-card to-muted/40"
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`text-base font-extrabold tracking-tight ${heading}`}>
              Connect & Follow
            </h2>
            <p className={`mt-0.5 text-xs ${subtle}`}>
              Official channels and links for {restaurant.name}
            </p>
          </div>
          <button
            onClick={handleShare}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-xs active:scale-95 transition-all ${
              isDark
                ? "border-white/10 bg-white/5 text-stone-100 hover:bg-white/10"
                : "border-border/80 bg-background/80 text-foreground hover:bg-muted"
            }`}
          >
            {copied ? (
              <>
                <Check size={13} className="text-emerald-600" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Share2 size={13} className={isDark ? "text-stone-400" : "text-muted-foreground"} />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </div>

      {activeLinks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div
            className={`flex size-14 items-center justify-center rounded-2xl mb-3 ${
              isDark ? "bg-white/5 text-stone-400" : "bg-muted text-muted-foreground"
            }`}
          >
            <Globe size={24} />
          </div>
          <p className={`text-sm font-semibold ${heading}`}>No Social Links Yet</p>
          <p className={`mt-1 text-xs max-w-xs ${subtle}`}>
            The restaurant hasn&apos;t added social channels yet. Check back soon!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeLinks.map((link) => {
            const Icon = link.icon;
            return (
              <a
                key={link.key}
                href={link.url ?? "#"}
                target={
                  link.key === "phone" || link.key === "email" ? undefined : "_blank"
                }
                rel={
                  link.key === "phone" || link.key === "email"
                    ? undefined
                    : "noopener noreferrer"
                }
                className={`group flex items-center justify-between gap-3.5 rounded-2xl border p-4 transition-all hover:shadow-md hover:translate-y-[-1px] active:scale-[0.99] ${surface} ${surfaceHover}`}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${link.iconBg} ${link.iconColor} shadow-2xs group-hover:scale-105 transition-transform`}
                  >
                    <Icon size={20} className={link.isSpecial ? "fill-amber-500" : undefined} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold text-sm truncate ${heading}`}>
                        {link.label}
                      </span>
                      {link.isSpecial && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.2 text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                          Recommended
                        </span>
                      )}
                    </div>
                    <span className={`block truncate text-xs font-medium mt-0.5 ${subtle}`}>
                      {link.handle || link.desc}
                    </span>
                  </div>
                </div>

                <div
                  className={`flex items-center gap-1.5 shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                    isDark
                      ? "bg-white/5 text-stone-100 group-hover:bg-emerald-600 group-hover:text-white"
                      : "bg-muted/60 text-foreground group-hover:bg-emerald-600 group-hover:text-white"
                  }`}
                >
                  <span>{link.actionLabel}</span>
                  <ExternalLink size={12} className="opacity-70 group-hover:opacity-100" />
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}