"use client";

import { useState, type CSSProperties } from "react";
import { UtensilsCrossed } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import BottomNav from "./bottom-nav";
import MenuTab from "./menu-tab";
import ReviewTab from "./review-tab";
import SocialsTab from "./socials-tab";

const DEFAULT_ACCENT = "#16a34a";

interface QRClientViewProps {
  restaurant: Restaurant;
}

export default function QRClientView({ restaurant }: QRClientViewProps) {
  const [activeTab, setActiveTab] = useState<"menu" | "review" | "socials">("menu");

  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;

  return (
    <div
      className="mx-auto flex min-h-dvh max-w-sm flex-col bg-background"
      style={{ "--accent": accent } as CSSProperties}
    >
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 px-5 py-4 backdrop-blur-lg">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
            <UtensilsCrossed size={16} strokeWidth={2.2} />
          </span>
          <h1 className="text-lg font-bold tracking-tight">{restaurant.name}</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-20">
        {activeTab === "menu" && <MenuTab restaurant={restaurant} />}
        {activeTab === "review" && <ReviewTab restaurant={restaurant} />}
        {activeTab === "socials" && <SocialsTab restaurant={restaurant} />}
      </main>

      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
  );
}
