"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import type { TableSummary } from "@/lib/order-api";
import { formatPrice } from "@/lib/order-api";
import {
  enableAudioOnFirstInteraction,
  playOrderNotificationSound,
} from "@/lib/order-sound";

export interface NewOrderAlert {
  id: string;
  orderId: string;
  orderNumber: number;
  tableNumber: number;
  customerName?: string | null;
  itemsCount: number;
  totalAmount: number;
  createdAt: string;
}

export default function OrderNotificationToast({
  onViewOrder,
}: {
  onViewOrder?: (tableNumber: number, orderId?: string) => void;
}) {
  const { api, user } = useAuth();
  const { t } = useI18n();
  const [alerts, setAlerts] = useState<NewOrderAlert[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const knownOrderIds = useRef<Set<string>>(new Set());
  const initialLoadDone = useRef(false);

  useEffect(() => {
    enableAudioOnFirstInteraction();
  }, []);

  const checkNewOrders = useCallback(async () => {
    if (!user || user.role !== "CLIENT") return;
    try {
      const data = await api<{ tables: TableSummary[] }>("/api/client/tables?all=true");
      if (!data?.tables) return;

      const currentOrderMap = new Map<
        string,
        {
          orderId: string;
          orderNumber: number;
          tableNumber: number;
          customerName?: string | null;
          itemsCount: number;
          totalAmount: number;
          createdAt: string;
          status: string;
        }
      >();

      data.tables.forEach((session) => {
        if (session.orders) {
          session.orders.forEach((order) => {
            const total = order.items.reduce(
              (sum, it) => sum + Number(it.price || 0) * it.quantity,
              0
            );
            const count = order.items.reduce((sum, it) => sum + it.quantity, 0);
            currentOrderMap.set(order.id, {
              orderId: order.id,
              orderNumber: order.orderNumber,
              tableNumber: session.tableNumber,
              customerName: session.customerName,
              itemsCount: count,
              totalAmount: total,
              createdAt: order.createdAt,
              status: order.status,
            });
          });
        }
      });

      if (!initialLoadDone.current) {
        // First load: seed all existing order IDs so we don't alert for past orders
        currentOrderMap.forEach((_, id) => knownOrderIds.current.add(id));
        initialLoadDone.current = true;
        return;
      }

      // Check for newly arrived orders
      const newIncoming: NewOrderAlert[] = [];
      currentOrderMap.forEach((order, id) => {
        if (!knownOrderIds.current.has(id)) {
          knownOrderIds.current.add(id);
          // Only alert for active/received orders
          if (order.status === "RECEIVED" || order.status === "CONFIRMED") {
            newIncoming.push({
              id: `${id}-${Date.now()}`,
              orderId: order.orderId,
              orderNumber: order.orderNumber,
              tableNumber: order.tableNumber,
              customerName: order.customerName,
              itemsCount: order.itemsCount,
              totalAmount: order.totalAmount,
              createdAt: order.createdAt,
            });
          }
        }
      });

      if (newIncoming.length > 0) {
        // Play notification chime!
        if (soundEnabled) {
          playOrderNotificationSound();
        }

        // Add to alert toasts (keep at most 3 visible)
        setAlerts((prev) => [...newIncoming, ...prev].slice(0, 3));
      }
    } catch {
      // ignore polling errors
    }
  }, [api, soundEnabled, user]);

  useEffect(() => {
    const timer = setInterval(checkNewOrders, 3500);
    const initial = setTimeout(checkNewOrders, 500);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, [checkNewOrders]);

  const dismissAlert = (alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  const handleTestSound = () => {
    playOrderNotificationSound();
  };

  if (alerts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none animate-in slide-in-from-bottom-5 duration-300">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="pointer-events-auto rounded-2xl border-2 border-emerald-500 bg-white dark:bg-slate-900 p-4 shadow-2xl shadow-emerald-500/20 text-foreground transition-all duration-200 hover:scale-[1.02]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                <Bell size={20} className="animate-bounce" />
                <span className="absolute -top-1 -right-1 flex size-3.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex size-3.5 rounded-full bg-rose-500" />
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-extrabold text-sm text-foreground tracking-tight">
                    {t("New Order Received!")}
                  </h4>
                  <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.2 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    {t("Table {num}", { num: alert.tableNumber })}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("Round #{n} • {count} items •", {
                    n: alert.orderNumber,
                    count: alert.itemsCount,
                  })}{" "}
                  <span className="font-bold text-foreground">
                    {formatPrice(alert.totalAmount)}
                  </span>
                </p>
                {alert.customerName && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {t("Guest:")}{" "}
                    <span className="font-medium text-foreground">{alert.customerName}</span>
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
                  <Volume2 size={14} className="text-emerald-600" />
                  <span>{t("Sound on")}</span>
                </>
              ) : (
                <>
                  <VolumeX size={14} className="text-rose-500" />
                  <span>{t("Sound muted")}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                dismissAlert(alert.id);
                if (onViewOrder) {
                  onViewOrder(alert.tableNumber, alert.orderId);
                }
              }}
              className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
            >
              <span>{t("View Order")}</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
