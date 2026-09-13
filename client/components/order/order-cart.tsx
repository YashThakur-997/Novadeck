"use client";

import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Utensils,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice, placeOrder } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import OrderScaffold from "./order-scaffold";

export default function OrderCart({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const {
    slug,
    hydrated,
    sessionId,
    tableNumber,
    cart,
    setQty,
    clearCart,
  } = useOrder();

  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  if (hydrated && !sessionId) return null;

  const allItems = restaurant.categories.flatMap((c) => c.items);
  const rows = allItems
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((i) => ({ item: i, qty: cart[i.id] }));

  const subtotal = computeCartTotal(
    rows.map((r) => ({ price: r.item.price, quantity: r.qty }))
  );

  const handlePlaceOrder = async () => {
    if (!sessionId || rows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await placeOrder(
        slug,
        sessionId,
        rows.map((r) => ({ menuItemId: r.item.id, quantity: r.qty })),
        note.trim() || undefined
      );
      clearCart();
      router.replace(`/${slug}/order/status`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not place your order"
      );
      setBusy(false);
    }
  };

  return (
    <OrderScaffold
      restaurant={restaurant}
      title="Your Cart"
      subtitle={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order/menu`}
      rightElement={
        rows.length > 0 ? (
          <button
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline px-2 py-1"
          >
            Clear
          </button>
        ) : null
      }
    >
      <div className="px-4 pt-3 pb-8">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <ShoppingBag size={28} />
            </div>
            <h3 className="mt-4 text-base font-bold text-foreground">
              Your cart is empty
            </h3>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Explore our menu and add delicious dishes to start your dining session.
            </p>
            <button
              onClick={() => router.push(`/${slug}/order/menu`)}
              className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-95"
            >
              <Utensils size={14} />
              Browse Menu
            </button>
          </div>
        ) : (
          <div>
            {/* Cart Items List matching Screen 4 */}
            <div className="space-y-3">
              {rows.map(({ item, qty }) => {
                const lineTotal = Number(item.price) * qty;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-background p-3.5 shadow-sm"
                  >
                    {/* Item Thumbnail & Name */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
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
                          <div className="flex size-full items-center justify-center font-bold text-muted-foreground/40">
                            {item.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-sm font-bold text-foreground">
                          {item.name}
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground font-medium">
                          {formatPrice(item.price)} × {qty}
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold text-foreground">
                          {formatPrice(lineTotal)}
                        </p>
                      </div>
                    </div>

                    {/* Stepper & Trash matching Screen 4 */}
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 p-1">
                        <button
                          onClick={() => setQty(item.id, qty - 1)}
                          className="flex size-7 items-center justify-center rounded-lg bg-background text-foreground shadow-xs hover:bg-muted active:scale-95"
                        >
                          <Minus size={13} strokeWidth={2.5} />
                        </button>
                        <span className="min-w-5 text-center text-xs font-bold text-foreground">
                          {qty}
                        </span>
                        <button
                          onClick={() => setQty(item.id, qty + 1)}
                          className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 active:scale-95"
                        >
                          <Plus size={13} strokeWidth={2.5} />
                        </button>
                      </div>

                      <button
                        onClick={() => setQty(item.id, 0)}
                        aria-label="Remove item"
                        className="flex size-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Note for kitchen */}
            <div className="mt-5 rounded-2xl border border-border bg-background p-4 shadow-sm">
              <label className="block text-xs font-bold text-foreground">
                Kitchen / Cooking instructions{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. less spicy, no onions, extra napkins…"
                maxLength={200}
                rows={2}
                className="mt-2 w-full rounded-xl border border-border bg-muted/20 p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {error && (
              <div className="mt-4 rounded-xl bg-destructive/10 px-3 py-2.5 text-xs font-medium text-destructive text-center">
                {error}
              </div>
            )}

            {/* Subtotal & Place Order Bottom Area matching Screen 4 */}
            <div className="mt-6 rounded-2xl border border-border bg-background p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-muted-foreground">
                  Subtotal
                </span>
                <span className="text-xl font-extrabold text-foreground">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={busy}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-base font-bold text-white shadow-lg transition-all hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Utensils size={18} />
                )}
                Place Order
              </button>
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}