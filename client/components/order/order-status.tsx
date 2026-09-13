"use client";

import { useRouter } from "next/navigation";
import {
  ChefHat,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  ReceiptText,
  Utensils,
} from "lucide-react";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import {
  formatPrice,
  ORDER_STATUS_FLOW,
  type OrderStatus,
} from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import OrderScaffold from "./order-scaffold";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; bgColor: string; desc: string }
> = {
  RECEIVED: {
    label: "Order Received",
    color: "text-slate-600",
    bgColor: "bg-slate-100",
    desc: "Your order has been received and sent to the kitchen counter.",
  },
  CONFIRMED: {
    label: "Order Confirmed",
    color: "text-blue-700",
    bgColor: "bg-blue-50",
    desc: "The kitchen has accepted your order ticket.",
  },
  PREPARING: {
    label: "Preparing Food",
    color: "text-amber-700",
    bgColor: "bg-amber-50",
    desc: "Your delicious food is being prepared by our chefs.",
  },
  READY: {
    label: "Food Ready",
    color: "text-purple-700",
    bgColor: "bg-purple-50",
    desc: "Your food is plated and ready to be served!",
  },
  SERVED: {
    label: "Served to Table",
    color: "text-emerald-700",
    bgColor: "bg-emerald-50",
    desc: "Your order has been served. Enjoy your meal! 🍽️",
  },
};

export default function OrderStatus({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber } = useOrder();

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  const { session, error } = useSession(slug, sessionId);

  // Automatically transition to payment complete / review screen when payment is received by staff
  useEffect(() => {
    if (session && (session.status === "CLOSED" || session.paymentReceived)) {
      router.replace(`/${slug}/order/complete`);
    }
  }, [session, slug, router]);

  if (hydrated && !sessionId) return null;

  const allOrders = session?.orders ?? [];
  const latestOrder = allOrders.length ? allOrders[allOrders.length - 1] : null;
  const totalItems = allOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const totalAmount = allOrders.reduce(
    (sum, o) =>
      sum + o.items.reduce((s, i) => s + Number(i.price) * i.quantity, 0),
    0
  );

  return (
    <OrderScaffold
      restaurant={restaurant}
      title="My Order"
      subtitle={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order/menu`}
    >
      <div className="px-4 pt-3 pb-24">
        {error && (
          <div className="rounded-2xl bg-destructive/10 p-4 text-xs font-medium text-destructive mb-4">
            {error}
          </div>
        )}

        {!session && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 size={24} className="animate-spin text-emerald-600 mb-2" />
            <p className="text-xs text-muted-foreground">Loading your orders…</p>
          </div>
        )}

        {session && allOrders.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-slate-100">
              <Utensils size={28} className="text-slate-400" />
            </div>
            <p className="text-sm font-semibold text-muted-foreground">No orders yet</p>
            <p className="text-xs text-muted-foreground">Browse the menu and add items to get started.</p>
            <button
              onClick={() => router.push(`/${slug}/order/menu`)}
              className="mt-2 flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus size={16} />
              Browse Menu
            </button>
          </div>
        )}

        {session && allOrders.length > 0 && (
          <div className="space-y-5">
            {/* Summary Row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Rounds", value: allOrders.length },
                { label: "Items", value: totalItems },
                { label: "Total", value: formatPrice(totalAmount) },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex flex-col items-center justify-center rounded-2xl border border-border bg-background p-3 shadow-sm"
                >
                  <span className="text-lg font-extrabold text-foreground">
                    {s.value}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mt-0.5">
                    {s.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Live Status of Latest Round */}
            {latestOrder && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <ChefHat size={14} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-900">
                      Latest Round Status
                    </p>
                    <p className="text-[10px] text-emerald-700">
                      Round #{allOrders.length} ·{" "}
                      {new Date(latestOrder.createdAt).toLocaleTimeString("en-IN", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                      STATUS_META[latestOrder.status].bgColor,
                      STATUS_META[latestOrder.status].color
                    )}
                  >
                    {STATUS_META[latestOrder.status].label}
                  </span>
                </div>

                {/* Mini status stepper */}
                <div className="flex items-center gap-1">
                  {ORDER_STATUS_FLOW.map((st, idx) => {
                    const currentIdx = ORDER_STATUS_FLOW.indexOf(latestOrder.status);
                    const isPast = idx < currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <div key={st} className="flex flex-1 flex-col items-center gap-1">
                        <div
                          className={cn(
                            "h-1.5 w-full rounded-full transition-all",
                            isPast || isCurrent
                              ? "bg-emerald-500"
                              : "bg-slate-200"
                          )}
                        />
                        {isCurrent && (
                          <span className="text-[9px] font-bold text-emerald-700 text-center leading-tight">
                            {STATUS_META[st].label.split(" ")[0]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="mt-2.5 text-xs text-emerald-800 leading-relaxed">
                  {STATUS_META[latestOrder.status].desc}
                </p>
              </div>
            )}

            {/* All Order Rounds */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                All Order Rounds ({allOrders.length})
              </p>
              <div className="space-y-3">
                {[...allOrders].reverse().map((order, revIdx) => {
                  const roundNum = allOrders.length - revIdx;
                  const roundTotal = order.items.reduce(
                    (s, i) => s + Number(i.price) * i.quantity,
                    0
                  );
                  const meta = STATUS_META[order.status];
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-border bg-background p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                            #{roundNum}
                          </span>
                          <p className="text-xs font-bold text-foreground">
                            Round {roundNum}
                          </p>
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock size={10} />
                            {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            meta.bgColor,
                            meta.color
                          )}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <ul className="space-y-1.5">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-foreground">
                              <span className="font-bold text-emerald-700 mr-1.5">
                                {item.quantity}×
                              </span>
                              {item.name}
                            </span>
                            <span className="text-muted-foreground font-semibold">
                              {formatPrice(Number(item.price) * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {order.note && (
                        <p className="mt-2 rounded-lg bg-amber-50 border border-amber-100 px-2.5 py-1.5 text-[10px] text-amber-800">
                          Note: {order.note}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2">
                        <span className="text-[10px] text-muted-foreground">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} items
                        </span>
                        <span className="text-xs font-extrabold text-foreground">
                          {formatPrice(roundTotal)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => router.push(`/${slug}/order/menu`)}
                className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.99]"
              >
                <Plus size={16} strokeWidth={2.5} />
                Add More
              </button>

              <button
                onClick={() => router.push(`/${slug}/order/bill`)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-background py-3.5 text-sm font-bold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.99]"
              >
                <ReceiptText size={16} />
                View Bill
              </button>
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}