"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { Restaurant } from "@/lib/api";

const DEFAULT_ACCENT = "#16a34a";

export default function OrderScaffold({
  restaurant,
  title,
  backTo,
  showBack = true,
  children,
}: {
  restaurant: Restaurant;
  title?: string;
  backTo?: string;
  showBack?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;

  const handleBack = () => {
    if (backTo) router.push(backTo);
    else router.back();
  };

  return (
    <div
      className="min-h-dvh bg-background pb-24"
      style={{ "--accent": accent } as CSSProperties}
    >
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-sm items-center gap-2 px-4 py-3">
          {showBack && (
            <button
              onClick={handleBack}
              aria-label="Go back"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight">
              {restaurant.name}
            </p>
            {title && (
              <p className="truncate text-xs text-muted-foreground">{title}</p>
            )}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-sm">{children}</div>
    </div>
  );
}