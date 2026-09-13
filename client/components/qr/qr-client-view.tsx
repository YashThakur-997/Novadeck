"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Utensils } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import BottomNav from "./bottom-nav";
import MenuTab from "./menu-tab";
import ReviewTab from "./review-tab";
import SocialsTab from "./socials-tab";

const DEFAULT_ACCENT = "#16a34a";

interface QRClientViewProps {
  restaurant: Restaurant;
  showMenu?: boolean;
}

export default function QRClientView({
  restaurant,
  showMenu = true,
}: QRClientViewProps) {
  const [activeTab, setActiveTab] = useState<"menu" | "review" | "socials">(
    showMenu ? "menu" : "review"
  );

  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;

  return (
    <div
      className="min-h-dvh bg-background pb-24"
      style={{ "--accent": accent } as CSSProperties}
    >
      {restaurant.imageUrl ? (
        <div className="relative h-64 w-full overflow-hidden">
          <Image
            src={restaurant.imageUrl}
            alt={restaurant.name}
            fill
            unoptimized
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-sm items-end justify-between px-5 pb-5">
            <h1 className="min-w-0 truncate text-2xl font-black tracking-tight text-white drop-shadow-md">
              {restaurant.name}
            </h1>
            <Link
              href={`/${restaurant.slug}/order`}
              className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-black shadow-md hover:bg-slate-100 active:scale-95 transition-all"
            >
              <Utensils size={14} className="text-emerald-600" />
              <span>Order Food</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex max-w-sm items-center justify-between border-b border-border bg-background px-5 py-4">
          <h1 className="truncate text-lg font-bold tracking-tight">
            {restaurant.name}
          </h1>
          <Link
            href={`/${restaurant.slug}/order`}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <Utensils size={14} />
            <span>Order Food</span>
          </Link>
        </div>
      )}

      <div className="mx-auto max-w-sm bg-background">
        {showMenu && activeTab === "menu" && <MenuTab restaurant={restaurant} />}
        {activeTab === "review" && <ReviewTab restaurant={restaurant} />}
        {activeTab === "socials" && <SocialsTab restaurant={restaurant} />}
      </div>

      <BottomNav active={activeTab} onChange={setActiveTab} showMenu={showMenu} />
    </div>
  );
}
