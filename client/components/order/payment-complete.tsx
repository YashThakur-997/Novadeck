"use client";

import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
  Utensils,
} from "lucide-react";
import { useState } from "react";
import type { Restaurant } from "@/lib/api";
import { computeBillBreakdown, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import OrderScaffold from "./order-scaffold";

export default function PaymentComplete({
  restaurant,
}: {
  restaurant: Restaurant;
}) {
  const router = useRouter();
  const { slug, sessionId, tableNumber, clearSession } = useOrder();
  const { session, error } = useSession(slug, sessionId, true, 0);

  const [rating, setRating] = useState<number>(5);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const rawSubtotal = session?.orders
    ? session.orders.reduce((sum, o) => {
        return (
          sum +
          o.items.reduce((s, it) => s + Number(it.price) * it.quantity, 0)
        );
      }, 0)
    : 0;

  const { total } = computeBillBreakdown(rawSubtotal);
  const phone = session?.customerWhatsApp || "+91 98765 43210";

  const handleReviewSubmit = () => {
    setReviewSubmitted(true);
    setShowReviewModal(false);
  };

  return (
    <OrderScaffold restaurant={restaurant} showBack={false}>
      <div className="px-4 pt-6 pb-12">
        {error && (
          <div className="rounded-2xl bg-destructive/10 p-4 text-xs font-medium text-destructive">
            {error}
          </div>
        )}

        {!session && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 size={24} className="animate-spin text-emerald-600 mb-2" />
            <p className="text-xs text-muted-foreground">Loading final receipt…</p>
          </div>
        )}

        {session && (
          <div className="flex flex-col items-center text-center">
            {/* Big Green Check Circle matching Screen 8 */}
            <div className="flex size-20 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
              <Check size={40} strokeWidth={3} />
            </div>

            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">
              Payment Successful!
            </h1>

            <p className="mt-2 text-3xl font-black text-emerald-700 dark:text-emerald-400">
              {formatPrice(total || session.billTotal)}
            </p>

            <p className="mt-2 max-w-xs text-xs text-muted-foreground leading-relaxed">
              Your table session is complete.
              <br />
              Thank you for dining with us!
            </p>

            {/* Bill Sent to WhatsApp Info Box matching Screen 8 */}
            <div className="mt-6 w-full rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/20 p-4">
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-950 dark:text-emerald-200">
                <MessageCircle size={15} className="text-emerald-600" />
                <span>Bill has been sent to</span>
              </div>
              <p className="mt-1 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                {phone}
              </p>
            </div>

            {/* View / Download Bill Button matching Screen 8 */}
            <a
              href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
              download
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-background py-3.5 text-sm font-bold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.99]"
            >
              <FileText size={16} />
              View Bill
            </a>

            {/* Leave a review card matching Screen 8 */}
            <div className="mt-6 w-full rounded-2xl border border-border bg-background p-4 shadow-sm text-left">
              {reviewSubmitted ? (
                <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={20} />
                  <div>
                    <p className="text-xs font-bold">Thank you for your review!</p>
                    <p className="text-[11px] text-muted-foreground">
                      We hope to welcome you back soon.
                    </p>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowReviewModal(true)}
                  className="group flex w-full items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                      <Star size={18} className="fill-amber-500" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        Enjoyed your experience?
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Leave a review (optional)
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    size={18}
                    className="text-muted-foreground group-hover:translate-x-0.5 transition-transform"
                  />
                </button>
              )}
            </div>

            {/* Review Modal Dialog */}
            {showReviewModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
                <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-6 shadow-2xl text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 mb-3">
                    <Sparkles size={24} />
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    Rate Your Experience
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    How was your food and service at {restaurant.name}?
                  </p>

                  <div className="my-5 flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1.5 transition-transform active:scale-125"
                      >
                        <Star
                          size={28}
                          className={
                            star <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/30"
                          }
                        />
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(false)}
                      className="flex-1 rounded-xl border border-border bg-background py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleReviewSubmit}
                      className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                    >
                      Submit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Return to Start / New Dining Button */}
            <button
              onClick={() => {
                clearSession();
                router.push(`/${slug}/order`);
              }}
              className="mt-6 text-xs font-semibold text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              Start a new table session
            </button>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}