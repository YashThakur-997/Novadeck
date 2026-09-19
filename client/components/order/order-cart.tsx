"use client";

import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Utensils,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Restaurant } from "@/lib/api";
import {
  computeCartTotal,
  formatPrice,
  placeOrder,
  type TableSession,
} from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import OrderScaffold from "./order-scaffold";
import TablePickerSheet from "./table-picker-sheet";
import { OrientalWatermarkFooter } from "./chinese-hub-brand";

export default function OrderCart({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const {
    slug,
    sessionId,
    tableNumber,
    cart,
    setQty,
    clearCart,
    setSession,
    resetSession,
  } = useOrder();

  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const allItems = restaurant.categories.flatMap((c) => c.items);
  const rows = allItems
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((i) => ({ item: i, qty: cart[i.id] }));

  const subtotal = computeCartTotal(
    rows.map((r) => ({ price: r.item.price, quantity: r.qty }))
  );

  const placeOrderWithSession = async (sid: string) => {
    if (rows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await placeOrder(
        slug,
        sid,
        rows.map((r) => ({ menuItemId: r.item.id, quantity: r.qty })),
        note.trim() || undefined
      );
      setPlaced(true);
      clearCart();
      setPickerOpen(false);
      window.setTimeout(() => router.replace(`/${slug}/order/status`), 150);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not place your order";
      if (/(not found|already closed|expired)/i.test(message)) {
        // The stored session was closed elsewhere (e.g. by staff). Drop it and
        // let the guest pick a fresh table instead of hitting a dead end.
        resetSession();
        setBusy(false);
        setPickerOpen(true);
      } else {
        setError(message);
        setBusy(false);
      }
    }
  };

  const handlePlaceOrder = () => {
    if (rows.length === 0) return;
    setError(null);
    if (sessionId) {
      void placeOrderWithSession(sessionId);
    } else {
      setPickerOpen(true);
    }
  };

  const handleSessionReady = (session: TableSession) => {
    setSession(session.id, session.tableNumber);
    void placeOrderWithSession(session.id);
  };

  return (
    <>
      <OrderScaffold
      restaurant={restaurant}
      title="Your Cart"
      subtitle={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order/menu`}
      theme="dark"
      showBack={false}
      rightElement={
        rows.length > 0 ? (
          <button
            onClick={clearCart}
            className="text-xs font-bold text-[var(--accent)] hover:underline px-2 py-1"
          >
            Clear All
          </button>
        ) : null
      }
    >
      <div className="px-4 pt-3 pb-24 flex flex-col justify-between min-h-[calc(100vh-60px)]">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center flex-1">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-white/5 text-[var(--accent)]">
              <ShoppingBag size={28} />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-stone-100">
              Your cart is empty
            </h3>
            <p className="mt-1 max-w-xs text-xs text-stone-400">
              Explore our menu and add delicious Chinese dishes to start your meal.
            </p>
            <button
              onClick={() => router.push(`/${slug}/order/menu`)}
              className="mt-6 flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-xs font-bold text-white shadow-md hover:opacity-90 active:scale-95 transition-all"
            >
              <Utensils size={14} />
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between">
            <div>
              {/* Cart Items List matching Screen 5 */}
              <div className="space-y-3">
                {rows.map(({ item, qty }) => {
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#16161c] p-3.5 shadow-xs"
                    >
                      {/* Item Thumbnail & Name */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                          {item.imageUrl ? (
                            <Image
                              src={item.imageUrl}
                              alt={item.name}
                              fill
                              unoptimized
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center font-bold text-stone-500">
                              {item.name.charAt(0)}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="truncate text-sm font-extrabold text-stone-100">
                            {item.name}
                          </h4>
                          <p className="mt-0.5 text-xs font-black text-stone-300">
                            {formatPrice(item.price)}
                          </p>
                        </div>
                      </div>

                      {/* Stepper & Trash matching Screen 5 */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-1">
                          <button
                            onClick={() => setQty(item.id, qty - 1)}
                            className="flex size-7 items-center justify-center rounded-lg bg-[#23232b] text-stone-100 shadow-2xs hover:bg-white/10 active:scale-95"
                          >
                            <Minus size={13} strokeWidth={2.5} />
                          </button>
                          <span className="min-w-5 text-center text-xs font-black text-stone-100">
                            {qty}
                          </span>
                          <button
                            onClick={() => setQty(item.id, qty + 1)}
                            className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-2xs hover:opacity-90 active:scale-95"
                          >
                            <Plus size={13} strokeWidth={2.5} />
                          </button>
                        </div>

                        <button
                          onClick={() => setQty(item.id, 0)}
                          aria-label="Remove item"
                          className="flex size-8 items-center justify-center rounded-xl text-stone-500 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Special Instructions (Optional) matching Screen 5 */}
              <div className="mt-5 rounded-2xl border border-white/10 bg-[#16161c] p-4 shadow-xs">
                <label className="block text-xs font-extrabold text-stone-100">
                  Special Instructions{" "}
                  <span className="font-normal text-stone-400">
                    (Optional)
                  </span>
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. less spicy, no onions, extra napkins..."
                  maxLength={200}
                  rows={2}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-stone-100 placeholder:text-stone-500 focus:border-[var(--accent)] focus:bg-white/10 focus:outline-none"
                />
              </div>

              {error && (
                <div className="mt-4 rounded-xl bg-red-950/40 border border-red-500/30 p-3 text-xs font-semibold text-red-400 text-center">
                  {error}
                </div>
              )}
            </div>

            {/* Subtotal & Place Order matching Screen 5 */}
            <div className="mt-6">
              <div className="flex items-center justify-between px-1 mb-3">
                <span className="text-sm font-bold text-stone-300">
                  Subtotal
                </span>
                <span className="text-xl font-black text-stone-100">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={busy || placed}
                aria-live="polite"
                className={`group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-4 text-base font-bold text-white shadow-xl transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300 active:scale-[0.97] ${
                  placed
                    ? "bg-emerald-600 shadow-emerald-900/25"
                    : busy
                    ? "cursor-wait bg-[var(--accent)] shadow-black/30"
                    : "bg-[var(--accent)] shadow-lg hover:-translate-y-0.5 hover:opacity-90"
                } disabled:cursor-not-allowed`}
              >
                {!placed && !busy && (
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                )}
                {placed ? (
                  <CheckCircle2 size={19} className="animate-in zoom-in duration-300" />
                ) : busy ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Utensils size={18} />
                )}
                <span className="relative">
                  {placed
                    ? "Order Placed!"
                    : busy
                    ? "Sending Order..."
                    : sessionId
                    ? "Place Order"
                    : "Select Table & Order"}
                </span>
              </button>

              {/* Asian Pagoda Watermark Footer */}
              <OrientalWatermarkFooter className="mt-4" />
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>

      <TablePickerSheet
        open={pickerOpen}
        onClose={() => {
          if (!busy) setPickerOpen(false);
        }}
        restaurant={restaurant}
        accent={restaurant.themeConfig?.primaryColor ?? "#d91e2b"}
        onSessionReady={handleSessionReady}
      />
    </>
  );
}