"use client";

import { useRouter } from "next/navigation";
import {
  ChevronRight,
  ClipboardList,
  Plus,
  Search,
  ShoppingBag,
  Utensils,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import OrderScaffold from "./order-scaffold";
import QtyStepper from "./qty-stepper";
import { VegBadge } from "./chinese-hub-brand";

export default function OrderMenu({
  restaurant,
  browseOnly = false,
  onContinue,
}: {
  restaurant: Restaurant;
  browseOnly?: boolean;
  onContinue?: () => void;
}) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber, cart, addToCart, setQty } =
    useOrder();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [showSearchInput, setShowSearchInput] = useState(true);

  useEffect(() => {
    if (hydrated && !sessionId && !browseOnly) {
      router.replace(`/${slug}/order`);
    }
  }, [hydrated, sessionId, browseOnly, slug, router]);

  const allCategories = restaurant.categories || [];
  const allItems = allCategories.flatMap((c) => c.items);

  // Filter items based on active category & search query
  const filteredCategories = useMemo(() => {
    let cats = allCategories;
    if (activeCategory !== "ALL") {
      cats = cats.filter((c) => c.id === activeCategory);
    }
    if (!searchQuery.trim()) return cats;

    const q = searchQuery.toLowerCase();
    return cats
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (it) =>
            it.name.toLowerCase().includes(q) ||
            (it.description && it.description.toLowerCase().includes(q))
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [allCategories, activeCategory, searchQuery]);

  // Cart summary
  const cartRows = allItems
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((i) => ({ item: i, qty: cart[i.id] }));
  const total = computeCartTotal(
    cartRows.map((r) => ({ price: r.item.price, quantity: r.qty }))
  );
  const count = cartRows.reduce((s, r) => s + r.qty, 0);

  return (
    <OrderScaffold
      restaurant={restaurant}
      title={browseOnly ? restaurant.name : tableNumber ? `Table ${tableNumber}` : "Chinese Hub 04"}
      subtitle={browseOnly ? "Browse Our Menu" : "Our Menu"}
      backTo={`/${slug}/order`}
      showBack={!browseOnly}
      theme="dark"
      rightElement={
        !browseOnly ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push(`/${slug}/order/status`)}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200 shadow-xs hover:bg-white/10 active:scale-95 transition-all"
              title="View Live Order Status"
            >
              <ClipboardList size={15} className="text-[#d91e2b]" />
              <span className="hidden sm:inline">Orders</span>
            </button>
            {count > 0 && (
              <button
                onClick={() => router.push(`/${slug}/order/cart`)}
                className="relative flex size-9 items-center justify-center rounded-xl bg-[#d91e2b] text-white shadow-md active:scale-95 transition-all"
                aria-label="Cart"
              >
                <ShoppingBag size={17} />
                <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-white text-[10px] font-black text-[#d91e2b] shadow">
                  {count}
                </span>
              </button>
            )}
          </div>
        ) : null
      }
    >
      <div className="px-4 pt-3 pb-28">
        {/* Search Bar matching Screen 3 */}
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for dishes..."
            className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 pl-10 pr-9 text-sm text-stone-100 placeholder:text-stone-400 focus:border-[#d91e2b] focus:bg-white/10 focus:outline-none focus:ring-1 focus:ring-[#d91e2b]/50 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-100"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Category Pills matching Screen 3 */}
        <div className="mt-3.5 -mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar py-1">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold tracking-wide transition-all ${
              activeCategory === "ALL"
                ? "bg-[#d91e2b] text-white shadow-md shadow-red-950/50 scale-[1.02]"
                : "border border-white/10 bg-white/5 text-stone-300 hover:bg-white/10"
            }`}
          >
            All
          </button>
          {allCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold tracking-wide transition-all ${
                activeCategory === cat.id
                  ? "bg-[#d91e2b] text-white shadow-md shadow-red-950/50 scale-[1.02]"
                  : "border border-white/10 bg-white/5 text-stone-300 hover:bg-white/10"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Category Sections & Dish Cards matching Screen 3 */}
        {filteredCategories.length === 0 ? (
          <div className="mt-12 text-center py-12">
            <Utensils size={32} className="mx-auto text-stone-600" />
            <p className="mt-2 text-sm font-bold text-stone-300">
              No dishes found
            </p>
            <p className="text-xs text-stone-500">
              Try searching with another keyword
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {filteredCategories.map((category) => (
              <section key={category.id}>
                {/* Section Header */}
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-black tracking-tight text-stone-100">
                    {category.name}
                  </h2>
                  <span className="text-xs text-stone-400 font-medium">
                    {category.items.length} {category.items.length === 1 ? "dish" : "dishes"}
                  </span>
                </div>

                {/* Dish Cards List matching Screen 3 */}
                <div className="space-y-3">
                  {category.items.map((item) => {
                    const qty = cart[item.id] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#16161c] p-3 shadow-xs transition-all hover:border-white/20 hover:bg-[#1a1a22]"
                      >
                        {/* Clickable item details */}
                        <div
                          onClick={() =>
                            browseOnly
                              ? undefined
                              : router.push(`/${slug}/order/item/${item.id}`)
                          }
                          className={`flex min-w-0 flex-1 items-center gap-3 ${
                            browseOnly ? "" : "cursor-pointer"
                          }`}
                        >
                          {/* Dish Image Thumbnail */}
                          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                unoptimized
                                sizes="64px"
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center font-bold text-stone-500">
                                {item.name.charAt(0)}
                              </div>
                            )}
                          </div>

                          {/* Item Info */}
                          <div className="min-w-0 flex-1 pr-1">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-sm font-extrabold text-stone-100">
                                {item.name}
                              </h3>
                              <VegBadge isVeg={true} />
                            </div>

                            {item.description && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-stone-400 leading-relaxed">
                                {item.description}
                              </p>
                            )}

                            <p className="mt-1 text-sm font-black text-stone-100">
                              {formatPrice(item.price)}
                            </p>
                          </div>
                        </div>

                        {/* Circular Red Plus Button / Stepper */}
                        {!browseOnly && (
                          <div className="shrink-0">
                            {qty > 0 ? (
                              <QtyStepper
                                qty={qty}
                                onChange={(n) => setQty(item.id, n)}
                              />
                            ) : (
                              <button
                                onClick={() => addToCart(item.id)}
                                aria-label={`Add ${item.name} to cart`}
                                className="flex size-8 sm:size-9 items-center justify-center rounded-full bg-[#d91e2b] text-white shadow-md shadow-red-950/60 transition-all hover:bg-[#b91c1c] active:scale-90"
                              >
                                <Plus size={18} strokeWidth={2.5} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Floating Bottom Cart Pill matching Screen 3 */}
        {!browseOnly && count > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
            <div className="mx-auto max-w-md px-4 pointer-events-auto">
              <button
                onClick={() => router.push(`/${slug}/order/cart`)}
                className="flex w-full items-center justify-between rounded-2xl bg-[#d91e2b] px-5 py-3.5 text-white shadow-2xl shadow-red-950/80 transition-all hover:bg-[#b91c1c] active:scale-[0.99]"
              >
                <span className="flex items-center gap-2.5 text-sm font-extrabold">
                  <ShoppingBag size={18} />
                  <span>
                    {count} {count === 1 ? "Item" : "Items"}
                  </span>
                  <span className="opacity-60">|</span>
                  <span>{formatPrice(total)}</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-extrabold">
                  View Cart
                  <ChevronRight size={18} strokeWidth={2.5} />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Floating Continue CTA while browsing in read-only mode */}
        {browseOnly && (
          <div className="fixed inset-x-0 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
            <div className="mx-auto max-w-md px-4 pointer-events-auto">
              <button
                onClick={onContinue}
                className="flex w-full items-center justify-between rounded-2xl bg-[#d91e2b] px-5 py-4 text-white shadow-2xl shadow-red-950/80 transition-all hover:bg-[#b91c1c] active:scale-[0.99]"
              >
                <span className="flex items-center gap-2.5 text-sm font-extrabold">
                  <Utensils size={18} />
                  <span>Continue to Ordering</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-extrabold">
                  Select Table
                  <ChevronRight size={18} strokeWidth={2.5} />
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}