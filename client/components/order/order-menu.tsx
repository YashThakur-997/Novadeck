"use client";

import { useRouter } from "next/navigation";
import { ChevronRight, ShoppingBag } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { cn } from "@/lib/utils";
import OrderScaffold from "./order-scaffold";
import QtyStepper from "./qty-stepper";

export default function OrderMenu({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber, cart, addToCart, setQty } =
    useOrder();

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  if (hydrated && !sessionId) return null;

  const items = restaurant.categories.flatMap((c) => c.items);
  const cartRows = items
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((i) => ({ item: i, qty: cart[i.id] }));
  const total = computeCartTotal(
    cartRows.map((r) => ({ price: r.item.price, quantity: r.qty }))
  );
  const count = cartRows.reduce((s, r) => s + r.qty, 0);

  return (
    <OrderScaffold
      restaurant={restaurant}
      title={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order`}
    >
      {restaurant.categories.map((category) => (
        <section key={category.id} className="px-5 pt-4">
          <h2 className="mb-3 flex items-center gap-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {category.name}
            <span className="h-px flex-1 bg-border" />
          </h2>

          <ul className="space-y-4">
            {category.items.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <li key={item.id} className="flex items-start gap-3">
                  <button
                    onClick={() => router.push(`/${slug}/order/item/${item.id}`)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={56}
                        height={56}
                        unoptimized
                        className="size-14 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="size-14 shrink-0 rounded-xl bg-muted" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center justify-between gap-2 font-semibold leading-tight">
                        <span className="truncate">{item.name}</span>
                        <ChevronRight size={14} className="shrink-0 text-muted-foreground" />
                      </p>
                      {item.description && (
                        <p className="mt-0.5 line-clamp-2 pr-1 text-sm text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-1 font-bold text-[var(--accent)]">
                        {formatPrice(item.price)}
                      </p>
                    </div>
                  </button>
                  <div className="pt-1.5">
                    {qty > 0 ? (
                      <QtyStepper qty={qty} onChange={(n) => setQty(item.id, n)} />
                    ) : (
                      <button
                        onClick={() => addToCart(item.id)}
                        className={cn(
                          "flex items-center gap-1 rounded-full border border-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white"
                        )}
                      >
                        <span className="text-base leading-none">+</span> Add
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {restaurant.categories.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No menu items yet.
        </p>
      )}

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-sm px-4">
            <button
              onClick={() => router.push(`/${slug}/order/cart`)}
              className="flex w-full items-center justify-between rounded-2xl bg-foreground px-5 py-3.5 text-background shadow-xl transition-transform active:scale-[0.99]"
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingBag size={16} />
                {count} item{count > 1 ? "s" : ""}
              </span>
              <span className="flex items-center gap-1 font-bold">
                {formatPrice(total)}
                <ChevronRight size={16} />
              </span>
            </button>
          </div>
        </div>
      )}
    </OrderScaffold>
  );
}