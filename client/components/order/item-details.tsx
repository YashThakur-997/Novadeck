"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Heart,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { MenuItem, Restaurant } from "@/lib/api";
import { formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { VegBadge } from "./chinese-hub-brand";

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
    }, 300);
  };

  const extraPrice = extraSauce ? 20 : 0;
  const unitPrice = Number(item.price) + extraPrice;
  const totalPrice = unitPrice * qty;

  return (
    <div className="min-h-dvh w-full flex justify-center bg-[#070709] text-stone-100 selection:bg-red-500/30">
      <div className="w-full max-w-md min-h-dvh relative flex flex-col justify-between bg-[#111115] border-x border-white/5 shadow-2xl pb-28">
        {/* Top Floating App Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-[#111115]/90 backdrop-blur-md border-b border-white/10">
          <button
            onClick={() => router.push(`/${slug}/order/menu`)}
            aria-label="Back to menu"
            className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-stone-200 hover:bg-white/15 active:scale-95 transition-all"
          >
            <ArrowLeft size={18} strokeWidth={2.5} />
          </button>

          <button
            onClick={() => setIsFavorite(!isFavorite)}
            className={`flex size-9 items-center justify-center rounded-xl transition-all ${
              isFavorite
                ? "bg-red-950/60 text-red-500 border border-red-500/40"
                : "bg-white/10 text-stone-300 hover:bg-white/15"
            }`}
          >
            <Heart
              size={18}
              className={isFavorite ? "fill-red-500 text-red-500" : ""}
            />
          </button>
        </header>

        <main className="px-4 pt-3 flex-1">
          {/* Hero Food Photo with Calligraphy Overlay matching Screen 4 */}
          <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-3xl bg-zinc-900 border border-white/10 shadow-xl group">
            {item.imageUrl ? (
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                priority
                unoptimized
                sizes="(max-width: 448px) 100vw, 448px"
                className="object-cover group-hover:scale-105 transition-transform duration-700"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-5xl font-extrabold text-stone-700">
                {item.name.charAt(0)}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111115] via-transparent to-black/20" />

            {/* Vertical Calligraphy Watermark on right */}
            <div
              className="absolute right-3 top-3 text-red-500/80 text-xl font-serif drop-shadow-md select-none"
              style={{
                fontFamily: "'Ma Shan Zheng', 'STKaiti', serif",
                writingMode: "vertical-rl",
              }}
            >
              美味
            </div>
          </div>

          {/* Dish Title & Veg Badge matching Screen 4 */}
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-stone-100">
                {item.name}
              </h1>
              <VegBadge isVeg={true} />
            </div>

            {item.description && (
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-stone-400">
                {item.description}
              </p>
            )}
          </div>

          {/* Price & Stepper Row matching Screen 4 */}
          <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-[#17171e] p-4 shadow-xs">
            <div>
              <span className="text-2xl sm:text-3xl font-black text-[#d91e2b]">
                {formatPrice(unitPrice)}
              </span>
            </div>

            {/* Stepper with red plus button */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setLocalQty((prev) => Math.max(1, prev - 1))}
                disabled={qty <= 1}
                className="flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-stone-200 hover:bg-white/10 active:scale-95 disabled:opacity-40 transition-all"
              >
                <Minus size={16} strokeWidth={2.5} />
              </button>

              <span className="min-w-6 text-center text-lg font-black text-stone-100">
                {qty}
              </span>

              <button
                onClick={() => setLocalQty((prev) => prev + 1)}
                className="flex size-9 items-center justify-center rounded-xl bg-[#d91e2b] text-white shadow-md shadow-red-950/60 hover:bg-[#b91c1c] active:scale-95 transition-all"
              >
                <Plus size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Customisation (Optional) Section matching Screen 4 */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#17171e] p-4 shadow-xs">
            <div className="flex items-center gap-1.5 mb-3">
              <CheckCircle2 size={16} className="text-[#d91e2b]" />
              <h3 className="text-xs sm:text-sm font-extrabold text-stone-200">
                Customisation <span className="font-normal text-stone-400">(Optional)</span>
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={lessSpicy}
                  onChange={(e) => setLessSpicy(e.target.checked)}
                  className="size-4 rounded border-white/20 bg-white/5 accent-[#d91e2b]"
                />
                <span className="text-xs sm:text-sm font-medium text-stone-300">
                  Make it less spicy
                </span>
              </label>

              <label className="flex items-center justify-between cursor-pointer select-none">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={extraSauce}
                    onChange={(e) => setExtraSauce(e.target.checked)}
                    className="size-4 rounded border-white/20 bg-white/5 accent-[#d91e2b]"
                  />
                  <span className="text-xs sm:text-sm font-medium text-stone-300">
                    Extra schezwan sauce
                  </span>
                </div>
                <span className="text-xs font-extrabold text-stone-400">
                  +₹20
                </span>
              </label>
            </div>
          </div>
        </main>

        {/* Sticky Bottom Add to Cart Button matching Screen 4 */}
        <div className="fixed inset-x-0 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
          <div className="mx-auto max-w-md px-4 pointer-events-auto">
            <button
              onClick={handleAddToCart}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#d91e2b] py-4 text-base font-bold text-white shadow-2xl shadow-red-950/80 transition-all hover:bg-[#b91c1c] active:scale-[0.99] disabled:opacity-60"
            >
              {busy ? (
                <Loader2 size={18} className="animate-spin" />
              ) : addedSuccess ? (
                <Check size={18} strokeWidth={3} />
              ) : (
                <ShoppingBag size={18} />
              )}
              <span>Add to Cart</span>
              <span className="opacity-60">|</span>
              <span>{formatPrice(totalPrice)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}