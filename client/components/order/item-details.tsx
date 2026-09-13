"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Heart,
  Loader2,
  Minus,
  Plus,
  Share2,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { MenuItem, Restaurant } from "@/lib/api";
import { formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";

export default function ItemDetails({
  restaurant,
  item,
}: {
  restaurant: Restaurant;
  item: MenuItem;
}) {
  const router = useRouter();
  const { slug, hydrated, sessionId, cart, setQty } = useOrder();

  const [qty, setLocalQty] = useState<number>(1);
  const [lessSpicy, setLessSpicy] = useState(false);
  const [extraSauce, setExtraSauce] = useState(false);
  const [customNote, setCustomNote] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  useEffect(() => {
    if (hydrated && cart[item.id]) {
      setLocalQty(cart[item.id]);
    }
  }, [hydrated, cart, item.id]);

  if (hydrated && !sessionId) return null;

  const handleAddToCart = () => {
    setBusy(true);
    setQty(item.id, qty);
    setAddedSuccess(true);
    setTimeout(() => {
      router.push(`/${slug}/order/menu`);
    }, 350);
  };

  const totalPrice = Number(item.price) * qty;

  return (
    <div className="min-h-dvh bg-[#fafafa] dark:bg-background text-foreground font-sans pb-24">
      {/* Top Bar matching Screen 3 */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/80 bg-background/95 backdrop-blur-md px-4 py-3">
        <button
          onClick={() => router.push(`/${slug}/order/menu`)}
          aria-label="Back to menu"
          className="flex size-9 items-center justify-center rounded-xl bg-muted/70 text-foreground transition-all hover:bg-muted active:scale-95"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsFavorite(!isFavorite)}
            className={`flex size-9 items-center justify-center rounded-xl transition-all ${
              isFavorite
                ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40"
                : "bg-muted/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Heart
              size={18}
              className={isFavorite ? "fill-rose-600 text-rose-600" : ""}
            />
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: item.name,
                  text: item.description || `Order ${item.name} at ${restaurant.name}`,
                  url: window.location.href,
                }).catch(() => {});
              }
            }}
            className="flex size-9 items-center justify-center rounded-xl bg-muted/70 text-muted-foreground hover:text-foreground"
          >
            <Share2 size={17} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-4">
        {/* Dish Hero Image */}
        <div className="relative h-64 w-full overflow-hidden rounded-3xl bg-muted shadow-md border border-black/5">
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt={item.name}
              fill
              priority
              unoptimized
              sizes="(max-width: 448px) 100vw, 448px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-muted text-5xl font-bold text-muted-foreground/30">
              {item.name.charAt(0)}
            </div>
          )}
        </div>

        {/* Dish Title & Price */}
        <div className="mt-5">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {item.name}
            </h1>
            <span className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {formatPrice(item.price)}
            </span>
          </div>

          {item.description && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          )}
        </div>

        {/* Quantity Stepper Card matching Screen 3 */}
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-border bg-background p-4 shadow-sm">
          <span className="text-sm font-bold text-foreground">Quantity</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLocalQty((prev) => Math.max(1, prev - 1))}
              disabled={qty <= 1}
              className="flex size-9 items-center justify-center rounded-xl border border-border bg-muted/40 text-foreground transition-all hover:bg-muted active:scale-95 disabled:opacity-40"
            >
              <Minus size={16} strokeWidth={2.5} />
            </button>
            <span className="min-w-6 text-center text-lg font-extrabold text-foreground">
              {qty}
            </span>
            <button
              onClick={() => setLocalQty((prev) => prev + 1)}
              className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95"
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Customize (Optional) Section */}
        <div className="mt-5 rounded-2xl border border-border bg-background p-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-3">
            <Sparkles size={16} className="text-amber-500" />
            <h3 className="text-sm font-bold text-foreground">
              Customize (Optional)
            </h3>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lessSpicy}
                onChange={(e) => setLessSpicy(e.target.checked)}
                className="size-4 rounded border-border accent-emerald-600"
              />
              <span className="text-sm font-medium text-foreground">
                Less Spicy
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={extraSauce}
                onChange={(e) => setExtraSauce(e.target.checked)}
                className="size-4 rounded border-border accent-emerald-600"
              />
              <span className="text-sm font-medium text-foreground">
                Extra Chutney / Sauce
              </span>
            </label>

            <div>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Add special instructions for chef…"
                maxLength={100}
                className="mt-1 h-9 w-full rounded-xl border border-border bg-muted/20 px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Add to Cart Button */}
        <button
          onClick={handleAddToCart}
          disabled={busy}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-base font-bold text-white shadow-lg transition-all hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
        >
          {busy ? (
            <Loader2 size={18} className="animate-spin" />
          ) : addedSuccess ? (
            <Check size={18} />
          ) : (
            <Plus size={18} strokeWidth={2.5} />
          )}
          Add to Cart · {formatPrice(totalPrice)}
        </button>
      </main>
    </div>
  );
}