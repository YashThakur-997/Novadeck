"use client";

import { useState } from "react";
import type { Restaurant } from "@/lib/api";
import BottomNav from "./bottom-nav";
import MenuTab from "./menu-tab";
import ReviewTab from "./review-tab";
import SocialsTab from "./socials-tab";

interface QRClientViewProps {
  restaurant: Restaurant;
}

export default function QRClientView({ restaurant }: QRClientViewProps) {
  const [activeTab, setActiveTab] = useState<"menu" | "review" | "socials">("menu");

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 px-5 py-4 backdrop-blur-lg">
        <h1 className="text-lg font-bold tracking-tight">{restaurant.name}</h1>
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
