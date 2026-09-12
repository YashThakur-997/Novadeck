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
  const btnClass = `flex items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] ${
    size === "md" ? "size-9" : "size-7"
  }`;

  return (
    <div className="flex items-center gap-1.5">
      <button
        aria-label="Decrease quantity"
        onClick={() => onChange(qty - 1)}
        className={btnClass}
        disabled={qty <= 0}
      >
        <Minus size={size === "md" ? 15 : 13} />
      </button>
      <span
        className={`min-w-6 text-center font-semibold tabular-nums ${
          size === "md" ? "text-base" : "text-sm"
        }`}
      >
        {qty}
      </span>
      <button
        aria-label="Increase quantity"
        onClick={() => onChange(qty + 1)}
        className={btnClass}
      >
        <Plus size={size === "md" ? 15 : 13} />
      </button>
    </div>
  );
}