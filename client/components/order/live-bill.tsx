"use client";

import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  Plus,
  Receipt,
  Utensils,
} from "lucide-react";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import {
  computeBillBreakdown,
  computeCartTotal,
  formatPrice,
} from "@/lib/order-api";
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

  // Once payment is recorded the session closes → move to after payment page.
  useEffect(() => {
    if (session && (session.status === "CLOSED" || session.paymentReceived)) {
      router.replace(`/${slug}/order/complete`);
    }
  }, [session, slug, router]);

  if (hydrated && !sessionId) return null;

  const rawSubtotal = session?.orders
    ? session.orders.reduce((sum, o) => {
        return (
          sum +
          o.items.reduce((s, it) => s + Number(it.price) * it.quantity, 0)
        );
      }, 0)
    : 0;

  const { subtotal, tax, taxRate, total } = computeBillBreakdown(rawSubtotal);

  return (
    <OrderScaffold
      restaurant={restaurant}
      title={tableNumber ? `Table ${tableNumber}` : "Table Bill"}
      subtitle="Live Bill"
      backTo={`/${slug}/order/status`}
    >
      <div className="px-4 pt-3 pb-8">
        {error && (
          <div className="rounded-2xl bg-destructive/10 p-4 text-xs font-medium text-destructive">
            {error}
          </div>
        )}

        {!session && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 size={24} className="animate-spin text-emerald-600 mb-2" />
            <p className="text-xs text-muted-foreground">Loading your live bill…</p>
          </div>
        )}

        {session && (
          <div className="space-y-5">
            {/* Orders Breakdown Card matching Screen 7 */}
            <div className="rounded-2xl border border-border/80 bg-background p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt size={18} className="text-emerald-600" />
                  <span className="text-sm font-bold text-foreground">
                    Orders Breakdown
                  </span>
                </div>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  {session.orders.length} Rounds
                </span>
              </div>

              {session.orders.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  No orders placed yet.
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {session.orders.map((order, i) => {
                    const roundTotal = computeCartTotal(
                      order.items.map((it) => ({
                        price: it.price,
                        quantity: it.quantity,
                      }))
                    );
                    const orderNum = 1001 + i;
                    return (
                      <div key={order.id} className="py-3 first:pt-3 last:pb-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">
                            Order #{orderNum}
                          </span>
                          <span className="text-sm font-extrabold text-foreground">
                            {formatPrice(roundTotal)}
                          </span>
                        </div>

                        <ul className="mt-1.5 space-y-1">
                          {order.items.map((it) => (
                            <li
                              key={it.id}
                              className="flex items-center justify-between text-xs text-muted-foreground"
                            >
                              <span className="truncate">
                                {it.quantity}× {it.name}
                              </span>
                              <span>
                                {formatPrice(Number(it.price) * it.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Financial Calculation (Subtotal, 5% Tax, Total) matching Screen 7 */}
              <div className="mt-4 border-t border-border pt-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="text-foreground">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>Tax ({taxRate}%)</span>
                  <span className="text-foreground">{formatPrice(tax)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-dashed border-border pt-2.5 text-base font-extrabold text-foreground">
                  <span>Total</span>
                  <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Note banner matching Screen 7 */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/20 p-3.5">
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              <p className="text-xs font-medium text-emerald-950 dark:text-emerald-200">
                You can add more items anytime before payment.
              </p>
            </div>

            {/* Actions */}
            <div className="space-y-2.5">
              <button
                onClick={() => router.push(`/${slug}/order/menu`)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.99]"
              >
                <Plus size={16} strokeWidth={2.5} />
                Add More Items
              </button>

              <a
                href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
                download
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-background py-3.5 text-sm font-bold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.99]"
              >
                <Download size={16} />
                Download Bill (PDF)
              </a>
            </div>

            <p className="text-center text-[11px] text-muted-foreground">
              Please settle the bill at the reception desk upon completion.
            </p>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}