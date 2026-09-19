"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Tag, ChevronRight, ChevronLeft } from "lucide-react";

interface ActiveOffer {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  menuItemId: string | null;
}

export default function OfferCarousel({ slug }: { slug: string }) {
  const router = useRouter();
  const [offers, setOffers] = useState<ActiveOffer[] | null>(null);

  // Carousel State
  const [virtualIndex, setVirtualIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  // Drag / Touch Swipe State
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartXRef = useRef(0);
  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch offers dynamically from endpoint
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/${slug}/offers`, { cache: "no-store" });
        const data = res.ok
          ? ((await res.json()) as { offers: ActiveOffer[] })
          : null;
        if (!cancelled) setOffers(data?.offers ?? []);
      } catch {
        if (!cancelled) setOffers([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const realCount = offers?.length ?? 0;

  // Infinite Virtual Track: [Clone of Last, ...Real Offers, Clone of First]
  const virtualTrack = React.useMemo(() => {
    if (!offers || realCount === 0) return [];
    if (realCount === 1) return offers;
    return [offers[realCount - 1], ...offers, offers[0]];
  }, [offers, realCount]);

  // Real index mapping for pagination dots (0 to realCount - 1)
  const realIndex = realCount > 0 ? (virtualIndex - 1 + realCount) % realCount : 0;

  const goToNext = useCallback(() => {
    if (!isTransitioning || realCount <= 1) return;
    setIsTransitioning(true);
    setVirtualIndex((prev) => prev + 1);
  }, [isTransitioning, realCount]);

  const goToPrev = useCallback(() => {
    if (!isTransitioning || realCount <= 1) return;
    setIsTransitioning(true);
    setVirtualIndex((prev) => prev - 1);
  }, [isTransitioning, realCount]);

  const goToSlide = (targetRealIdx: number) => {
    if (realCount <= 1) return;
    setIsTransitioning(true);
    setVirtualIndex(targetRealIdx + 1);
  };

  // Seamless jump on clone boundaries
  const handleTransitionEnd = () => {
    if (realCount <= 1) return;

    if (virtualIndex === 0) {
      setIsTransitioning(false);
      setVirtualIndex(realCount);
    } else if (virtualIndex === realCount + 1) {
      setIsTransitioning(false);
      setVirtualIndex(1);
    }
  };

  // Re-enable CSS transitions after silent jump tick
  useEffect(() => {
    if (!isTransitioning) {
      const timeout = setTimeout(() => {
        setIsTransitioning(true);
      }, 50);
      return () => clearTimeout(timeout);
    }
  }, [isTransitioning]);

  // Fast Auto-play timer (slides every 2 seconds)
  useEffect(() => {
    if (realCount <= 1 || isHovered || isDragging) {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setInterval(() => {
      goToNext();
    }, 3000); // Fast timing

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [realCount, isHovered, isDragging, goToNext]);

  // Drag & Swipe Handlers
  const handleDragStart = (clientX: number) => {
    if (realCount <= 1) return;
    setIsDragging(true);
    dragStartXRef.current = clientX;
    setDragOffset(0);
  };

  const handleDragMove = (clientX: number) => {
    if (!isDragging) return;
    const diff = clientX - dragStartXRef.current;
    setDragOffset(diff);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const threshold = 50;
    if (dragOffset < -threshold) {
      goToNext();
    } else if (dragOffset > threshold) {
      goToPrev();
    }
    setDragOffset(0);
  };

  if (offers === null || offers.length === 0) return null;

  return (
    <div className="w-full py-2">
      {/* Main Slider Container */}
      <div
        className="group relative w-full overflow-hidden rounded-3xl bg-[#14151f] border border-white/10 shadow-2xl select-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setIsDragging(false);
          setDragOffset(0);
        }}
        onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
        onTouchMove={(e) => handleDragMove(e.touches[0].clientX)}
        onTouchEnd={handleDragEnd}
        onMouseDown={(e) => handleDragStart(e.clientX)}
        onMouseMove={(e) => handleDragMove(e.clientX)}
        onMouseUp={handleDragEnd}
      >
        {/* Sliding Track */}
        <div
          onTransitionEnd={handleTransitionEnd}
          className={`flex w-full cursor-grab active:cursor-grabbing ${
            isTransitioning && !isDragging
              ? "transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)]"
              : "transition-none"
          }`}
          style={{
            transform: `translateX(calc(-${
              realCount > 1 ? virtualIndex * 100 : 0
            }% + ${dragOffset}px))`,
          }}
        >
          {virtualTrack.map((offer, idx) => {
            const linked = Boolean(offer.menuItemId);
            const content = (
              <>
                <Image
                  src={offer.imageUrl}
                  alt={offer.title}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, 1200px"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  draggable={false}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent" />

                <div className="absolute top-4 left-4 sm:top-6 sm:left-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[var(--accent)]/40">
                    <Tag className="h-3 w-3" />
                    Special Offer
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 flex flex-col justify-end max-w-2xl text-left">
                  <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight drop-shadow-md">
                    {offer.title}
                  </h2>
                  {offer.subtitle && (
                    <p className="mt-1 sm:mt-2 text-xs sm:text-sm font-semibold text-gray-200 leading-relaxed max-w-md">
                      {offer.subtitle}
                    </p>
                  )}

                  {linked && (
                    <div className="mt-4 flex items-center gap-3">
                      <span className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent)] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xl transition-all">
                        <span>View Deal</span>
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  )}
                </div>
              </>
            );

            const cardWrapperClass =
              "w-full shrink-0 relative h-[220px] sm:h-[280px] md:h-[340px] overflow-hidden text-left";

            return linked ? (
              <button
                key={`${offer.id}-track-${idx}`}
                onClick={() =>
                  router.push(`/${slug}/order/item/${offer.menuItemId}`)
                }
                aria-label={`View offer: ${offer.title}`}
                className={`${cardWrapperClass} focus:outline-none`}
              >
                {content}
              </button>
            ) : (
              <div key={`${offer.id}-track-${idx}`} className={cardWrapperClass}>
                {content}
              </div>
            );
          })}
        </div>

        {/* Left Arrow Button */}
        {realCount > 1 && (
          <button
            onClick={goToPrev}
            className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/10 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity shadow-xl z-10"
            aria-label="Previous Offer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* Right Arrow Button */}
        {realCount > 1 && (
          <button
            onClick={goToNext}
            className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/10 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity shadow-xl z-10"
            aria-label="Next Offer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Glassmorphic Floating Pill Pagination Dots */}
        {realCount > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center z-10">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3.5 py-1.5 backdrop-blur-md shadow-2xl">
              {offers.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => goToSlide(idx)}
                  aria-label={`Go to offer slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    realIndex === idx
                      ? "w-6 bg-[var(--accent)] shadow-[0_0_10px_rgba(217,30,43,0.8)]"
                      : "w-2 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}