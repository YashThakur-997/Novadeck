"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface ActiveOffer {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  menuItemId: string | null;
}

export default function OfferMarquee({ slug }: { slug: string }) {
  const router = useRouter();
  const [offers, setOffers] = useState<ActiveOffer[] | null>(null);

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

  // Only render when the restaurant actually has active offers
  if (offers === null || offers.length === 0) return null;

  // Two identical copies so the -50% translate loop is seamless
  const track = [...offers, ...offers];

  return (
    <div className="group relative -mx-4 overflow-hidden py-2">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {track.map((offer, idx) => {
          const linked = Boolean(offer.menuItemId);
          const content = (
            <>
              <Image
                src={offer.imageUrl}
                alt={offer.title}
                fill
                unoptimized
                sizes="256px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pb-2.5 pt-10 text-left">
                <span className="block text-sm font-black text-white leading-tight">
                  {offer.title}
                </span>
                {offer.subtitle && (
                  <span className="mt-0.5 block text-[11px] font-semibold text-white/80 leading-snug">
                    {offer.subtitle}
                  </span>
                )}
                {linked && (
                  <span className="mt-1.5 inline-block rounded-full bg-[#d91e2b] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
                    View deal
                  </span>
                )}
              </span>
            </>
          );

          const cls =
            "relative mx-3 h-40 w-56 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#16161c] shadow-md sm:h-44 sm:w-64";

          return linked ? (
            <button
              key={`${offer.id}-${idx}`}
              onClick={() => router.push(`/${slug}/order/item/${offer.menuItemId}`)}
              aria-label={`View offer: ${offer.title}`}
              className={`${cls} active:scale-95 transition-all`}
            >
              {content}
            </button>
          ) : (
            <div
              key={`${offer.id}-${idx}`}
              aria-label={offer.title}
              className={cls}
            >
              {content}
            </div>
          );
        })}
      </div>

      {/* Edge fade masks */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#111115] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#111115] to-transparent" />
    </div>
  );
}