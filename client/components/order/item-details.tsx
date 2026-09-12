"use client";

import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { MenuItem, Restaurant } from "@/lib/api";
import { formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import OrderScaffold from "./order-scaffold";
import QtyStepper from "./qty-stepper";

export default function ItemDetails({
  restaurant,
  item,
}: {
  restaurant: Restaurant;
  item: MenuItem;
}) {
  const router = useRouter();
  const { slug, hydrated, sessionId, cart, setQty } = useOrder();
  const [qty, setLocalQty] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  if (hydrated && !sessionId) return null;

  const effectiveQty = qty ?? (hydrated ? (cart[item.id] ?? 1) : 1);

  const addToCart = () => {
    setBusy(true);
    setQty(item.id, effectiveQty);
    router.push(`/${slug}/order/menu`);
  };

  return (
    <OrderScaffold
      restaurant={restaurant}
      title={`Table · Menu`}
      backTo={`/${slug}/order/menu`}
    >
      <div className="px-5 pt-5">
        {item.imageUrl ? (
          <div className="relative h-56 w-full overflow-hidden rounded-2xl">
            <Image
              src={item.imageUrl}
              alt={item.name}
              fill
              unoptimized
              sizes="(max-width: 448px) 100vw"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="flex h-56 w-full items-center justify-center rounded-2xl bg-muted text-4xl font-bold text-muted-foreground/30">
            {item.name.charAt(0)}
          </div>
        )}

        <h1 className="mt-5 text-xl font-bold tracking-tight">{item.name}</h1>
        {item.description && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        )}
        <p className="mt-3 text-2xl font-bold text-[var(--accent)]">
          {formatPrice(item.price)}
        </p>

        <div className="mt-8 flex items-center justify-between rounded-2xl border border-border bg-muted/20 p-4">
          <span className="text-sm font-semibold">Quantity</span>
          <QtyStepper qty={effectiveQty} onChange={setLocalQty} size="md" />
        </div>

        <button
          onClick={addToCart}
          disabled={busy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Check size={16} />
          )}
          Add {effectiveQty > 1 ? `${effectiveQty} ` : ""}to cart{" "}
          {effectiveQty > 0 && `· ${formatPrice(Number(item.price) * effectiveQty)}`}
        </button>
      </div>
    </OrderScaffold>
  );
}