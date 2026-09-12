"use client";

import { useRouter } from "next/navigation";
import { Loader2, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice, placeOrder } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import OrderScaffold from "./order-scaffold";
import QtyStepper from "./qty-stepper";
import { Textarea } from "@/components/ui/textarea";

export default function OrderCart({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber, cart, setQty, clearCart } =
    useOrder();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  if (hydrated && !sessionId) return null;

  const rows = restaurant.categories
    .flatMap((c) => c.items)
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((i) => ({ item: i, qty: cart[i.id] }));

  const total = computeCartTotal(
    rows.map((r) => ({ price: r.item.price, quantity: r.qty }))
  );

  const place = async () => {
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
      title={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order/menu`}
    >
      <div className="px-5 pt-5">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted">
              <ShoppingBag size={22} className="text-muted-foreground" />
            </span>
            <p className="mt-3 font-semibold">Your cart is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add items from the menu to place an order.
            </p>
            <button
              onClick={() => router.push(`/${slug}/order/menu`)}
              className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Browse menu
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Your order
            </h2>

            <ul className="mt-3 space-y-3">
              {rows.map(({ item, qty }) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/20 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold leading-tight">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {formatPrice(item.price)} × {qty} ={" "}
                      <span className="font-semibold text-foreground">
                        {formatPrice(Number(item.price) * qty)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <QtyStepper qty={qty} onChange={(n) => setQty(item.id, n)} />
                    <button
                      onClick={() => setQty(item.id, 0)}
                      className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 size={12} />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5">
              <label className="text-sm font-semibold">
                Note for the kitchen{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. no onions, extra spicy…"
                className="mt-2 min-h-20"
                maxLength={300}
              />
            </div>

            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm font-semibold">Total</span>
              <span className="text-xl font-bold text-[var(--accent)]">
                {formatPrice(total)}
              </span>
            </div>

            <button
              onClick={place}
              disabled={busy}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              Place order
            </button>
          </>
        )}
      </div>
    </OrderScaffold>
  );
}