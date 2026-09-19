"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Download,
  ExternalLink,
  MessageSquareHeart,
  RotateCcw,
  Star,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
import Image from "next/image";
import type { Restaurant } from "@/lib/api";
import { useOrder } from "@/lib/order-context";
import { formatPrice } from "@/lib/order-api";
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
  const [showSuccess, setShowSuccess] = useState(true);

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

  if (showSuccess) {
    return (
      <div
        className="min-h-dvh w-full flex justify-center bg-[#070709] text-stone-100 selection:bg-red-500/30"
        style={{ "--accent": restaurant.themeConfig?.primaryColor ?? "#d91e2b" } as CSSProperties}
      >
        <div className="w-full max-w-md min-h-dvh relative flex flex-col justify-between p-5 bg-[#0c0c0e] border-x border-white/5 shadow-2xl overflow-hidden">
          {/* Cherry Blossom branch decoration */}
          <CherryBlossomBranch className="absolute -top-2 -left-2 w-32 h-28 z-0 opacity-80" />

          {/* Subtle Background Glows */}
          <div className="absolute -top-12 -left-12 size-64 rounded-full bg-red-600/10 blur-3xl pointer-events-none" />
          <div className="absolute top-1/3 -right-12 size-64 rounded-full bg-red-500/10 blur-3xl pointer-events-none" />

          {/* Top Pagoda Logo */}
          <header className="relative z-10 pt-3 flex justify-center">
            <ChineseHubLogo variant="dark" size="normal" />
          </header>

          {/* Center Content */}
          <div className="relative z-10 flex flex-col items-center my-auto py-8">
            {/* Green Tick inside Simple Spinning Yellow Ring */}
            <div className="relative flex items-center justify-center mb-10 mt-4">
              <style>{`
                @keyframes simple-spin {
                  from { transform: rotate(0deg); }
                  to { transform: rotate(360deg); }
                }
                #spinning-ring {
                  animation: simple-spin 1.5s cubic-bezier(0.1, 0.8, 0.2, 1) forwards !important;
                  animation-iteration-count: 1 !important;
                  animation-duration: 1.5s !important;
                }
              `}</style>

              {/* Subtle track for the ring */}
              <div className="absolute inset-0 rounded-full border-[3px] border-amber-500/20" />
              
              {/* Single animated spinning ring segment */}
              <div id="spinning-ring" className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-amber-400 border-r-amber-400" />

              {/* Green Tick Circle */}
              <div className="size-24 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-[0_0_40px_rgba(34,197,94,0.5)] m-4 relative overflow-hidden z-10">
                <div className="absolute inset-0 bg-white/10" />
                <Check size={48} strokeWidth={4} className="text-white relative z-10 drop-shadow-md" />
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif text-stone-100 mb-3 tracking-wide">
              Payment Successful!
            </h1>

            <p className="text-sm text-stone-300 text-center mb-8 max-w-[260px] leading-relaxed">
              Amount Paid: <span className="font-semibold text-white">{session ? formatPrice(session.billTotal) : ""}</span>
            </p>

            <div className="flex items-center justify-center gap-4 w-full mb-6">
              <div className="h-px bg-gradient-to-r from-transparent to-amber-700/50 flex-1" />
              <span className="text-red-500 text-2xl drop-shadow-md">🍲</span>
              <div className="h-px bg-gradient-to-l from-transparent to-amber-700/50 flex-1" />
            </div>

            <div className="text-center relative">
              <h2
                className="text-2xl sm:text-3xl text-amber-500/90 tracking-wide"
                style={{
                  fontFamily: "'Caveat', 'Playfair Display', cursive, sans-serif",
                }}
              >
                Thank you for dining with us!
              </h2>
              <div className="mt-2 w-48 h-[2px] bg-red-600 rounded-full mx-auto transform -rotate-2 opacity-80" />
            </div>
          </div>

          {/* Bottom Actions & Badges */}
          <div className="relative z-10 w-full space-y-6 pb-2">
            <AsianFeatureBadges
              items={[
                { icon: "🍜", label: "GREAT", sub: "FOOD" },
                { icon: "👥", label: "GOOD", sub: "PEOPLE" },
                { icon: "✨", label: "BRIGHTER", sub: "DAYS" },
              ]}
              variant="dark"
            />

            <button
              onClick={() => setShowSuccess(false)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-red-950/60 hover:bg-[var(--accent)] active:scale-[0.99] transition-all"
            >
              <span>Proceed</span>
              <ArrowRight size={15} />
            </button>

            <div className="text-[9px] tracking-[0.2em] text-center text-stone-500 pt-2 font-bold uppercase">
              Good Food Happier People <span className="text-red-600 ml-1">♡</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-dvh w-full flex justify-center bg-[#070709] text-stone-100 selection:bg-red-500/30"
      style={{ "--accent": restaurant.themeConfig?.primaryColor ?? "#d91e2b" } as CSSProperties}
    >
      <div className="w-full max-w-md min-h-dvh relative flex flex-col justify-between p-5 bg-[#0c0c0e] border-x border-white/5 shadow-2xl overflow-hidden">
        
        {/* Full-screen Background Image */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <Image
            src="/chinese-hub-bg.png"
            alt="Chinese Hub Background"
            fill
            priority
            unoptimized
            className="object-cover opacity-60 mix-blend-luminosity"
          />
          {/* Subtle gradient to ensure text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0e] via-[#0c0c0e]/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0c0c0e]/90 via-transparent to-transparent h-48" />
        </div>

        {/* Cherry Blossom branch decoration */}
        <CherryBlossomBranch className="absolute -top-2 -left-2 w-32 h-28 z-10 opacity-90" />



        {/* Center Visual: Calligraphy + "See You Again Soon! ❤️" */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center pb-12 mt-32">
          <div className="w-full relative flex flex-col items-center justify-center px-4">

            {/* Cursive Slogan */}
            <h1
              className="text-5xl font-normal text-stone-100 leading-tight drop-shadow-2xl text-center z-10 -rotate-2"
              style={{
                fontFamily: "'Caveat', 'Playfair Display', cursive, sans-serif",
              }}
            >
              See You Again
              <br />
              <span className="relative inline-block mt-1">
                Soon! <span className="text-[#ea2e3d]">❤️</span>
                {/* Red swish underline */}
                <svg className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-48 h-8 opacity-90 drop-shadow-md" viewBox="0 0 200 40" preserveAspectRatio="none">
                  <path d="M10,30 Q100,0 190,20" fill="none" stroke="#ea2e3d" strokeWidth="6" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            {/* Vertical Calligraphy on right */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 opacity-90">
              <ChineseCalligraphyStamp className="scale-110 drop-shadow-xl" />
            </div>
          </div>
        </div>

        {/* Bottom Actions & Review Prompts */}
        <div className="relative z-10 w-full mt-auto space-y-4 pb-2">
          <div className="w-full space-y-2.5">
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
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-stone-200 hover:bg-white/10 active:scale-95 transition-all backdrop-blur-sm"
              >
                <MessageSquareHeart size={14} className="text-pink-400" />
                <span>AI Reviewer</span>
              </Link>

              {sessionId ? (
                <a
                  href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
                  download
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-stone-200 hover:bg-white/10 active:scale-95 transition-all backdrop-blur-sm"
                >
                  <Download size={14} className="text-[var(--accent)]" />
                  <span>Tax Invoice</span>
                </a>
              ) : null}
            </div>

            <button
              onClick={handleStartNewSession}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-red-950/60 hover:bg-[var(--accent)] active:scale-[0.99] transition-all"
            >
              <RotateCcw size={15} />
              <span>Start New Dining Session</span>
            </button>
          </div>

          {/* Bottom Feature Badges matching Screen 8 */}
          <footer className="pt-2 border-t border-white/10">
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
    </div>
  );
}