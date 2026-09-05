"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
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
      className="min-h-dvh bg-background pb-20"
      style={{ "--accent": accent } as CSSProperties}
    >
      {restaurant.imageUrl ? (
        <div className="relative h-72 w-full overflow-hidden">
          <Image
            src={restaurant.imageUrl}
            alt={restaurant.name}
            fill
            unoptimized
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-sm items-center gap-3 px-5 pb-5">
            {/* <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-lg">
              <UtensilsCrossed size={18} strokeWidth={2.2} />
            </span> */}
            <h1 className="min-w-0 truncate text-2xl font-bold tracking-tight text-white drop-shadow-sm">
              {restaurant.name}
            </h1>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex max-w-sm items-center gap-2.5 border-b border-border bg-background px-5 py-4">
          {/* <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
            <UtensilsCrossed size={16} strokeWidth={2.2} />
          </span> */}
          <h1 className="truncate text-lg font-bold tracking-tight">
            {restaurant.name}
          </h1>
        </div>
      )}

      <div className="mx-auto max-w-sm bg-background">
        {activeTab === "menu" && <MenuTab restaurant={restaurant} />}
        {activeTab === "review" && <ReviewTab restaurant={restaurant} />}
        {activeTab === "socials" && <SocialsTab restaurant={restaurant} />}
      </div>

      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
  );
}
