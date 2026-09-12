"use client";

import { Check } from "lucide-react";
import { ORDER_STATUS_FLOW, type OrderStatus } from "@/lib/order-api";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<OrderStatus, string> = {
  RECEIVED: "Received",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  SERVED: "Served",
};

export default function StatusTimeline({
  status,
  horizontal = false,
}: {
  status: OrderStatus;
  horizontal?: boolean;
}) {
  const activeIndex = ORDER_STATUS_FLOW.indexOf(status);

  if (horizontal) {
    return (
      <div className="flex items-center">
        {ORDER_STATUS_FLOW.map((step, i) => {
          const done = i < activeIndex;
          const current = i === activeIndex;
          return (
            <div key={step} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                    done || current
                      ? "bg-[var(--accent)] text-white"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {done ? <Check size={12} /> : current ? "" : i + 1}
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap text-[10px] font-medium",
                    done || current
                      ? "text-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  {STATUS_LABEL[step]}
                </span>
              </div>
              {i < ORDER_STATUS_FLOW.length - 1 && (
                <div
                  className={cn(
                    "mx-1 mb-4 h-px flex-1",
                    done ? "bg-[var(--accent)]" : "bg-border"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {ORDER_STATUS_FLOW.map((step, i) => {
        const done = i < activeIndex;
        const current = i === activeIndex;
        return (
          <div key={step} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  done || current
                    ? "bg-[var(--accent)] text-white"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {done ? <Check size={14} /> : i + 1}
              </span>
              {i < ORDER_STATUS_FLOW.length - 1 && (
                <div
                  className={cn(
                    "w-px flex-1 min-h-6",
                    done ? "bg-[var(--accent)]" : "bg-border"
                  )}
                />
              )}
            </div>
            <div className="pb-5 pt-1">
              <p
                className={cn(
                  "text-sm font-semibold",
                  current && "text-[var(--accent)]"
                )}
              >
                {STATUS_LABEL[step]}
              </p>
              <p className="text-xs text-muted-foreground">
                {current && (
                  <span className="inline-flex items-center gap-1">
                    <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                    Current status
                  </span>
                )}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}