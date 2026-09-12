"use client";

import { UtensilsCrossed, Star, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "menu" | "review" | "socials";

const tabs: { id: Tab; label: string; icon: typeof UtensilsCrossed }[] = [
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "review", label: "Review", icon: Star },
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
    <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background/95 backdrop-blur-lg safe-area-pb">
      <div className="mx-auto flex max-w-sm items-center justify-around py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-1 text-xs font-medium transition-colors",
                isActive
                  ? "text-[var(--accent)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
