"use client";

import { useMemo, useState } from "react";
import { Star, Copy, Check, ExternalLink } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import { generateReview } from "@/lib/review-generator";
import { cn } from "@/lib/utils";

const starLabels = ["Terrible", "Poor", "Average", "Good", "Excellent"];

interface ReviewTabProps {
  restaurant: Restaurant;
}

export default function ReviewTab({ restaurant }: ReviewTabProps) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [posted, setPosted] = useState(false);

  const allItems = useMemo(
    () => restaurant.categories.flatMap((c) => c.items),
    [restaurant]
  );

  const itemCategory = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of restaurant.categories) {
      for (const item of cat.items) map.set(item.id, cat.name);
    }
    return map;
  }, [restaurant]);

  const reviewText = useMemo(() => {
    if (rating === 0) return "";
    const items = allItems
      .filter((i) => selectedItems.has(i.id))
      .map((i) => ({ name: i.name, category: itemCategory.get(i.id) ?? "" }));
    return generateReview(rating, items, restaurant.name);
  }, [rating, selectedItems, allItems, itemCategory, restaurant.name]);

  const toggleItem = (id: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async () => {
    if (!reviewText) return;
    try {
      await navigator.clipboard.writeText(reviewText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const handlePost = async () => {
    if (!reviewText || !googleReviewUrl) return;
    try {
      await navigator.clipboard.writeText(reviewText);
    } catch {
      // clipboard unavailable; still open the Google review page
    }
    window.open(googleReviewUrl, "_blank", "noopener,noreferrer");
    setPosted(true);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const googleReviewUrl = restaurant.socialLinks?.googleReviewId
    ? `https://search.google.com/local/writereview?placeid=${restaurant.socialLinks.googleReviewId}`
    : null;

  const starButtons = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div className="px-5 py-4 space-y-8">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          How was your experience?
        </h2>
        <div
          className="mt-4 flex items-center justify-center gap-1"
          onMouseLeave={() => setHovered(0)}
        >
          {starButtons.map((n) => (
            <button
              key={n}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHovered(n)}
              className="p-0.5 transition-transform active:scale-90"
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
            >
              <Star
                size={40}
                className={cn(
                  "transition-colors",
                  (hovered || rating) >= n
                    ? "fill-amber-400 text-amber-400"
                    : "text-border"
                )}
                strokeWidth={1.5}
              />
            </button>
          ))}
        </div>
        {rating > 0 && (
          <p className="mt-3 text-center text-sm font-medium text-foreground">
            {starLabels[rating - 1]}
          </p>
        )}
      </div>

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          What did you order?
        </h2>
        {allItems.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {allItems.map((item) => {
              const isSelected = selectedItems.has(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  )}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            No menu items available yet.
          </p>
        )}
      </div>

      {reviewText && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex gap-0.5">
              {starButtons.map((n) => (
                <Star
                  key={n}
                  size={16}
                  className={n <= rating ? "fill-amber-400 text-amber-400" : "text-border"}
                />
              ))}
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-card-foreground">
            {reviewText}
          </p>
          {googleReviewUrl && (
            <button
              onClick={handlePost}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-medium text-white transition-colors hover:brightness-95"
            >
              <ExternalLink size={16} />
              Post review on Google
            </button>
          )}
          {posted && (
            <p className="mt-3 text-center text-sm text-muted-foreground">
              Review copied! Paste it into the Google box and hit Post.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
