"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Utensils, Sparkles, ChevronRight } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import { cn } from "@/lib/utils";

interface MenuTabProps {
  restaurant: Restaurant;
}

export default function MenuTab({ restaurant }: MenuTabProps) {
  const [selectedCat, setSelectedCat] = useState<string>("ALL");

  const categories = restaurant.categories ?? [];
  const allItemsCount = categories.reduce((sum, c) => sum + c.items.length, 0);

  const filteredCategories =
    selectedCat === "ALL"
      ? categories
      : categories.filter((c) => c.id === selectedCat);

  return (
    <div className="px-4 py-4 space-y-5">
      {/* Category Pills Bar */}
      {categories.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
          <button
            onClick={() => setSelectedCat("ALL")}
            className={cn(
              "shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95",
              selectedCat === "ALL"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            All Items ({allItemsCount})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={cn(
                "shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95",
                selectedCat === cat.id
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {cat.name} ({cat.items.length})
            </button>
          ))}
        </div>
      )}

      {/* Categories & Items List */}
      {filteredCategories.map((category) => (
        <section key={category.id} className="space-y-3">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              {category.name}
            </h2>
            <span className="text-[11px] font-semibold text-muted-foreground">
              {category.items.length} items
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {category.items.map((item) => (
              <div
                key={item.id}
                className="group flex items-center justify-between gap-3.5 rounded-2xl border border-border/70 bg-card p-3.5 shadow-2xs hover:border-border hover:shadow-xs transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  {item.imageUrl ? (
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                  ) : (
                    <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                      <Utensils size={22} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-foreground truncate">
                      {item.name}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-1 font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                      ₹
                      {Number(item.price).toLocaleString("en-IN", {
                        maximumFractionDigits: 0,
                      })}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/${restaurant.slug}/order`}
                  className="shrink-0 flex items-center gap-1 rounded-xl bg-muted px-3 py-1.5 text-xs font-bold text-foreground group-hover:bg-emerald-600 group-hover:text-white transition-colors"
                >
                  <span>Order</span>
                  <ChevronRight size={13} />
                </Link>
              </div>
            ))}
          </div>
        </section>
      ))}

      {categories.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
            <Utensils size={24} />
          </div>
          <p className="text-sm font-semibold text-foreground">No menu items yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Check back soon for delicious dishes!
          </p>
        </div>
      )}
    </div>
  );
}

