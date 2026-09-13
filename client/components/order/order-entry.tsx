"use client";

import { useRouter } from "next/navigation";
import {
  Armchair,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
  Utensils,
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

const DEFAULT_ACCENT = "#16a34a";

export default function OrderEntry({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber, setSession, clearSession } =
    useOrder();
  const [avail, setAvail] = useState<TableAvailability | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null); // stores the table being joined

  const accent = restaurant.themeConfig?.primaryColor ?? DEFAULT_ACCENT;
  const resuming = hydrated && !!sessionId;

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

  useEffect(() => {
    const initial = setTimeout(() => void load(), 0);
    const timer = setInterval(load, 8000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [load]);

  const handleTableSelect = async (tableNum: number) => {
    if (busy !== null) return;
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

  return (
    <div
      className="flex min-h-dvh flex-col bg-[#f8faf9] dark:bg-background text-foreground font-sans selection:bg-emerald-500/20"
      style={{ "--accent": accent } as CSSProperties}
    >
      {/* Top Header with Brand */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Utensils size={18} />
            </div>
            <div>
              <div className="flex items-center gap-1">
                <span className="font-extrabold text-base tracking-tight text-foreground">
                  Menu<span className="text-emerald-600">Flow</span>
                </span>
              </div>
              <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 tracking-wide uppercase">
                Scan • Order • Enjoy
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => alert("Scan table QR code or click a table card to order food.")}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted transition-colors"
            title="Help"
          >
            <HelpCircle size={18} />
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4 pb-8">
        {/* Hero Ambiance Photo Card */}
        <div className="relative h-44 w-full overflow-hidden rounded-2xl shadow-md border border-black/5">
          <Image
            src={
              restaurant.imageUrl ||
              "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80"
            }
            alt="Dining ambiance"
            fill
            priority
            unoptimized
            className="object-cover brightness-[0.75]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-md px-3 py-0.5 text-xs font-medium text-emerald-200 mb-2">
              <Sparkles size={12} />
              {restaurant.name}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight drop-shadow-md">
              Good Food
              <br />
              Brings People Together
            </h2>
          </div>
        </div>

        {/* Resuming Session Banner if active */}
        {resuming && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/20 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-emerald-600" />
              <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                Active Table Session
              </p>
            </div>
            <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
              You are currently seated at{" "}
              <span className="font-bold text-foreground">Table {tableNumber}</span>.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => router.replace(`/${slug}/order/menu`)}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.99]"
              >
                Continue Ordering
              </button>
              <button
                onClick={handleSwitchTableClick}
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted active:scale-95 transition-all"
              >
                Switch Table
              </button>
            </div>
          </div>
        )}

        {/* Table Card Grid — matching reference image */}
        <div className="mt-5 rounded-2xl border border-border bg-background p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-4 text-center">
            Pick a Free Table
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-destructive/10 px-3 py-2 text-center text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          {!avail ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <Loader2 size={22} className="animate-spin text-emerald-600" />
              <p className="text-xs text-muted-foreground">Loading tables…</p>
            </div>
          ) : avail.available.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
              <Armchair size={32} className="text-muted-foreground/40" />
              <p className="text-sm font-semibold text-muted-foreground">All tables are currently occupied</p>
              <p className="text-xs text-muted-foreground">Please wait or ask our staff for assistance.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {avail.available.map((tableNum) => {
                const isLoading = busy === tableNum;
                return (
                  <button
                    key={tableNum}
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleTableSelect(tableNum)}
                    className="group flex flex-col items-center justify-center rounded-2xl border-2 border-emerald-200 bg-white dark:bg-background hover:border-emerald-500 hover:shadow-md active:scale-[0.97] transition-all duration-150 p-4 gap-2 min-h-[90px] disabled:pointer-events-none disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    style={{
                      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                    }}
                  >
                    {isLoading ? (
                      <Loader2 size={22} className="animate-spin text-emerald-600" />
                    ) : (
                      <Armchair size={22} className="text-emerald-600 group-hover:scale-110 transition-transform" />
                    )}
                    <span className="text-sm font-bold text-slate-800 dark:text-foreground">
                      Table {tableNum}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {avail && (
            <p className="mt-4 text-center text-[11px] text-emerald-700/80 dark:text-emerald-400/70 italic">
              Occupied tables are hidden until the guests leave.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}