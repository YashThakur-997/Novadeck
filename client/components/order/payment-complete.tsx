"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Heart,
  Loader2,
  MessageCircle,
  MessageSquareHeart,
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

  const { subtotal, taxAmount, total } = computeBillBreakdown(rawSubtotal);
  const phone = session?.customerWhatsApp || "+91 98765 43210";

  const googleReviewUrl = restaurant.socialLinks?.googleReviewId
    ? `https://search.google.com/local/writereview?placeid=${restaurant.socialLinks.googleReviewId}`
    : null;

  const handleReviewSubmit = () => {
    setReviewSubmitted(true);
    setShowReviewModal(false);
  };

  const handleGoogleReviewClick = () => {
    if (googleReviewUrl) {
      window.open(googleReviewUrl, "_blank", "noopener,noreferrer");
    } else {
      router.push(`/${slug}?tab=review`);
    }
  };

  return (
    <OrderScaffold restaurant={restaurant} showBack={false}>
      <div className="px-4 pt-6 pb-16 max-w-sm mx-auto">
        {error && (
          <div className="rounded-2xl bg-destructive/10 p-4 text-xs font-medium text-destructive mb-4">
            {error}
          </div>
        )}

        {!session && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 size={24} className="animate-spin text-emerald-600 mb-2" />
            <p className="text-xs text-muted-foreground">Loading your receipt…</p>
          </div>
        )}

        {session && (
          <div className="flex flex-col items-center text-center space-y-5">
            {/* Celebration Badge */}
            <div className="flex size-20 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl shadow-emerald-600/30 animate-in zoom-in-50">
              <Check size={40} strokeWidth={3} />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 mb-2">
                <CheckCircle2 size={13} />
                Payment Received by Staff
              </span>
              <h1 className="text-2xl font-black tracking-tight text-foreground">
                Payment Successful!
              </h1>
              <p className="mt-1 text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {formatPrice(total || session.billTotal)}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {tableNumber ? `Table ${tableNumber} • ` : ""}
                {session.orders.length} {session.orders.length === 1 ? "round" : "rounds"} settled
              </p>
            </div>

            {/* Google Review Prompt Card */}
            <div className="w-full rounded-2xl border-2 border-amber-400/40 bg-gradient-to-br from-amber-50/80 via-background to-amber-50/40 dark:from-amber-950/30 dark:via-card dark:to-amber-950/10 p-5 shadow-sm text-left">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500">
                  <Star size={22} className="fill-amber-400 text-amber-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-extrabold text-foreground">
                    Enjoyed your food at {restaurant.name}?
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Leave a quick 5-star Google review to support our kitchen and staff!
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <button
                  onClick={handleGoogleReviewClick}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-3 px-4 text-xs font-black text-white shadow-md shadow-amber-900/20 hover:brightness-105 active:scale-[0.98] transition-all"
                >
                  <Star size={14} className="fill-white" />
                  <span>Give Google Review ⭐</span>
                  <ExternalLink size={12} className="opacity-80" />
                </button>

                <Link
                  href={`/${slug}?tab=review`}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background py-3 px-3 text-xs font-bold text-foreground hover:bg-muted active:scale-[0.98] transition-all"
                >
                  <MessageSquareHeart size={14} className="text-pink-500" />
                  <span>AI Reviewer</span>
                </Link>
              </div>
            </div>

            {/* Bill Sent Info Box */}
            {session.customerWhatsApp && (
              <div className="w-full rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/20 p-3.5 flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-600">
                    <MessageCircle size={16} />
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">
                      Receipt sent on WhatsApp
                    </span>
                    <span className="text-xs font-bold text-foreground">
                      {session.customerWhatsApp}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Download Invoice Button */}
            <a
              href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
              download
              className="w-full flex items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card py-3.5 px-4 text-xs font-bold text-foreground shadow-2xs hover:bg-muted active:scale-[0.99] transition-all"
            >
              <FileText size={16} className="text-emerald-600" />
              <span>Download Official Tax Invoice (PDF)</span>
              <Download size={14} className="text-muted-foreground ml-auto" />
            </a>

            {/* Secondary Actions */}
            <div className="pt-2 flex flex-col items-center gap-3">
              <Link
                href={`/${slug}`}
                onClick={() => clearSession()}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Back to {restaurant.name} Home
              </Link>
              <button
                onClick={() => {
                  clearSession();
                  router.push(`/${slug}/order`);
                }}
                className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2"
              >
                Start a new dining session
              </button>
            </div>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}
