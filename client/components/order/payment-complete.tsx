"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, Star } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import OrderScaffold from "./order-scaffold";

export default function PaymentComplete({
  restaurant,
}: {
  restaurant: Restaurant;
}) {
  const router = useRouter();
  const { slug, sessionId } = useOrder();
  const { session, error } = useSession(slug, sessionId, true, 0);

  return (
    <OrderScaffold restaurant={restaurant} showBack={false}>
      <div className="px-5 pt-6">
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
          <div className="text-center">
            <span
              className={`mx-auto flex size-16 items-center justify-center rounded-full ${
                session.paymentReceived
                  ? "bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {session.paymentReceived ? (
                <CheckCircle2 size={32} />
              ) : (
                <Loader2 size={26} className="animate-spin" />
              )}
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              {session.paymentReceived ? "Payment received" : "Awaiting payment"}
            </h1>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
              {session.paymentReceived
                ? "Thank you for dining with us!"
                : "You can still view your bill here. Please pay at the reception counter."}
            </p>

            {session.paymentReceived && session.paymentMethod && (
              <p className="mt-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Paid via {session.paymentMethod}
              </p>
            )}

            <div className="mt-6 rounded-2xl border border-border bg-muted/20 p-4 text-left">
              <p className="text-sm font-semibold">
                Final bill · Table {session.tableNumber}
              </p>
              {session.orders.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No items ordered.
                </p>
              ) : (
                <div className="mt-3 space-y-4">
                  {session.orders.map((order, i) => {
                    const subtotal = computeCartTotal(
                      order.items.map((it) => ({
                        price: it.price,
                        quantity: it.quantity,
                      }))
                    );
                    return (
                      <div key={order.id}>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Round {i + 1}
                        </p>
                        <ul className="mt-1.5 space-y-1">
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
                                {formatPrice(Number(item.price) * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-1 flex justify-between text-xs font-semibold text-muted-foreground">
                          <span>Round total</span>
                          <span>{formatPrice(subtotal)}</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="font-semibold">Total</span>
                <span className="text-xl font-bold text-[var(--accent)]">
                  {formatPrice(session.billTotal)}
                </span>
              </div>
            </div>

            <a
              href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
              download
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <Download size={16} />
              Download invoice (PDF)
            </a>

            <button
              onClick={() => router.push(`/${slug}`)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Star size={16} />
              Leave a review
            </button>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}