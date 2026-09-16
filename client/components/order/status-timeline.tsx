"use client";

import { Check } from "lucide-react";
import { ORDER_STATUS_FLOW, type OrderStatus } from "@/lib/order-api";

const STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: "Order Received",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  SERVED: "Served",
  REJECTED: "Rejected",
};

export default function StatusTimeline({
  status,
  createdAt,
  updatedAt,
}: {
  status: OrderStatus;
  createdAt?: string;
  updatedAt?: string;
}) {
  const activeIndex = ORDER_STATUS_FLOW.indexOf(status);

  const getTimestamp = (step: OrderStatus, index: number) => {
    if (!createdAt) return "";
    const base = new Date(createdAt);
    if (index === 0) {
      return base.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      });
    }
    if (index <= activeIndex) {
      const stepDate = new Date(base.getTime() + index * 3 * 60000);
      return stepDate.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      });
    }
    return "";
  };

  return (
    <div className="py-2">
      {ORDER_STATUS_FLOW.map((step, i) => {
        const isCompleted = i < activeIndex;
        const isCurrent = i === activeIndex;
        const isUpcoming = i > activeIndex;
        const timeStr = getTimestamp(step, i);

        return (
          <div key={step} className="relative flex items-start gap-4">
            {/* Connecting line */}
            {i < ORDER_STATUS_FLOW.length - 1 && (
              <div
                className={`absolute left-3.5 top-7 w-0.5 h-10 -ml-[1px] transition-colors duration-300 ${
                  isCompleted ? "bg-emerald-600" : "bg-border"
                }`}
              />
            )}

            {/* Step icon / indicator */}
            <div className="relative z-10 flex size-7 shrink-0 items-center justify-center">
              {isCompleted ? (
                <div className="flex size-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                  <Check size={14} strokeWidth={3} />
                </div>
              ) : isCurrent ? (
                <div className="relative flex size-6 items-center justify-center">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <div className="relative flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                    <span className="size-2 rounded-full bg-white" />
                  </div>
                </div>
              ) : (
                <div className="size-5 rounded-full border-2 border-border bg-background" />
              )}
            </div>

            {/* Step info */}
            <div className="flex-1 pb-7 flex items-center justify-between">
              <div>
                <p
                  className={`text-sm font-bold tracking-tight ${
                    isCurrent
                      ? "text-emerald-700 dark:text-emerald-400 font-extrabold"
                      : isCompleted
                        ? "text-foreground"
                        : "text-muted-foreground"
                  }`}
                >
                  {STATUS_LABELS[step]}
                </p>
                {isCurrent && (
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    In Progress
                  </p>
                )}
              </div>

              {timeStr && (
                <span className="text-xs font-semibold text-muted-foreground">
                  {timeStr}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}