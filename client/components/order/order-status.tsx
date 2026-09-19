"use client";

import { useRouter } from "next/navigation";
import {
  Check,
  ChefHat,
  ConciergeBell,
  FileText,
  Loader2,
  Plus,
  Receipt,
  Smile,
  Utensils,
  XCircle,
} from "lucide-react";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import { formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import OrderScaffold from "./order-scaffold";
import { GlowingBrushRing } from "./chinese-hub-brand";

const STATUS_STEPS: {
  key: string;
  label: string;
  icon: typeof Receipt;
}[] = [
  { key: "RECEIVED", label: "Order Received", icon: Receipt },
  { key: "PREPARING", label: "Preparing", icon: ChefHat },
  { key: "READY", label: "On the Way", icon: ConciergeBell },
  { key: "SERVED", label: "Enjoy!", icon: Smile },
];

export default function OrderStatus({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber } = useOrder();

  const { session, error } = useSession(slug, sessionId);

  // When payment is completed, go to exit / thank you screen (Screen 8)
  useEffect(() => {
    if (session && (session.status === "CLOSED" || session.paymentReceived)) {
      router.replace(`/${slug}/order/complete`);
    }
  }, [session, slug, router]);

  const rejectedOrders = (session?.orders ?? []).filter((o) => o.status === "REJECTED");
  const allOrders = (session?.orders ?? []).filter((o) => o.status !== "REJECTED");
  const latestOrder = allOrders.length ? allOrders[allOrders.length - 1] : null;

  // Flatten items for receipt breakdown
  const allOrderItems = allOrders.flatMap((o) => o.items);
  const totalAmount = allOrders.reduce(
    (sum, o) =>
      sum + o.items.reduce((s, i) => s + Number(i.price) * i.quantity, 0),
    0
  );

  // Map server status to one of the 4 steps
  const getCurrentStepIndex = () => {
    if (!latestOrder) return 0;
    switch (latestOrder.status) {
      case "RECEIVED":
      case "CONFIRMED":
        return 0;
      case "PREPARING":
        return 1;
      case "READY":
        return 2;
      case "SERVED":
        return 3;
      default:
        return 0;
    }
  };

  const actualStepIdx = getCurrentStepIndex();

  const currentStepIdx = actualStepIdx;

  return (
    <OrderScaffold
      restaurant={restaurant}
      title="My Orders"
      subtitle={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order/menu`}
      theme="dark"
      showBack={false}
    >
      <div className="px-4 pt-2 pb-24 flex flex-col justify-between min-h-[calc(100vh-60px)]">
        {error && (
          <div className="rounded-2xl bg-red-950/40 border border-red-500/30 p-4 text-xs font-semibold text-red-400 mb-4">
            {error}
          </div>
        )}

        {hydrated && !sessionId && (
          <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[var(--accent)]">
              <Utensils size={28} />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-stone-100">
              Nothing ordered yet
            </h2>
            <p className="mt-1 max-w-xs text-xs text-stone-400 leading-relaxed">
              Your live order status will appear here once you place an order.
              Browse the menu and add your first dish.
            </p>
            <button
              onClick={() => router.push(`/${slug}/order/menu`)}
              className="mt-6 flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-xs font-bold text-white shadow-md hover:bg-[var(--accent)] active:scale-95 transition-all"
            >
              <Utensils size={14} />
              Browse Menu
            </button>
          </div>
        )}

        {!session && !error && !(hydrated && !sessionId) && (
          <div className="flex flex-col items-center justify-center py-20 text-center flex-1">
            <Loader2 size={24} className="animate-spin text-[var(--accent)] mb-2" />
            <p className="text-xs text-stone-400">Loading order status…</p>
          </div>
        )}

        {session && (
          <div className="flex flex-col justify-between flex-1">
            <div>
              {/* Center Steaming Brush Ring & Heading matching Screen 6 */}
              <div className="flex flex-col items-center text-center mt-2">
                <GlowingBrushRing />

                <h1 className="mt-4 text-xl sm:text-2xl font-black tracking-tight text-stone-100">
                  Order Placed Successfully!
                </h1>
                <p className="mt-1 text-xs text-stone-300 max-w-xs leading-relaxed">
                  Your order has been received and sent to the kitchen.
                </p>
              </div>

              {rejectedOrders.length > 0 && (
                <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-950/35 p-4">
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 shrink-0 text-red-400" size={20} />
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold text-red-200">
                        Order Cancelled
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-red-300">
                        The restaurant cancelled the following order. It was not added to your bill.
                      </p>
                      <div className="mt-3 space-y-1.5">
                        {rejectedOrders.map((order) => (
                          <div key={order.id} className="flex items-start justify-between gap-3 text-xs">
                            <span className="font-semibold text-red-100">
                              {order.items.map((item) => `${item.quantity} x ${item.name}`).join(", ")}
                            </span>
                            <span className="shrink-0 text-red-300">
                              {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 4-Step Timeline Stepper matching Screen 6 */}
              <div className="mt-8 px-1">
                <div className="relative flex items-center justify-between">
                  {/* Background Track */}
                  <div className="absolute top-[20px] left-[20px] right-[20px] -translate-y-1/2 h-[3px] bg-white/10 z-0 rounded-full" />
                  {/* Active Track */}
                  <div
                    className="absolute top-[20px] left-[20px] -translate-y-1/2 h-[3px] bg-[var(--accent)] z-0 transition-all duration-500 rounded-full"
                    style={{
                      width: `calc(${(currentStepIdx / (STATUS_STEPS.length - 1))} * (100% - 40px))`,
                    }}
                  />

                  {STATUS_STEPS.map((st, idx) => {
                    const isCompleted = idx < currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    const Icon = st.icon;

                    return (
                      <div
                        key={st.key}
                        className="relative z-10 flex flex-col items-center"
                      >
                        <div
                          className={`flex size-10 items-center justify-center rounded-full transition-all duration-300 ${
                            isCurrent
                              ? "bg-[var(--accent)] text-white shadow-lg shadow-red-900/60 ring-4 ring-red-500/20 scale-110"
                              : isCompleted
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[#1f1f26] border border-white/15 text-stone-500"
                          }`}
                        >
                          {isCompleted ? (
                            <Check size={16} strokeWidth={3} />
                          ) : (
                            <Icon size={16} />
                          )}
                        </div>

                        <span
                          className={`mt-2 text-[10px] font-bold text-center whitespace-nowrap ${
                            isCurrent
                              ? "text-stone-100 font-extrabold"
                              : isCompleted
                              ? "text-stone-300"
                              : "text-stone-500"
                          }`}
                        >
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Details Card matching Screen 6 */}
              <div className="mt-8 rounded-2xl border border-white/10 bg-[#16161c] p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-stone-100">
                      Order Details
                    </h2>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      {tableNumber ? `Table ${tableNumber}` : "Table Dine-in"} •{" "}
                      {latestOrder
                        ? new Date(latestOrder.createdAt).toLocaleTimeString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          })
                        : "Just now"}
                    </p>
                  </div>

                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-stone-300">
                    #{allOrders.length} Round{allOrders.length > 1 ? "s" : ""}
                  </span>
                </div>

                {/* Items list */}
                <div className="mt-3 space-y-2">
                  {allOrderItems.map((it, idx) => (
                    <div
                      key={`${it.id}-${idx}`}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-stone-300 font-medium">
                        <span className="font-extrabold text-stone-100 mr-2">
                          {it.quantity} x
                        </span>
                        {it.name}
                      </span>
                      <span className="text-stone-100 font-bold">
                        {formatPrice(Number(it.price) * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-xs font-bold text-stone-400">Total</span>
                  <span className="text-base font-black text-stone-100">
                    {formatPrice(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Actions (Add More Items + View Bill) matching Screen 6 */}
            <div className="mt-8">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => router.push(`/${slug}/order/menu`)}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3.5 text-xs sm:text-sm font-bold text-stone-200 hover:bg-white/10 active:scale-[0.99] transition-all"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>Add More Items</span>
                </button>

                <button
                  onClick={() => router.push(`/${slug}/order/bill`)}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-3.5 text-xs sm:text-sm font-bold text-white shadow-xl shadow-red-950/60 hover:bg-[var(--accent)] active:scale-[0.99] transition-all"
                >
                  <FileText size={15} />
                  <span>View Bill</span>
                </button>
              </div>

              {/* Thank you note in Chinese Hub 04 style */}
              <div className="mt-6 text-center">
                <p
                  className="text-xs sm:text-sm font-normal text-stone-300 italic"
                  style={{
                    fontFamily: "'Caveat', cursive, 'Brush Script MT', sans-serif",
                  }}
                >
                  Thank you for dining with us!
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold tracking-wider uppercase text-[var(--accent)]">
                  CHINESE HUB 04 ❤️
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}