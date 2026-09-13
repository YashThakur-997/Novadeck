"use client";

import { useMemo, useState } from "react";
import { Star, Copy, Check, ExternalLink, Sparkles, MessageSquareHeart } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import { generateReview } from "@/lib/review-generator";
import { cn } from "@/lib/utils";

const starLabels = [
  "1/5 • Terrible experience",
  "2/5 • Below expectations",
  "3/5 • Average dining",
  "4/5 • Really good food & service!",
  "5/5 • Outstanding! Absolutely loved it ⭐",
];

interface ReviewTabProps {
  restaurant: Restaurant;
}

export default function ReviewTab({ restaurant }: ReviewTabProps) {
  const [rating, setRating] = useState(5);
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

  const googleReviewUrl = restaurant.socialLinks?.googleReviewId
    ? `https://search.google.com/local/writereview?placeid=${restaurant.socialLinks.googleReviewId}`
    : null;

  const handlePost = async () => {
    if (!reviewText) return;
    if (googleReviewUrl) {
      try {
        await navigator.clipboard.writeText(reviewText);
      } catch {
        // clipboard unavailable
      }
      window.open(googleReviewUrl, "_blank", "noopener,noreferrer");
      setPosted(true);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } else {
      handleCopy();
    }
  };

  const starButtons = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div className="px-4 py-5 space-y-6">
      {/* Rating Hero Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 mb-2">
          <MessageSquareHeart size={24} />
        </div>
        <h2 className="text-base font-extrabold text-foreground">
          How was your experience at {restaurant.name}?
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Tap stars to rate food, taste & hospitality
        </p>

        <div
          className="my-5 flex items-center justify-center gap-2"
          onMouseLeave={() => setHovered(0)}
        >
          {starButtons.map((n) => {
            const isFilled = (hovered || rating) >= n;
            return (
              <button
                key={n}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHovered(n)}
                className="p-1 transition-transform active:scale-125 hover:scale-110"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
              >
                <Star
                  size={36}
                  className={cn(
                    "transition-colors duration-200",
                    isFilled
                      ? "fill-amber-400 text-amber-400 drop-shadow-sm"
                      : "text-muted-foreground/30"
                  )}
                  strokeWidth={1.5}
                />
              </button>
            );
          })}
        </div>

        {rating > 0 && (
          <div className="inline-flex items-center rounded-full bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-400 animate-in fade-in">
            {starLabels[rating - 1]}
          </div>
        )}
      </div>

      {/* Dish Selector */}
      {allItems.length > 0 && (
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={16} className="text-emerald-600" />
            <h3 className="text-sm font-bold text-foreground">
              What dishes did you enjoy?
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Tap items to personalize your AI review recommendation
          </p>

          <div className="flex flex-wrap gap-1.5">
            {allItems.slice(0, 16).map((item) => {
              const isSelected = selectedItems.has(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
                    isSelected
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                      : "border-border/80 bg-background text-foreground hover:bg-muted"
                  )}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Generated Review Box */}
      {reviewText && (
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Generated Review
              </span>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted transition-colors"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-emerald-600" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Text</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl bg-muted/40 p-4 border border-border/40 text-xs font-medium leading-relaxed text-foreground italic">
            &ldquo;{reviewText}&rdquo;
          </div>

          {googleReviewUrl ? (
            <button
              onClick={handlePost}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 px-4 text-xs font-extrabold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500 active:scale-[0.99] transition-all"
            >
              <ExternalLink size={15} />
              <span>Post Review on Google</span>
            </button>
          ) : (
            <button
              onClick={handleCopy}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 px-4 text-xs font-extrabold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500 active:scale-[0.99] transition-all"
            >
              <Check size={15} />
              <span>{copied ? "Review Copied to Clipboard!" : "Copy Review Text"}</span>
            </button>
          )}

          {posted && (
            <p className="text-center text-xs text-muted-foreground font-medium animate-in fade-in">
              Review copied! Paste it into the Google review box and submit. Thank you!
            </p>
          )}
        </div>
      )}
    </div>
  );
}

