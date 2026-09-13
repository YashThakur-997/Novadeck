"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Utensils } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { Restaurant } from "@/lib/api";

const DEFAULT_ACCENT = "#16a34a";

export default function OrderScaffold({
  restaurant,
  title,
  subtitle,
  backTo,
  showBack = true,
  rightElement,
  children,
}: {
  restaurant: Restaurant;
  title?: string;
  subtitle?: string;
  backTo?: string;
  showBack?: boolean;
  rightElement?: ReactNode;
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
      className="min-h-dvh bg-[#fafafa] dark:bg-background text-foreground pb-24 font-sans selection:bg-emerald-500/20"
      style={{ "--accent": accent } as CSSProperties}
    >
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {showBack && (
              <button
                onClick={handleBack}
                aria-label="Go back"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted/70 text-foreground transition-all hover:bg-muted active:scale-95"
              >
                <ArrowLeft size={18} />
              </button>
            )}

            {!showBack && (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Utensils size={18} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              {title ? (
                <div>
                  <p className="truncate text-base font-bold leading-tight tracking-tight">
                    {title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground font-medium">
                    {subtitle || restaurant.name}
                  </p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-base tracking-tight text-foreground">
                      Menu<span className="text-emerald-600">Flow</span>
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide uppercase">
                    Scan • Order • Enjoy
                  </p>
                </div>
              )}
            </div>
          </div>

          {rightElement && <div>{rightElement}</div>}
        </div>
      </header>

      <div className="mx-auto max-w-md">{children}</div>
    </div>
  );
}