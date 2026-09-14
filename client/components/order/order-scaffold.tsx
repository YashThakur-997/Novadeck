"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { Restaurant } from "@/lib/api";
import { ChineseHubLogo } from "./chinese-hub-brand";

const DEFAULT_ACCENT = "#d91e2b";

export default function OrderScaffold({
  restaurant,
  title,
  subtitle,
  backTo,
  showBack = true,
  theme = "dark",
  rightElement,
  children,
}: {
  restaurant: Restaurant;
  title?: string;
  subtitle?: string;
  backTo?: string;
  showBack?: boolean;
  theme?: "dark" | "light";
  rightElement?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;

  const handleBack = () => {
    if (backTo) router.push(backTo);
    else router.back();
  };

  const isLight = theme === "light";

  return (
    <div
      className={`min-h-dvh w-full flex justify-center selection:bg-red-500/30 ${
        isLight ? "bg-[#f5efe6] text-stone-900" : "bg-[#0b0b0e] text-stone-100"
      }`}
      style={{ "--accent": accent } as CSSProperties}
    >
      {/* Responsive Centered Mobile/Tablet/Desktop Container */}
      <div
        className={`w-full max-w-md min-h-dvh relative flex flex-col shadow-2xl transition-colors duration-200 ${
          isLight
            ? "bg-[#faf6ef] text-stone-900 border-x border-stone-200/80"
            : "bg-[#111115] text-stone-100 border-x border-white/5"
        }`}
      >
        {/* Top App Header */}
        <header
          className={`sticky top-0 z-30 px-4 py-3 backdrop-blur-md transition-colors ${
            isLight
              ? "bg-[#faf6ef]/95 border-b border-stone-200/80"
              : "bg-[#111115]/95 border-b border-white/10"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            {/* Left Back Arrow / Brand */}
            <div className="flex items-center gap-2.5 min-w-0">
              {showBack ? (
                <button
                  onClick={handleBack}
                  aria-label="Go back"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-90 ${
                    isLight
                      ? "bg-stone-200/70 text-stone-800 hover:bg-stone-300"
                      : "bg-white/10 text-stone-200 hover:bg-white/15"
                  }`}
                >
                  <ArrowLeft size={18} strokeWidth={2.5} />
                </button>
              ) : null}

              {title ? (
                <div className="min-w-0 flex-1">
                  <h1 className="text-base font-extrabold tracking-tight truncate">
                    {title}
                  </h1>
                  {subtitle && (
                    <p
                      className={`text-[11px] font-medium tracking-wide truncate ${
                        isLight ? "text-stone-600" : "text-stone-400"
                      }`}
                    >
                      {subtitle}
                    </p>
                  )}
                </div>
              ) : (
                <ChineseHubLogo variant={isLight ? "light" : "dark"} size="small" />
              )}
            </div>

            {/* Right Action Element */}
            {rightElement && <div className="shrink-0">{rightElement}</div>}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full">{children}</main>
      </div>
    </div>
  );
}