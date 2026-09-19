"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Check, Loader2, MapPin, RefreshCw, X } from "lucide-react";
import type { Restaurant } from "@/lib/api";
import {
  createOrJoinSession,
  fetchTableAvailability,
  type TableSession,
} from "@/lib/order-api";

interface TablePickerSheetProps {
  open: boolean;
  onClose: () => void;
  restaurant: Restaurant;
  onSessionReady: (session: TableSession) => void;
  accent?: string;
}

export default function TablePickerSheet({
  open,
  onClose,
  restaurant,
  onSessionReady,
  accent = "#d91e2b",
}: TablePickerSheetProps) {
  const [tables, setTables] = useState<{ number: number; available: boolean }[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchTableAvailability(restaurant.slug);
        if (cancelled) return;
        setTables(data.tables);
        setSelected(data.tables.find((t) => t.available)?.number ?? null);
      } catch {
        if (cancelled) return;
        setTables([]);
        setSelected(null);
        setError("Could not load table availability. Please try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, restaurant.slug]);

  const refresh = () => {
    setError(null);
    setLoading(true);
    fetchTableAvailability(restaurant.slug)
      .then((data) => {
        setTables(data.tables);
        setSelected((cur) =>
          cur && data.tables.some((t) => t.number === cur && t.available)
            ? cur
            : (data.tables.find((t) => t.available)?.number ?? null)
        );
      })
      .catch(() => {
        setTables([]);
        setError("Could not load table availability. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  const confirm = async () => {
    if (selected == null || busy) return;
    setBusy(true);
    setError(null);
    try {
      const session = await createOrJoinSession(restaurant.slug, selected, {
        rejectIfOccupied: true,
      });
      onSessionReady(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reserve this table. Please try another one."
      );
      setSelected((cur) =>
        cur && tables.some((t) => t.number === cur && t.available) ? cur : null
      );
      setBusy(false);
    }
  };

  if (!open) return null;

  const fetchPending = loading || (tables.length === 0 && !error);
  const occupiedCount = tables.filter((t) => !t.available).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ "--accent": accent } as CSSProperties}
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={busy ? undefined : onClose}
      />

      <div className="relative w-full max-w-md rounded-t-3xl bg-[#111115] border-t border-white/10 px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl animate-in slide-in-from-bottom duration-300">
        {/* Grab handle */}
        <div className="mx-auto h-1.5 w-10 rounded-full bg-white/15" />

        <div className="mt-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-stone-100">
              <MapPin size={17} className="text-[var(--accent)]" />
              {restaurant.name}
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              Pick your table to continue
            </p>
          </div>
          <button
            onClick={busy ? undefined : onClose}
            aria-label="Close"
            className="flex size-8 items-center justify-center rounded-full bg-white/10 text-stone-300 hover:bg-white/15 active:scale-95 transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* Availability */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
              {fetchPending
                ? "Checking tables..."
                : `${tables.length - occupiedCount} free · ${occupiedCount} occupied`}
            </p>
            <button
              onClick={refresh}
              disabled={loading || busy}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--accent)] hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {fetchPending ? (
            <div className="mt-4 flex items-center justify-center py-8 text-stone-500">
              <Loader2 size={20} className="animate-spin" />
            </div>
          ) : tables.length === 0 ? (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-stone-400">
              No tables available right now.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {tables.map((t) => {
                const isSel = selected === t.number;
                return (
                  <button
                    key={t.number}
                    disabled={!t.available || busy}
                    onClick={() => setSelected(t.number)}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border py-3.5 text-sm font-black transition-all ${
                      t.available
                        ? isSel
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-lg shadow-red-950/50"
                          : "border-white/10 bg-white/5 text-stone-100 hover:border-white/25 hover:bg-white/10 active:scale-95"
                        : "border-white/5 bg-white/[0.02] text-stone-600 cursor-not-allowed"
                    }`}
                  >
                    {isSel && !t.available ? null : isSel ? (
                      <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-white/25">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    ) : null}
                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                      Table
                    </span>
                    <span className="text-lg leading-tight">{t.number}</span>
                    {!t.available && (
                      <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-red-400/90">
                        Occupied
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-300">
            {error}
          </p>
        )}

        <button
          onClick={confirm}
          disabled={selected == null || busy || loading}
          className={`mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-black text-white shadow-xl transition-all active:scale-[0.97] ${
            busy
              ? "cursor-wait bg-[var(--accent)]"
              : "bg-[var(--accent)] hover:bg-[var(--accent)] shadow-red-900/30"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {busy ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Reserving table… placing your order
            </>
          ) : (
            <>
              <Check size={17} strokeWidth={3} />
              {selected != null
                ? `Select Table ${selected} & Order`
                : "Select a table"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}