"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Home, Share2, ShoppingCart } from "lucide-react";
import { useOrder } from "@/lib/order-context";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "home", label: "Home", icon: Home, suffix: "menu" },
  { id: "orders", label: "Orders", icon: ClipboardList, suffix: "status" },
  { id: "cart", label: "Cart", icon: ShoppingCart, suffix: "cart" },
  { id: "socials", label: "Socials", icon: Share2, suffix: "socials" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function OrderBottomNav({
  accent = "#d91e2b",
}: {
  accent?: string;
} = {}) {
  const { slug, cartCount } = useOrder();
  const pathname = usePathname();

  const base = `/${slug}/order`;
  const rest = pathname.startsWith(base)
    ? pathname.slice(base.length).replace(/\/+$/, "")
    : pathname;

  // Hidden on drill-in / exit screens that own their bottom area.
  let active: TabId | null = null;
  if (rest === "" || rest.startsWith("/menu")) active = "home";
  else if (rest.startsWith("/status")) active = "orders";
  else if (rest.startsWith("/cart")) active = "cart";
  else if (rest.startsWith("/socials")) active = "socials";
  else return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav className="pointer-events-auto flex w-full max-w-md items-center justify-around rounded-2xl border border-white/10 bg-[#141419]/95 px-2 py-1.5 shadow-2xl shadow-black/40 backdrop-blur-xl">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          const href = `/${slug}/order/${tab.suffix}`;
          return (
            <Link
              key={tab.id}
              href={href}
              aria-label={`${tab.label} tab`}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold leading-tight transition-all active:scale-95",
                isActive ? "bg-white/10" : "text-stone-400 hover:bg-white/5 hover:text-stone-200"
              )}
              style={isActive ? { color: accent, backgroundColor: `${accent}26` } : undefined}
            >
              <span className="relative">
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.4 : 1.8}
                  className={cn(isActive && "drop-shadow-[0_0_6px_rgba(217,30,43,0.5)]")}
                />
                {tab.id === "cart" && cartCount > 0 && (
                  <span
                    className="absolute -right-2 -top-1.5 flex size-4 min-w-4 items-center justify-center rounded-full px-0.5 text-[9px] font-black text-white shadow"
                    style={{ backgroundColor: accent }}
                  >
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}