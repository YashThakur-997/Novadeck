"use client";

import { useRouter } from "next/navigation";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Loader2,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import type { Restaurant } from "@/lib/api";
import {
  createOrJoinSession,
  fetchTableAvailability,
  releaseTableSession,
  switchTableSession,
  type TableAvailability,
} from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import {
  BambooBackgroundSvg,
  ChineseHubLogo,
} from "./chinese-hub-brand";
import OrderMenu from "./order-menu";

const DEFAULT_ACCENT = "#d91e2b";

export default function OrderEntry({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber, setSession, clearSession } =
    useOrder();
  const [avail, setAvail] = useState<TableAvailability | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [step, setStep] = useState<"splash" | "browse" | "select_table">("splash");
  const [selectedTable, setSelectedTable] = useState<number | null>(null);

  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;
  const resuming = hydrated && !!sessionId;

  useEffect(() => {
    if (step !== "splash" || resuming) return;
    const timer = window.setTimeout(() => setStep("browse"), 600);
    return () => window.clearTimeout(timer);
  }, [resuming, step]);

  const load = useCallback(async () => {
    try {
      const data = await fetchTableAvailability(slug);
      setAvail(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load table availability"
      );
    }
  }, [slug]);

  // Only fetch/poll table availability when the picker is visible. This also
  // covers resuming sessions (step stays "splash", but the picker is shown),
  // so returning customers never get stuck on the loading spinner.
  const showTablePicker = step === "select_table" || resuming;
  useEffect(() => {
    if (!showTablePicker) return;
    const initial = setTimeout(() => void load(), 0);
    const timer = setInterval(load, 8000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [load, showTablePicker]);

  const handleTableSelect = async (tableNum: number) => {
    if (busy !== null) return;
    setSelectedTable(tableNum);
    setBusy(tableNum);
    setError(null);
    try {
      let session;
      if (sessionId) {
        session = await switchTableSession(slug, sessionId, tableNum);
      } else {
        session = await createOrJoinSession(slug, tableNum);
      }
      setSession(session.id, session.tableNumber);
      router.replace(`/${slug}/order/menu`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start your session"
      );
      setBusy(null);
      setSelectedTable(null);
      load();
    }
  };

  const handleSwitchTableClick = async () => {
    if (sessionId) {
      try {
        await releaseTableSession(slug, sessionId);
      } catch {
        // ignore
      }
    }
    clearSession();
    load();
  };

  if (step === "splash" && !resuming) {
    return (
      <div
        className="min-h-dvh w-full flex justify-center bg-black text-stone-100 selection:bg-red-500/30"
        style={{ "--accent": accent } as CSSProperties}
      >
        <div className="w-full max-w-md min-h-dvh relative flex flex-col justify-between overflow-hidden">
          <Image
            src="/chinese-hub-bg.jpg"
            alt="Chinese Hub 04 - Your Flavour Haven"
            fill
            priority
            unoptimized
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/80 pointer-events-none" />

          <div className="flex-1" />

          <div className="relative z-10 px-5 pb-16 sm:pb-20 flex flex-col gap-3.5 items-center">
            <p
              className="text-xl sm:text-2xl font-normal text-stone-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] leading-tight -rotate-2 select-none"
              style={{
                fontFamily: "var(--font-caveat), 'Caveat', cursive, sans-serif",
              }}
            >
              Good Food Brings People Together ❤️
            </p>

            {/* <button
              onClick={() => setStep("browse")}
              className="flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#e52433] via-[#d91e2b] to-[#b91c1c] py-4 text-base font-bold text-white shadow-2xl shadow-red-950/80 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Start Ordering</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </button> */}
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // SCREEN 1: BROWSE-ONLY MENU (see menu & suggest dishes, no cart)
  // ─────────────────────────────────────────────────────────────
  if (step === "browse" && !resuming) {
    return (
      <OrderMenu
        restaurant={restaurant}
        browseOnly
        onContinue={() => setStep("select_table")}
      />
    );
  }

  // ─────────────────────────────────────────────────────────────
  // SCREEN 2: TABLE SELECTION (Light Cream Parchment Aesthetic)
  // ─────────────────────────────────────────────────────────────
  const totalTablesCount = Math.max(9, avail?.tableCount || restaurant.tableCount || 9);
  const tableNumbers = Array.from({ length: totalTablesCount }, (_, i) => i + 1);

  return (
    <div
      className="min-h-dvh w-full flex justify-center bg-[#f5efe6] text-stone-900 selection:bg-red-500/30"
      style={{ "--accent": accent } as CSSProperties}
    >
      <div className="w-full max-w-md min-h-dvh relative flex flex-col justify-between p-5 bg-[#faf6ef] border-x border-stone-200/80 shadow-2xl overflow-hidden">
        {/* Subtle bamboo background decoration matching Screen 2 */}
        <BambooBackgroundSvg className="absolute -top-6 -left-6 w-36 h-44 z-0 pointer-events-none" />
        {/* Top Header with Back button and Brand */}
        <div>
          <div className="flex items-center justify-between">
            <button
              onClick={() => setStep("browse")}
              aria-label="Back to menu"
              className="flex size-9 items-center justify-center rounded-xl bg-stone-200/70 text-stone-800 hover:bg-stone-300 transition-all active:scale-95"
            >
              <ArrowLeft size={18} strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={() =>
                alert("Click on your table number to start dining and ordering.")
              }
              className="flex size-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-200 transition-colors"
              title="Help"
            >
              <HelpCircle size={18} />
            </button>
          </div>

          {/* Chinese Hub 04 Logo */}
          <div className="mt-2">
            <ChineseHubLogo variant="light" size="normal" />
          </div>

          {/* Title and Subtitle */}
          <div className="mt-5 text-center">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-stone-900">
              Select Your Table
            </h1>
            <p className="mt-1 text-xs text-stone-600">
              Choose your table to view menu and place your order
            </p>
          </div>

          {/* Active Session Alert if resuming */}
          {resuming && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50/80 p-4 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[#d91e2b]" />
                <p className="text-sm font-bold text-stone-900">
                  Active Dining Session
                </p>
              </div>
              <p className="mt-1 text-xs text-stone-700">
                You are currently seated at{" "}
                <span className="font-extrabold text-[#d91e2b]">
                  Table {tableNumber}
                </span>
                .
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => router.replace(`/${slug}/order/menu`)}
                  className="flex-1 rounded-xl bg-[#d91e2b] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#b91c1c] active:scale-[0.99] transition-all"
                >
                  Continue Ordering
                </button>
                <button
                  onClick={handleSwitchTableClick}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 active:scale-95 transition-all"
                >
                  Switch Table
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-center text-xs font-semibold text-red-600">
              {error}
            </div>
          )}

          {/* Table Grid (3x3 matching Screen 2) */}
          <div className="mt-6">
            {!avail ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <Loader2 size={22} className="animate-spin text-[#d91e2b]" />
                <p className="text-xs text-stone-500 font-medium">
                  Loading tables…
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {tableNumbers.map((tableNum) => {
                  const isAvailable = avail.available.includes(tableNum);
                  const isOccupied = avail.occupied.includes(tableNum);
                  const isCurrent = tableNumber === tableNum || selectedTable === tableNum;
                  const isLoading = busy === tableNum;

                  return (
                    <button
                      key={tableNum}
                      type="button"
                      disabled={busy !== null || isOccupied}
                      onClick={() => handleTableSelect(tableNum)}
                      className={`group relative flex flex-col items-center justify-center rounded-2xl p-4 gap-2 min-h-[96px] transition-all duration-150 focus:outline-none ${
                        isCurrent
                          ? "bg-[#d91e2b] text-white shadow-lg shadow-red-900/30 scale-[1.02]"
                          : isOccupied
                          ? "bg-stone-200/50 text-stone-400 border border-stone-300/40 cursor-not-allowed opacity-60"
                          : "bg-white text-stone-800 border border-stone-200 hover:border-[#d91e2b]/50 hover:shadow-md active:scale-95 shadow-xs"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2
                          size={24}
                          className="animate-spin text-white"
                        />
                      ) : (
                        <Armchair
                          size={24}
                          strokeWidth={1.75}
                          className={
                            isCurrent
                              ? "text-white"
                              : isOccupied
                              ? "text-stone-400"
                              : "text-stone-700 group-hover:text-[#d91e2b] transition-colors"
                          }
                        />
                      )}
                      <span
                        className={`text-xs sm:text-sm font-extrabold ${
                          isCurrent ? "text-white" : "text-stone-800"
                        }`}
                      >
                        Table {tableNum}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Artwork: "Let's Eat!" + Noodle Bowl + Footer */}
        <div className="mt-8 pt-4 border-t border-stone-200/80 text-center">
          <div className="flex items-center justify-center gap-3">
            <span
              className="text-2xl font-normal text-stone-800 italic"
              style={{
                fontFamily: "'Caveat', 'Playfair Display', cursive, sans-serif",
              }}
            >
              Let&apos;s Eat! ✨
            </span>
            <div className="relative size-12 overflow-hidden rounded-full shadow-sm">
              <Image
                src="https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=120&q=80"
                alt="Noodle bowl"
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          </div>

          <p className="mt-3 text-[10px] font-bold tracking-widest uppercase text-stone-500">
            GOOD FOOD • HAPPIER PEOPLE
          </p>
        </div>
      </div>
    </div>
  );
}