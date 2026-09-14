"use client";

import React from "react";

/**
 * Chinese Hub 04 Pagoda Temple Logo SVG & typography
 */
export function ChineseHubLogo({
  variant = "dark",
  size = "normal",
  className = "",
}: {
  variant?: "dark" | "light";
  size?: "small" | "normal" | "large";
  className?: string;
}) {
  const isLightBg = variant === "light";

  return (
    <div className={`flex flex-col items-center text-center select-none ${className}`}>
      {/* Pagoda Emblem */}
      <svg
        viewBox="0 0 100 48"
        className={size === "small" ? "w-10 h-5" : size === "large" ? "w-20 h-10" : "w-14 h-7"}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Top Tier Roof */}
        <path
          d="M50 4 C40 4 30 10 24 16 L76 16 C70 10 60 4 50 4 Z"
          fill="#d91e2b"
        />
        <circle cx="50" cy="3" r="2.5" fill="#d91e2b" />
        {/* Mid Tier Roof */}
        <path
          d="M50 14 C36 14 20 22 12 30 L88 30 C80 22 64 14 50 14 Z"
          fill="#d91e2b"
        />
        {/* Pillars & Base */}
        <rect x="28" y="30" width="4" height="12" fill="#d91e2b" />
        <rect x="42" y="30" width="4" height="12" fill="#d91e2b" />
        <rect x="54" y="30" width="4" height="12" fill="#d91e2b" />
        <rect x="68" y="30" width="4" height="12" fill="#d91e2b" />
        <rect x="18" y="42" width="64" height="3.5" rx="1.5" fill="#d91e2b" />
        {/* Arched entrance doorway */}
        <path d="M46 42 V34 Q50 32 54 34 V42 Z" fill="#d91e2b" />
      </svg>

      {/* Brand Title */}
      <div className="mt-1 flex flex-col items-center">
        <h2
          className={`font-black tracking-wider uppercase ${
            size === "small"
              ? "text-xs"
              : size === "large"
              ? "text-xl sm:text-2xl"
              : "text-base sm:text-lg"
          } ${isLightBg ? "text-[#d91e2b]" : "text-[#ea2e3d]"}`}
          style={{ letterSpacing: "0.12em" }}
        >
          CHINESE HUB 04
        </h2>

        <div className="flex items-center gap-2 mt-0.5">
          <span className={`h-px w-4 ${isLightBg ? "bg-stone-300" : "bg-white/20"}`} />
          <p
            className={`text-[10px] font-medium tracking-wide ${
              isLightBg ? "text-stone-600" : "text-stone-300"
            }`}
          >
            Your Flavour Haven
          </p>
          <span className={`h-px w-4 ${isLightBg ? "bg-stone-300" : "bg-white/20"}`} />
        </div>

        <div
          className={`mt-1 inline-block rounded-xs px-2 py-[2px] text-[8px] font-bold tracking-widest uppercase ${
            isLightBg ? "bg-stone-900 text-white" : "bg-white/10 text-stone-200 border border-white/15"
          }`}
        >
          ESTD 2018
        </div>
      </div>
    </div>
  );
}

/**
 * Vertical Calligraphy & Red Fortune Stamp (美味常在 [福])
 */
export function ChineseCalligraphyStamp({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <div
        className="flex flex-col items-center text-amber-100/90 font-serif leading-none tracking-widest text-lg sm:text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
        style={{
          fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', 'STKaiti', serif",
          writingMode: "vertical-rl",
          textOrientation: "upright",
          letterSpacing: "0.45em",
        }}
      >
        <span>美味常在</span>
      </div>
      <div className="mt-2 flex size-6 items-center justify-center rounded-[4px] bg-[#d91e2b] text-white text-[11px] font-bold shadow-md border border-red-400/40">
        福
      </div>
    </div>
  );
}

/**
 * Green Veg / Red Non-Veg Badge
 */
export function VegBadge({ isVeg = true }: { isVeg?: boolean }) {
  return (
    <div
      className={`inline-flex items-center justify-center size-3.5 rounded-[3px] border p-[1.5px] ${
        isVeg ? "border-emerald-600 bg-white dark:bg-zinc-900" : "border-rose-600 bg-white dark:bg-zinc-900"
      }`}
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
    >
      <div
        className={`size-1.5 rounded-full ${isVeg ? "bg-emerald-600" : "bg-rose-600"}`}
      />
    </div>
  );
}

/**
 * Glowing Brush Ring with Steaming Bowl for Screen 6
 */
export function GlowingBrushRing({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Brush ring artwork SVG */}
      <svg
        viewBox="0 0 160 160"
        className="size-32 sm:size-36 animate-[spin_30s_linear_infinite]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="80"
          cy="80"
          r="68"
          stroke="#d91e2b"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="320 80"
          className="opacity-90"
        />
        <circle
          cx="80"
          cy="80"
          r="74"
          stroke="#ef4444"
          strokeWidth="2"
          strokeDasharray="40 180"
          className="opacity-60"
        />
      </svg>

      {/* Center Steaming Bowl Icon */}
      <div className="absolute flex flex-col items-center justify-center">
        {/* Steam waves */}
        <div className="flex gap-1 mb-1">
          <span className="w-0.5 h-3 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-0.5 h-4 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-0.5 h-3 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
        {/* Bowl SVG */}
        <svg viewBox="0 0 40 24" className="w-10 h-6" fill="none">
          <path
            d="M2 4 C4 18 14 22 20 22 C26 22 36 18 38 4 Z"
            fill="#d91e2b"
          />
          <ellipse cx="20" cy="4" rx="18" ry="3" fill="#f87171" />
          <rect x="14" y="21" width="12" height="2" rx="1" fill="#b91c1c" />
        </svg>
      </div>
    </div>
  );
}

/**
 * Asian Decorative Watermark Footer with Pagoda & Bamboo
 */
export function OrientalWatermarkFooter({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden pt-6 pb-2 text-center select-none ${className}`}>
      <div className="flex items-center justify-between px-6 opacity-30">
        {/* Bamboo leaves sketch */}
        <svg viewBox="0 0 60 50" className="w-12 h-10 fill-[#d91e2b]">
          <path d="M0 45 C15 35 25 20 30 0 C28 15 20 28 10 38 Z" />
          <path d="M12 48 C24 38 32 25 38 12 C35 24 28 35 18 44 Z" />
          <path d="M25 50 C38 42 45 30 52 18 C48 30 40 40 30 48 Z" />
        </svg>

        {/* Script text */}
        <span
          className="text-xs sm:text-sm font-semibold text-stone-700 italic"
          style={{ fontFamily: "'Caveat', cursive, 'Brush Script MT', sans-serif" }}
        >
          Great Food Great Moments
        </span>

        {/* Pagoda sketch */}
        <svg viewBox="0 0 60 50" className="w-12 h-10 fill-stone-600">
          <path d="M30 4 L18 14 L42 14 Z" />
          <path d="M30 14 L12 24 L48 24 Z" />
          <path d="M30 24 L6 36 L54 36 Z" />
          <rect x="16" y="36" width="28" height="12" />
        </svg>
      </div>
    </div>
  );
}

/**
 * 3 Bottom Feature Badges (Fresh Ingredients, Authentic Flavours, Happier People)
 */
export function AsianFeatureBadges({
  items = [
    { icon: "🌿", label: "FRESH", sub: "INGREDIENTS" },
    { icon: "🥢", label: "AUTHENTIC", sub: "FLAVOURS" },
    { icon: "👥", label: "HAPPIER", sub: "PEOPLE" },
  ],
  variant = "dark",
}: {
  items?: { icon: string; label: string; sub: string }[];
  variant?: "dark" | "light";
}) {
  const isLight = variant === "light";
  return (
    <div className="grid grid-cols-3 gap-2 w-full max-w-xs mx-auto py-2">
      {items.map((it, idx) => (
        <div key={idx} className="flex flex-col items-center text-center">
          <div
            className={`flex size-9 items-center justify-center rounded-xl text-base mb-1 ${
              isLight ? "bg-stone-200/80 text-stone-800" : "bg-white/10 text-white border border-white/10"
            }`}
          >
            {it.icon}
          </div>
          <span
            className={`text-[9px] font-extrabold tracking-wider uppercase leading-tight ${
              isLight ? "text-stone-700" : "text-stone-300"
            }`}
          >
            {it.label}
          </span>
          <span
            className={`text-[8px] font-semibold tracking-wider uppercase leading-tight ${
              isLight ? "text-stone-500" : "text-stone-400"
            }`}
          >
            {it.sub}
          </span>
        </div>
      ))}
    </div>
  );
}
