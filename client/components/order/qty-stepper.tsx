"use client";

import { Minus, Plus } from "lucide-react";

export default function QtyStepper({
  qty,
  onChange,
  size = "sm",
}: {
  qty: number;
  onChange: (qty: number) => void;
  size?: "sm" | "md";
}) {
  const isSmall = size === "sm";

  return (
    <div className="flex items-center gap-1.5 rounded-full bg-white/10 p-1 border border-white/10">
      <button
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(0, qty - 1))}
        className={`flex items-center justify-center rounded-full bg-white/10 text-stone-200 hover:bg-white/20 active:scale-95 transition-all ${
          isSmall ? "size-6" : "size-7"
        }`}
      >
        <Minus size={isSmall ? 12 : 14} strokeWidth={2.5} />
      </button>

      <span
        className={`min-w-4 text-center font-black tabular-nums text-stone-100 ${
          isSmall ? "text-xs" : "text-sm"
        }`}
      >
        {qty}
      </span>

      <button
        aria-label="Increase quantity"
        onClick={() => onChange(qty + 1)}
        className={`flex items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-xs hover:bg-[var(--accent)] active:scale-95 transition-all ${
          isSmall ? "size-6" : "size-7"
        }`}
      >
        <Plus size={isSmall ? 12 : 14} strokeWidth={2.5} />
      </button>
    </div>
  );
}