"use client";

import { useState, useEffect, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Utensils,
  Star,
  Share2,
  Check,
  Sparkles,
  MapPin,
  UtensilsCrossed,
  Share2Icon,
} from "lucide-react";
import type { Restaurant } from "@/lib/api";
import BottomNav from "./bottom-nav";
import MenuTab from "./menu-tab";
import ReviewTab from "./review-tab";
import SocialsTab from "./socials-tab";
import WaiterBell from "./waiter-bell";
import { cn, copyText } from "@/lib/utils";

const DEFAULT_ACCENT = "#16a34a";

interface QRClientViewProps {
  restaurant: Restaurant;
  showMenu?: boolean;
}

export default function QRClientView({
  restaurant,
  showMenu = true,
}: QRClientViewProps) {
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") as "menu" | "review" | "socials" | null;

  const [activeTab, setActiveTab] = useState<"menu" | "review" | "socials">(
    requestedTab && ["menu", "review", "socials"].includes(requestedTab)
      ? requestedTab
      : showMenu
      ? "menu"
      : "review"
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (requestedTab && ["menu", "review", "socials"].includes(requestedTab)) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: restaurant.name,
          text: `Check out ${restaurant.name} on NovaDeck!`,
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

  return (
    <div
      className="min-h-dvh bg-slate-100/70 dark:bg-background/95 text-foreground flex justify-center"
      style={{ "--accent": accent } as CSSProperties}
    >
      {/* Centered Mobile-First Application Shell */}
      <div className="w-full max-w-md min-h-dvh bg-background border-x border-border/40 shadow-2xl relative flex flex-col pb-28">
        {/* Hero Section */}
        {restaurant.imageUrl ? (
          <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-b-[2rem] shadow-md bg-slate-900">
            <Image
              src={restaurant.imageUrl}
              alt={restaurant.name}
              fill
              unoptimized
              priority
              sizes="(max-width: 768px) 100vw, 448px"
              className="object-cover object-center transform hover:scale-105 transition-transform duration-700"
            />
            {/* Multi-layer Gradient Overlays for crystal clear contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/30" />

            {/* Top Bar inside Banner */}
            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-emerald-400 border border-white/10 shadow-xs">
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Open for Dining</span>
              </span>

              <button
                onClick={handleShare}
                className="flex size-9 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white border border-white/15 shadow-xs hover:bg-black/60 active:scale-95 transition-all"
                aria-label="Share"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Share2 size={16} />}
              </button>
            </div>

            {/* Bottom Content inside Banner */}
            <div className="absolute inset-x-0 bottom-0 p-5 z-10">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-md truncate">
                    {restaurant.name}
                  </h1>
                  <div className="mt-1 flex items-center gap-2 text-white/80 text-xs font-medium">
                    <span className="flex items-center gap-1 text-amber-300 font-bold">
                      <Star size={13} className="fill-amber-400 text-amber-400" />
                      4.9
                    </span>
                    <span>•</span>
                    <span className="truncate">Digital Menu & Ordering</span>
                  </div>
                </div>

                <Link
                  href={`/${restaurant.slug}/order`}
                  className="flex items-center gap-1.5 shrink-0 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-emerald-950/40 hover:bg-emerald-500 active:scale-95 transition-all"
                >
                  <Utensils size={15} />
                  <span>Order Food</span>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="border-b border-border bg-card/80 backdrop-blur-md px-5 py-5 rounded-b-2xl shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-black tracking-tight text-foreground">
                  {restaurant.name}
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Welcome! Scan, order, & connect
                </p>
              </div>
              <Link
                href={`/${restaurant.slug}/order`}
                className="flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
              >
                <Utensils size={14} />
                <span>Order Food</span>
              </Link>
            </div>
          </div>
        )}

        {/* Segmented Tab Control */}
        <div className="px-4 pt-4">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/60 p-1 border border-border/60">
            {showMenu && (
              <button
                onClick={() => setActiveTab("menu")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all",
                  activeTab === "menu"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <UtensilsCrossed size={14} />
                <span>Menu</span>
              </button>
            )}
            <button
              onClick={() => setActiveTab("review")}
              className={cn(
                "flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all",
                activeTab === "review"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Star size={14} className={activeTab === "review" ? "fill-amber-400 text-amber-400" : ""} />
              <span>Reviews</span>
            </button>
            <button
              onClick={() => setActiveTab("socials")}
              className={cn(
                "flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all",
                activeTab === "socials"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Share2Icon size={14} />
              <span>Connect</span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1">
          {showMenu && activeTab === "menu" && <MenuTab restaurant={restaurant} />}
          {activeTab === "review" && <ReviewTab restaurant={restaurant} />}
          {activeTab === "socials" && <SocialsTab restaurant={restaurant} />}
        </div>

        {/* Floating Waiter Call Bell */}
        <WaiterBell slug={restaurant.slug} tableCount={restaurant.tableCount} accent={accent} />

        {/* Floating Bottom Nav */}
        <BottomNav active={activeTab} onChange={setActiveTab} showMenu={showMenu} />
      </div>
    </div>
  );
}

