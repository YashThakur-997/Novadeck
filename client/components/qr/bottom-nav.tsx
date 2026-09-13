"use client";

import { UtensilsCrossed, Star, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "menu" | "review" | "socials";

const tabs: { id: Tab; label: string; icon: typeof UtensilsCrossed }[] = [
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "review", label: "Reviews", icon: Star },
  { id: "socials", label: "Socials", icon: Share2 },
];

interface BottomNavProps {
  active: Tab;
  onChange: (tab: Tab) => void;
  showMenu?: boolean;
}

export default function BottomNav({
  active,
  onChange,
  showMenu = true,
}: BottomNavProps) {
  const visibleTabs = tabs.filter((tab) => showMenu || tab.id !== "menu");

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 pointer-events-none flex justify-center pb-3 px-4">
      <nav className="pointer-events-auto w-full max-w-md rounded-2xl border border-border/80 bg-background/90 backdrop-blur-xl shadow-xl px-2 py-1.5 safe-area-pb">
        <div className="flex items-center justify-around">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = active === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChange(tab.id)}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold transition-all active:scale-95",
                  isActive
                    ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                )}
              >
                <Icon size={20} className={isActive && tab.id === "review" ? "fill-amber-400 text-amber-400" : undefined} strokeWidth={isActive ? 2.3 : 1.8} />
                <span className="text-[11px] leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

