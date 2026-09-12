"use client";

import { useRouter } from "next/navigation";
import { Plus, ReceiptText } from "lucide-react";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import { formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import StatusTimeline from "./status-timeline";
import OrderScaffold from "./order-scaffold";

export default function OrderStatus({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber } = useOrder();

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  const { session, error } = useSession(slug, sessionId);

  if (hydrated && !sessionId) return null;

  const current = session?.orders.length
    ? session.orders[session.orders.length - 1]
    : null;
  const orderCount = session?.orders.length ?? 0;

  return (
    <OrderScaffold
      restaurant={restaurant}
      title={tableNumber ? `Table ${tableNumber}` : "Order status"}
      backTo={`/${slug}/order/menu`}
    >
      <div className="px-5 pt-5">
        {error && (
          <div className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {current && (
          <>
            <div className="rounded-2xl border border-border bg-muted/20 p-4">
              <p className="text-sm text-muted-foreground">
                Order{" "}
                <span className="font-semibold text-foreground">
                  #{orderCount}
                </span>{" "}
                · Received at{" "}
                <span className="font-medium text-foreground">
                  {new Date(current.createdAt).toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </p>
              <div className="mt-4">
                <StatusTimeline status={current.status} horizontal />
              </div>
            </div>

            <ul className="mt-5 space-y-2">
              {current.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-semibold">{item.quantity}×</span>{" "}
                    {item.name}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {formatPrice(item.price)}
                  </span>
                </li>
              ))}
              {current.note && (
                <li className="rounded-lg bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                  Note: {current.note}
                </li>
              )}
            </ul>
          </>
        )}

        {!current && !error && session && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No orders placed yet.
          </p>
        )}

        <div className="mt-7 grid gap-2.5">
          <button
            onClick={() => router.push(`/${slug}/order/menu`)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus size={16} />
            Add more items
          </button>
          <button
            onClick={() => router.push(`/${slug}/order/bill`)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold transition-colors hover:bg-muted"
          >
            <ReceiptText size={16} />
            View live bill
          </button>
        </div>
      </div>
    </OrderScaffold>
  );
}