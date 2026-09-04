"use client";

import Image from "next/image";
import type { Restaurant } from "@/lib/api";

interface MenuTabProps {
  restaurant: Restaurant;
}

export default function MenuTab({ restaurant }: MenuTabProps) {
  return (
    <div className="px-5 py-4">
      {restaurant.categories.map((category) => (
        <section key={category.id} className="mb-8">
          <h2 className="mb-3 flex items-center gap-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {category.name}
            <span className="h-px flex-1 bg-border" />
          </h2>

          <ul className="space-y-4">
            {category.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3">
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
                  <div>
                    <p className="font-semibold leading-tight">{item.name}</p>
                    {item.description && (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 font-bold text-[var(--accent)]">
                  ₹
                  {Number(item.price).toLocaleString("en-IN", {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {restaurant.categories.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No menu items yet.
        </p>
      )}
    </div>
  );
}
