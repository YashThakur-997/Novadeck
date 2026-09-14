"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  FileText,
  MessageSquareHeart,
  RotateCcw,
  Sparkles,
  Star,
} from "lucide-react";
import Image from "next/image";
import type { Restaurant } from "@/lib/api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import {
  AsianFeatureBadges,
  CherryBlossomBranch,
  ChineseCalligraphyStamp,
  ChineseHubLogo,
} from "./chinese-hub-brand";

export default function PaymentComplete({
  restaurant,
}: {
  restaurant: Restaurant;
}) {
  const router = useRouter();
  const { slug, sessionId, clearSession } = useOrder();
  const { session } = useSession(slug, sessionId, true, 0);

  const googleReviewUrl = restaurant.socialLinks?.googleReviewId
    ? `https://search.google.com/local/writereview?placeid=${restaurant.socialLinks.googleReviewId}`
    : null;

  const handleGoogleReviewClick = () => {
    if (googleReviewUrl) {
      window.open(googleReviewUrl, "_blank", "noopener,noreferrer");
    } else {
      router.push(`/${slug}?tab=review`);
    }
  };

  const handleStartNewSession = () => {
    clearSession();
    router.push(`/${slug}/order`);
  };

  return (
    <div className="min-h-dvh w-full flex justify-center bg-[#070709] text-stone-100 selection:bg-red-500/30">
      <div className="w-full max-w-md min-h-dvh relative flex flex-col justify-between p-5 bg-[#0c0c0e] border-x border-white/5 shadow-2xl overflow-hidden">
        {/* Cherry Blossom branch decoration matching Screen 8 */}
        <CherryBlossomBranch className="absolute -top-2 -left-2 w-32 h-28 z-0 opacity-80" />

        {/* Subtle Background Glows */}
        <div className="absolute -top-12 -left-12 size-64 rounded-full bg-red-600/10 blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 -right-12 size-64 rounded-full bg-red-500/10 blur-3xl pointer-events-none" />

        {/* Top Pagoda Logo matching Screen 8 */}
        <header className="relative z-10 pt-3">
          <ChineseHubLogo variant="dark" size="normal" />
        </header>

        {/* Center Visual: Calligraphy + "See You Again Soon! ❤️" + Noodle Image */}
        <div className="relative z-10 flex flex-col items-center my-auto py-4">
          <div className="w-full relative flex items-center justify-between px-2 mb-3">
            {/* Cursive Slogan */}
            <div className="flex-1 text-center pr-2">
              <h1
                className="text-2xl sm:text-3xl font-normal text-stone-100 leading-snug drop-shadow-md"
                style={{
                  fontFamily:
                    "'Caveat', 'Playfair Display', cursive, sans-serif",
                }}
              >
                See You Again
                <br />
                <span className="text-[#ea2e3d] font-semibold">Soon! ❤️</span>
              </h1>
            </div>

            {/* Vertical Calligraphy on right */}
            <ChineseCalligraphyStamp className="shrink-0 -mt-2" />
          </div>

          {/* Steaming Noodle Bowl Photography matching Screen 8 */}
          <div className="relative w-full h-52 sm:h-60 rounded-3xl overflow-hidden shadow-2xl border border-white/10 group">
            <Image
              src="https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80"
              alt="Chinese noodles bowl"
              fill
              priority
              unoptimized
              sizes="(max-width: 448px) 100vw, 448px"
              className="object-cover group-hover:scale-105 transition-transform duration-700 brightness-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0e] via-transparent to-black/30" />
          </div>

          {/* Actions & Review Prompts */}
          <div className="mt-5 w-full space-y-2.5">
            <button
              onClick={handleGoogleReviewClick}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-xl shadow-amber-950/40 hover:brightness-110 active:scale-[0.99] transition-all"
            >
              <Star size={16} className="fill-white" />
              <span>Give 5-Star Google Review</span>
              <ExternalLink size={13} className="opacity-80 ml-0.5" />
            </button>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/${slug}?tab=review`}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-stone-200 hover:bg-white/10 active:scale-95 transition-all"
              >
                <MessageSquareHeart size={14} className="text-pink-400" />
                <span>AI Reviewer</span>
              </Link>

              {sessionId ? (
                <a
                  href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
                  download
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-stone-200 hover:bg-white/10 active:scale-95 transition-all"
                >
                  <Download size={14} className="text-[#d91e2b]" />
                  <span>Tax Invoice</span>
                </a>
              ) : null}
            </div>

            <button
              onClick={handleStartNewSession}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d91e2b] py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-red-950/60 hover:bg-[#b91c1c] active:scale-[0.99] transition-all"
            >
              <RotateCcw size={15} />
              <span>Start New Dining Session</span>
            </button>
          </div>
        </div>

        {/* Bottom Feature Badges matching Screen 8 */}
        <footer className="relative z-10 pt-2 border-t border-white/10">
          <AsianFeatureBadges
            items={[
              { icon: "🍜", label: "GOOD", sub: "FOOD" },
              { icon: "👥", label: "GOOD", sub: "PEOPLE" },
              { icon: "✨", label: "BRIGHTER", sub: "DAYS" },
            ]}
            variant="dark"
          />
        </footer>
      </div>
    </div>
  );
}