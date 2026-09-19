"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, BellRing, Check, Loader2, MapPin, X } from "lucide-react";
import { callWaiter, readCustomerSession } from "@/lib/waiter-api";
import { cn } from "@/lib/utils";
import { WaiterIcon } from "../order/chinese-hub-brand";

const DEFAULT_ACCENT = "#16a34a";
const COOLDOWN_SECONDS = 30;

interface WaiterBellProps {
  slug: string;
  tableCount: number;
  accent?: string;
}

export default function WaiterBell({
  slug,
  tableCount,
  accent = DEFAULT_ACCENT,
}: WaiterBellProps) {
  const [detectedTable, setDetectedTable] = useState<number | null>(null);
  const [detectedSessionId, setDetectedSessionId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "ringing" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [lastRungTable, setLastRungTable] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      const session = readCustomerSession(slug);
      if (cancelled) return;
      if (session) {
        setDetectedTable(session.tableNumber);
        setDetectedSessionId(session.sessionId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const openSheet = () => {
    if (cooldown > 0) return;
    setSelectedTable(detectedTable);
    setNote("");
    setStatus("idle");
    setError(null);
    setSheetOpen(true);
  };

  const handleRing = async () => {
    if (!selectedTable) {
      setError("Please pick your table number");
      return;
    }
    setStatus("ringing");
    setError(null);
    try {
      await callWaiter(slug, {
        tableNumber: selectedTable,
        sessionId: selectedTable === detectedTable ? detectedSessionId : null,
        note: note || null,
      });
      setStatus("success");
      setLastRungTable(selectedTable);
      setCooldown(COOLDOWN_SECONDS);
      setTimeout(() => setSheetOpen(false), 900);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not ring the waiter");
    }
  };

  const tableOptions = useMemo(
    () => Array.from({ length: Math.max(1, tableCount) }, (_, i) => i + 1),
    [tableCount]
  );

  return (
    <>
      {/* Floating Waiter Bell */}
      <div className="fixed bottom-28 inset-x-0 z-40 flex justify-center pointer-events-none">
        <div className="pointer-events-auto relative flex w-full max-w-md justify-end pr-4">
          <button
            type="button"
            onClick={openSheet}
            disabled={cooldown > 0}
            aria-label={cooldown > 0 ? `Waiter called. ${cooldown}s` : "Call the waiter"}
            className="flex size-14 items-center justify-center rounded-full text-white shadow-xl transition-all active:scale-95 disabled:opacity-90"
            style={{
              background: accent,
              boxShadow: `0 10px 25px -5px ${accent}99`,
            }}
          >
            {cooldown > 0 ? (
              <span className="flex flex-col items-center justify-center leading-none">
                <Check size={20} strokeWidth={3} />
                <span className="mt-0.5 text-[9px] font-black">{cooldown}s</span>
              </span>
            ) : (
              <Bell size={24} strokeWidth={2.2} />
            )}
          </button>

          {/* Success chip */}
          {cooldown > 0 && lastRungTable && (
            <div className="absolute bottom-16 right-4 animate-in slide-in-from-bottom-2 fade-in duration-200">
              <div className="flex items-center gap-1.5 rounded-full bg-foreground text-background py-1.5 pl-2.5 pr-3 text-[11px] font-bold shadow-lg">
                <BellRing size={13} className="shrink-0" style={{ color: accent }} />
                Waiter on the way · Table {lastRungTable}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={() => setSheetOpen(false)}>
          <div
            className="w-full max-w-md rounded-t-3xl border-t border-border bg-background p-5 pb-9 shadow-2xl animate-in slide-in-from-bottom-6 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted-foreground/30" />

            <div className="flex items-center gap-3">
              {status === "success" ? (
                <div className="flex size-11 items-center justify-center rounded-2xl text-white shadow-md shrink-0" style={{ background: accent }}>
                  <Check size={22} strokeWidth={3} />
                </div>
              ) : (
                <WaiterIcon className="size-12 rounded-full shadow-md shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold tracking-tight text-foreground">
                  Call the Waiter
                </h3>
                <p className="text-xs text-muted-foreground">
                  Let the staff know you need help at your table.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {detectedTable && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <MapPin size={14} className="shrink-0" />
                We detected your table from your ordering session — Table {detectedTable}.
                Change it below if needed.
              </div>
            )}

            <div className="mt-4">
              <label className="text-xs font-bold text-muted-foreground block mb-2">
                Your Table Number
              </label>
              <div className="relative">
                <select
                  value={selectedTable || ""}
                  onChange={(e) => setSelectedTable(Number(e.target.value))}
                  className="w-full appearance-none rounded-xl border border-border bg-background px-3 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="" disabled>Select your table...</option>
                  {tableOptions.map((num) => (
                    <option key={num} value={num}>
                      Table {num}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-bold text-muted-foreground block mb-1.5">
                Anything specific? <span className="font-medium text-muted-foreground/70">(optional)</span>
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Need water, ask for bill"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                {error}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={status === "ringing"}
                onClick={() => setSheetOpen(false)}
                className="flex-1 rounded-xl border border-border py-3 text-xs font-bold text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={status === "ringing" || !selectedTable}
                onClick={handleRing}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-extrabold text-white shadow-sm transition-all active:scale-95 disabled:opacity-60"
                style={{ background: accent }}
              >
                {status === "ringing" ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Ringing…
                  </>
                ) : status === "success" ? (
                  <>
                    <Check size={15} strokeWidth={3} />
                    Waiter Called
                  </>
                ) : (
                  <>
                    <BellRing size={15} />
                    Ring Bell
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}