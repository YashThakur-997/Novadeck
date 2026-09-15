"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Check, ChevronRight, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import type { WaiterCall } from "@/lib/waiter-api";
import {
  enableAudioOnFirstInteraction,
  playWaiterCallSound,
} from "@/lib/order-sound";

export interface NewWaiterCallAlert {
  id: string;
  callId: string;
  tableNumber: number;
  note: string | null;
  createdAt: string;
}

const LAST_SEEN_STORAGE_KEY = "novadeck_waiter_calls_last_seen";

function readLastSeen(restaurantId: string): string {
  try {
    const raw = localStorage.getItem(LAST_SEEN_STORAGE_KEY);
    if (!raw) return "";
    const map = JSON.parse(raw) as Record<string, string>;
    return map[restaurantId] || "";
  } catch {
    return "";
  }
}

function writeLastSeen(restaurantId: string, iso: string) {
  try {
    const raw = localStorage.getItem(LAST_SEEN_STORAGE_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, string>;
    map[restaurantId] = iso;
    localStorage.setItem(LAST_SEEN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage failures
  }
}

export default function WaiterCallToast({
  onViewTable,
}: {
  onViewTable?: (tableNumber: number) => void;
}) {
  const { api, user } = useAuth();
  const { t } = useI18n();
  const [alerts, setAlerts] = useState<NewWaiterCallAlert[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const knownCallIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    enableAudioOnFirstInteraction();
  }, []);

  const checkWaiterCalls = useCallback(async () => {
    if (!user || user.role !== "CLIENT" || !user.restaurantId) return;
    try {
      const data = await api<{ waiterCalls: WaiterCall[] }>(
        "/api/client/waiter-calls"
      );
      const calls = data?.waiterCalls ?? [];

      // Track the newest call we've already alerted on so calls made while
      // the dashboard was closed or reloaded still notify exactly once.
      let lastSeen = readLastSeen(user.restaurantId);
      const newIncoming: NewWaiterCallAlert[] = [];

      for (const call of calls) {
        if (call.status !== "PENDING") continue;
        const createdAt = call.createdAt || call.updatedAt || "";
        if (createdAt > lastSeen && !knownCallIds.current.has(call.id)) {
          knownCallIds.current.add(call.id);
          newIncoming.push({
            id: `${call.id}-${Date.now()}`,
            callId: call.id,
            tableNumber: call.tableNumber,
            note: call.note,
            createdAt,
          });
        }
        if (createdAt > lastSeen) lastSeen = createdAt;
      }

      if (lastSeen) writeLastSeen(user.restaurantId, lastSeen);

      if (newIncoming.length > 0) {
        if (soundEnabled) {
          playWaiterCallSound();
        }
        setAlerts((prev) => [...newIncoming, ...prev].slice(0, 3));
      }
    } catch {
      // ignore polling errors
    }
  }, [api, soundEnabled, user]);

  useEffect(() => {
    const timer = setInterval(checkWaiterCalls, 3500);
    const initial = setTimeout(checkWaiterCalls, 500);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, [checkWaiterCalls]);

  const handleAcknowledge = async (alertId: string, callId: string) => {
    // Remove immediately for snappy UX; the server stays idempotent.
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    try {
      await api(`/api/client/waiter-calls/${callId}/acknowledge`, {
        method: "POST",
      });
    } catch {
      // a failed ack stays hidden to avoid nagging; it can be seen again
      // on a full page reload if still pending
      knownCallIds.current.delete(callId);
    }
  };

  const dismissAlert = (alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  if (alerts.length === 0) return null;

  return (
    <div className="fixed bottom-24 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none animate-in slide-in-from-bottom-5 duration-300">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="pointer-events-auto rounded-2xl border-2 border-amber-400 bg-white dark:bg-slate-900 p-4 shadow-2xl shadow-amber-500/20 text-foreground transition-all duration-200 hover:scale-[1.02]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <BellRing size={20} className="animate-bounce" />
                <span className="absolute -top-1 -right-1 flex size-3.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex size-3.5 rounded-full bg-rose-500" />
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-extrabold text-sm text-foreground tracking-tight">
                    {t("Waiter Request!")}
                  </h4>
                  <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 px-2 py-0.2 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                    {t("Table {num}", { num: alert.tableNumber })}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("A guest has rung the bell at this table")}
                </p>
                {alert.note && (
                  <p className="mt-1 rounded-lg bg-muted px-2 py-1 text-[11px] font-semibold text-foreground">
                    &ldquo;{alert.note}&rdquo;
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={() => dismissAlert(alert.id)}
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title={t("Dismiss")}
            >
              <X size={15} />
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
              title={soundEnabled ? t("Mute notification sound") : t("Enable notification sound")}
            >
              {soundEnabled ? (
                <>
                  <Volume2 size={14} className="text-amber-600" />
                  <span>{t("Sound on")}</span>
                </>
              ) : (
                <>
                  <VolumeX size={14} className="text-rose-500" />
                  <span>{t("Sound muted")}</span>
                </>
              )}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleAcknowledge(alert.id, alert.callId)}
                className="flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-600 active:scale-95 transition-all"
              >
                <Check size={13} strokeWidth={3} />
                <span>{t("Done")}</span>
              </button>

              {onViewTable && (
                <button
                  type="button"
                  onClick={() => {
                    dismissAlert(alert.id);
                    onViewTable(alert.tableNumber);
                  }}
                  className="flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-bold text-white dark:text-slate-900 shadow-sm hover:opacity-90 active:scale-95 transition-all"
                >
                  <span>{t("View Table")}</span>
                  <ChevronRight size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}