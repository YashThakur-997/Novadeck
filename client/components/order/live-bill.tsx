"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, Plus } from "lucide-react";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import OrderScaffold from "./order-scaffold";

export default function LiveBill({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber } = useOrder();

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  const { session, error } = useSession(slug, sessionId);

  // Once payment is recorded the session closes → move to the final bill page.
  useEffect(() => {
    if (
      session &&
      (session.status === "CLOSED" || session.paymentReceived)
    ) {
      router.replace(`/${slug}/order/complete`);
    }
  }, [session, slug, router]);

  if (hydrated && !sessionId) return null;

  return (
    <OrderScaffold
      restaurant={restaurant}
      title={tableNumber ? `Table ${tableNumber}` : "Live bill"}
      backTo={`/${slug}/order/status`}
    >
      <div className="px-5 pt-5">
        {error && (
          <div className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {!session && !error && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 size={16} className="animate-spin" />
            Loading your bill…
          </div>
        )}

        {session && (
          <>
            <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/20 px-4 py-3">
              <div>
                <p className="text-sm font-semibold">Live bill</p>
                <p className="text-xs text-muted-foreground">
                  Updates automatically as you order
                </p>
              </div>
              <span className="text-lg font-bold text-[var(--accent)]">
                {formatPrice(session.billTotal)}
              </span>
            </div>

            {session.orders.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No orders yet.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {session.orders.map((order, i) => {
                  const subtotal = computeCartTotal(
                    order.items.map((it) => ({
                      price: it.price,
                      quantity: it.quantity,
                    }))
                  );
                  return (
                    <section key={order.id}>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Round {i + 1}
                        <span className="ml-2 normal-case">
                          · {order.status.replace("_", " ").toLowerCase()}
                        </span>
                      </h3>
                      <ul className="mt-2 space-y-1.5 rounded-xl border border-border bg-background p-3">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex justify-between gap-3 text-sm"
                          >
                            <span className="min-w-0 truncate">
                              <span className="font-medium">
                                {item.quantity}×
                              </span>{" "}
                              {item.name}
                            </span>
                            <span className="shrink-0 text-muted-foreground">
                              {formatPrice(
                                Number(item.price) * item.quantity
                              )}
                            </span>
                          </li>
                        ))}
                        <li className="flex justify-between border-t border-border pt-2 text-sm font-semibold">
                          <span>Round total</span>
                          <span>{formatPrice(subtotal)}</span>
                        </li>
                      </ul>
                    </section>
                  );
                })}

                <div className="flex items-center justify-between border-t border-border pt-4">
                  <span className="font-semibold">Grand total</span>
                  <span className="text-xl font-bold text-[var(--accent)]">
                    {formatPrice(session.billTotal)}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-dashed border-border p-4 text-center">
              {session.paymentReceived ? (
                <p className="flex items-center justify-center gap-2 text-sm font-semibold text-[var(--accent)]">
                  <CheckCircle2 size={16} />
                  Payment received at the counter
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Please pay at the reception counter.
                  <br />
                  Your bill updates live until then.
                </p>
              )}
            </div>

            <button
              onClick={() => router.push(`/${slug}/order/menu`)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold transition-colors hover:bg-muted"
            >
              <Plus size={16} />
              Add more items
            </button>

            <a
              href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
              download
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted"
            >
              <Download size={16} />
              Download partial invoice (PDF)
            </a>
          </>
        )}
      </div>
    </OrderScaffold>
  );
}