"use client";

import { useRouter } from "next/navigation";
import { Armchair, Loader2, RefreshCw, UtensilsCrossed } from "lucide-react";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import type { Restaurant } from "@/lib/api";
import {
  createOrJoinSession,
  fetchTableAvailability,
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
  const [busyTable, setBusyTable] = useState<number | null>(null);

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

  const start = async (table: number) => {
    setBusyTable(table);
    setError(null);
    try {
      const session = await createOrJoinSession(slug, table);
      setSession(session.id, session.tableNumber);
      router.replace(`/${slug}/order/menu`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start your session"
      );
      setBusyTable(null);
      load();
    }
  };

  return (
    <div
      className="flex min-h-dvh flex-col bg-background"
      style={{ "--accent": accent } as CSSProperties}
    >
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col px-5 pt-12">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg">
          <UtensilsCrossed size={22} />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          {restaurant.name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Where are you sitting? Pick your table to view the menu and order.
        </p>

        {resuming && (
          <div className="mt-6 rounded-2xl border border-border bg-muted/40 p-4">
            <p className="text-sm font-semibold">Welcome back!</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              You have an active session at{" "}
              <span className="font-semibold text-foreground">
                Table {tableNumber}
              </span>
              .
            </p>
            <button
              onClick={() => router.replace(`/${slug}/order/menu`)}
              className="mt-3 flex w-full items-center justify-center rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Continue ordering
            </button>
            <button
              onClick={clearSession}
              className="mt-2 w-full rounded-xl py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Start with a different table
            </button>
          </div>
        )}

        {!resuming && (
          <div className="mt-6">
            {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

            {avail === null ? (
              <div className="grid grid-cols-3 gap-2.5">
                {Array.from({ length: 12 }, (_, i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-2xl border border-border bg-muted/60"
                  />
                ))}
              </div>
            ) : avail.available.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-border py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                  <Armchair size={20} className="text-muted-foreground" />
                </span>
                <p className="mt-3 font-semibold">All tables are occupied</p>
                <p className="mt-1 px-6 text-sm text-muted-foreground">
                  We will show them here as soon as a seat frees up.
                </p>
                <button
                  onClick={load}
                  className="mt-4 flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <RefreshCw size={14} />
                  Check again
                </button>
              </div>
            ) : (
              <>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Pick a free table
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {Array.from(
                    { length: avail.tableCount },
                    (_, i) => i + 1
                  ).map((n) => {
                    const isFree = avail.tables[n - 1]?.available;
                    if (!isFree) return null;
                    const isBusy = busyTable === n;
                    return (
                      <button
                        key={n}
                        onClick={() => start(n)}
                        disabled={busyTable !== null}
                        className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-background text-sm font-semibold shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-md disabled:pointer-events-none disabled:opacity-40"
                      >
                        {isBusy ? (
                          <Loader2 size={20} className="animate-spin" />
                        ) : (
                          <Armchair size={20} className="text-[var(--accent)]" />
                        )}
                        <span>Table {n}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Occupied tables are hidden until the guests leave.
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}