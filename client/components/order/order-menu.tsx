"use client";

import { useRouter } from "next/navigation";
import {
  ChevronRight,
  ClipboardList,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { MenuItem, Restaurant } from "@/lib/api";
import { computeCartTotal, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import OrderScaffold from "./order-scaffold";
import QtyStepper from "./qty-stepper";

export default function OrderMenu({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber, cart, addToCart, setQty } =
    useOrder();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("ALL");

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  if (hydrated && !sessionId) return null;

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

  // Recommended items (desserts/beverages/popular appetizers)
  const recommendedItems = useMemo(() => {
    return allItems
      .filter(
        (it) =>
          it.name.toLowerCase().includes("brownie") ||
          it.name.toLowerCase().includes("coffee") ||
          it.name.toLowerCase().includes("garlic bread") ||
          it.name.toLowerCase().includes("ice cream") ||
          it.name.toLowerCase().includes("coke")
      )
      .slice(0, 4);
  }, [allItems]);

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
      title={tableNumber ? `Table ${tableNumber}` : undefined}
      subtitle="Menu"
      backTo={`/${slug}/order`}
      rightElement={
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/${slug}/order/status`)}
            className="flex items-center gap-1.5 rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm hover:bg-muted/80 active:scale-95 transition-all"
            title="View My Order"
          >
            <ClipboardList size={15} className="text-emerald-600" />
            <span className="hidden sm:inline">My Order</span>
          </button>
          {count > 0 && (
            <button
              onClick={() => router.push(`/${slug}/order/cart`)}
              className="relative flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm active:scale-95 transition-all"
            >
              <ShoppingBag size={18} />
              <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow">
                {count}
              </span>
            </button>
          )}
        </div>
      }
    >
      <div className="px-4 pt-3 pb-8">
        {/* Search Bar matching Screen 2 */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for dishes..."
            className="h-11 w-full rounded-2xl border border-border bg-background pl-10 pr-9 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Category Pills matching Screen 2 */}
        <div className="mt-3.5 -mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar py-1">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              activeCategory === "ALL"
                ? "bg-emerald-700 text-white shadow-sm scale-[1.02]"
                : "border border-border bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            All
          </button>
          {allCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                activeCategory === cat.id
                  ? "bg-emerald-700 text-white shadow-sm scale-[1.02]"
                  : "border border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Category Sections */}
        {filteredCategories.length === 0 ? (
          <div className="mt-12 text-center py-12">
            <Utensils size={32} className="mx-auto text-muted-foreground/40" />
            <p className="mt-2 text-sm font-semibold text-foreground">
              No dishes found
            </p>
            <p className="text-xs text-muted-foreground">
              Try searching with another keyword
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {filteredCategories.map((category) => (
              <section key={category.id}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold tracking-tight text-foreground">
                    {category.name}
                  </h2>
                  <span className="text-xs text-muted-foreground font-medium">
                    {category.items.length} dishes
                  </span>
                </div>

                <div className="space-y-3">
                  {category.items.map((item) => {
                    const qty = cart[item.id] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-background p-3 shadow-sm transition-all hover:border-emerald-500/30 hover:shadow-md"
                      >
                        {/* Dish Details clickable to Item Detail */}
                        <div
                          onClick={() =>
                            router.push(`/${slug}/order/item/${item.id}`)
                          }
                          className="flex min-w-0 flex-1 items-center gap-3 cursor-pointer"
                        >
                          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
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
                              <div className="flex size-full items-center justify-center font-bold text-muted-foreground/40">
                                {item.name.charAt(0)}
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-bold text-foreground">
                              {item.name}
                            </h3>
                            {item.description && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
                                {item.description}
                              </p>
                            )}
                            <p className="mt-1 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                              {formatPrice(item.price)}
                            </p>
                          </div>
                        </div>

                        {/* Action Add Button / Stepper */}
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
                              className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95"
                            >
                              <Plus size={18} strokeWidth={2.5} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            {/* Screen 6: Recommended for you Section */}
            {recommendedItems.length > 0 && activeCategory === "ALL" && (
              <section className="mt-8 pt-4 border-t border-border/80">
                <div className="flex items-center gap-1.5 mb-3">
                  <Sparkles size={16} className="text-amber-500" />
                  <h2 className="text-base font-bold tracking-tight text-foreground">
                    Recommended for you
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {recommendedItems.map((rec) => {
                    const qty = cart[rec.id] ?? 0;
                    return (
                      <div
                        key={rec.id}
                        className="rounded-2xl border border-border/80 bg-background p-2.5 shadow-sm flex flex-col justify-between"
                      >
                        <div
                          onClick={() =>
                            router.push(`/${slug}/order/item/${rec.id}`)
                          }
                          className="cursor-pointer"
                        >
                          <div className="relative h-24 w-full overflow-hidden rounded-xl bg-muted mb-2">
                            {rec.imageUrl ? (
                              <Image
                                src={rec.imageUrl}
                                alt={rec.name}
                                fill
                                unoptimized
                                sizes="160px"
                                className="object-cover"
                              />
                            ) : null}
                          </div>
                          <h4 className="truncate text-xs font-bold text-foreground">
                            {rec.name}
                          </h4>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                            {formatPrice(rec.price)}
                          </span>
                          {qty > 0 ? (
                            <QtyStepper
                              size="sm"
                              qty={qty}
                              onChange={(n) => setQty(rec.id, n)}
                            />
                          ) : (
                            <button
                              onClick={() => addToCart(rec.id)}
                              className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 active:scale-95"
                            >
                              <Plus size={14} strokeWidth={2.5} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Screen 6 Floating Bottom Cart Pill matching reference image */}
        {count > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
            <div className="mx-auto max-w-md px-4 pointer-events-auto">
              <button
                onClick={() => router.push(`/${slug}/order/cart`)}
                className="flex w-full items-center justify-between rounded-2xl bg-emerald-700 px-5 py-3.5 text-white shadow-xl transition-all hover:bg-emerald-800 active:scale-[0.99]"
              >
                <span className="flex items-center gap-2.5 text-sm font-bold">
                  <ShoppingBag size={18} />
                  <span>
                    {count} {count === 1 ? "Item" : "Items"}
                  </span>
                  <span className="opacity-60">|</span>
                  <span>{formatPrice(total)}</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  View Cart
                  <ChevronRight size={18} />
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}