"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Armchair,
  CheckCircle2,
  ChefHat,
  Clock,
  Filter,
  Flame,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Utensils,
  Volume2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { OrderStatus, OrderType, TableSummary } from "@/lib/order-api";
import { formatPrice, ORDER_TYPE_LABEL } from "@/lib/order-api";
import { playOrderNotificationSound } from "@/lib/order-sound";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

type OrdersTab = "LIVE" | "TODAY" | "HISTORY";

interface FlatOrder {
  orderId: string;
  orderNumber: number;
  sessionId: string;
  tableNumber: number;
  customerName: string | null;
  orderType: OrderType;
  status: OrderStatus;
  createdAt: string;
  note: string | null;
  items: {
    id: string;
    name: string;
    price: string;
    quantity: number;
  }[];
  sessionStatus: "OPEN" | "CLOSED";
  totalAmount: number;
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  RECEIVED: {
    label: "Received",
    bg: "bg-blue-50 dark:bg-blue-950/40",
    text: "text-blue-700 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-800",
  },
  CONFIRMED: {
    label: "Confirmed",
    bg: "bg-indigo-50 dark:bg-indigo-950/40",
    text: "text-indigo-700 dark:text-indigo-400",
    border: "border-indigo-200 dark:border-indigo-800",
  },
  PREPARING: {
    label: "Preparing",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-800",
  },
  READY: {
    label: "Ready to Serve",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    text: "text-emerald-700 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-800",
  },
  SERVED: {
    label: "Served",
    bg: "bg-slate-100 dark:bg-muted",
    text: "text-slate-600 dark:text-slate-400",
    border: "border-slate-200 dark:border-border",
  },
  REJECTED: {
    label: "Rejected",
    bg: "bg-rose-50 dark:bg-rose-950/40",
    text: "text-rose-700 dark:text-rose-400",
    border: "border-rose-200 dark:border-rose-800",
  },
};

export default function OrdersPanel() {
  const { t } = useI18n();
  const { api } = useAuth();
  const [activeTab, setActiveTab] = useState<OrdersTab>("LIVE");
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [error, setError] = useState<string | null>(null);

  // Live copy of tables for the auto-advance timer so it always checks the
  // latest status instead of a stale closure.
  const tablesRef = useRef<TableSummary[] | null>(null);
  tablesRef.current = tables;
  const confirmTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const timers = confirmTimersRef.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const data = await api<{ tables: TableSummary[] }>("/api/client/tables?all=true");
      setTables(data.tables);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to load orders"));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Flatten all orders with session details attached
  const allFlatOrders: FlatOrder[] = useMemo(() => {
    if (!tables) return [];
    const list: FlatOrder[] = [];

    tables.forEach((session) => {
      if (session.orders) {
        session.orders.forEach((order) => {
          const totalAmount = order.items.reduce((sum, it) => {
            const p = parseFloat(it.price || "0");
            return sum + (isNaN(p) ? 0 : p * it.quantity);
          }, 0);

          list.push({
            orderId: order.id,
            orderNumber: order.orderNumber,
            sessionId: session.id,
            tableNumber: session.tableNumber,
            customerName: session.customerName,
            orderType: session.orderType,
            status: order.status,
            createdAt: order.createdAt,
            note: order.note,
            items: order.items,
            sessionStatus: session.status,
            totalAmount,
          });
        });
      }
    });

    // Sort descending by order creation
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [tables]);

  // Tab Filtering
  const filteredOrders = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return allFlatOrders.filter((order) => {
      const orderDate = new Date(order.createdAt);

      // 1. Tab filter
      if (activeTab === "LIVE") {
        // Live orders only belong to currently open table sessions
        if (order.sessionStatus !== "OPEN") return false;
      } else if (activeTab === "TODAY") {
        if (orderDate < startOfToday) return false;
      }
      // "HISTORY" includes everything

      // 2. Status dropdown filter
      if (statusFilter !== "ALL" && order.status !== statusFilter) {
        return false;
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTable = `table ${order.tableNumber}`.includes(q) || `${order.tableNumber}` === q;
        const matchesCustomer = order.customerName?.toLowerCase().includes(q);
        const matchesItems = order.items.some((it) => it.name.toLowerCase().includes(q));
        const matchesId = order.orderId.toLowerCase().includes(q);
        if (!matchesTable && !matchesCustomer && !matchesItems && !matchesId) {
          return false;
        }
      }

      return true;
    });
  }, [allFlatOrders, activeTab, statusFilter, searchQuery]);

  // Handle Order Status Transition
  const handleUpdateStatus = async (sessionId: string, orderId: string, nextStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await api(`/api/client/tables/${sessionId}/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await fetchOrders();

      // Auto-advance CONFIRMED → PREPARING after 5 seconds so the kitchen
      // ticket flows into the cooking stage without an extra click. Skips if
      // the order was already moved past CONFIRMED by then.
      if (nextStatus === "CONFIRMED") {
        const timer = setTimeout(() => {
          void (async () => {
            const session = tablesRef.current?.find((s) => s.id === sessionId);
            const order = session?.orders?.find((o) => o.id === orderId);
            if (order?.status === "CONFIRMED") {
              await handleUpdateStatus(sessionId, orderId, "PREPARING");
            }
          })();
        }, 5000);
        confirmTimersRef.current[orderId] = timer;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : t("Failed to update order status"));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const getNextStatus = (current: OrderStatus): OrderStatus | null => {
    switch (current) {
      case "RECEIVED":
        return "CONFIRMED";
      case "CONFIRMED":
        return "PREPARING";
      case "PREPARING":
        return "READY";
      default:
        return null;
    }
  };

  const liveOrdersCount = allFlatOrders.filter((o) => o.sessionStatus === "OPEN").length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span>{t("Kitchen & Floor Orders")}</span>
            {liveOrdersCount > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {t("{count} Active", { count: liveOrdersCount })}
              </span>
            )}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("Real-time kitchen order tickets (KOT) and order fulfillment")}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => playOrderNotificationSound()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 transition-colors"
            title="Test the order notification chime"
          >
            <Volume2 size={14} className="text-emerald-600" />
            <span>{t("Test Sound")}</span>
          </button>

          <button
            onClick={() => fetchOrders()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <RefreshCw size={14} className={cn(loading && "animate-spin text-emerald-600")} />
            <span>{t("Sync Orders")}</span>
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-3">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("LIVE")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
              activeTab === "LIVE"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <Flame size={15} />
            <span>{t("Live Orders")}</span>
            {liveOrdersCount > 0 && (
              <span
                className={cn(
                  "size-5 rounded-full flex items-center justify-center text-[10px] font-bold",
                  activeTab === "LIVE" ? "bg-white/20 text-white" : "bg-emerald-200 text-emerald-900"
                )}
              >
                {liveOrdersCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("TODAY")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
              activeTab === "TODAY"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock size={15} />
            <span>{t("Today's Orders")}</span>
          </button>

          <button
            onClick={() => setActiveTab("HISTORY")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
              activeTab === "HISTORY"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <History size={15} />
            <span>{t("Order History")}</span>
          </button>
        </div>

        {/* Search & Status Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search table, customer, dish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-border/80 bg-background pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-medium text-foreground focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">{t("All Statuses")}</option>
            <option value="RECEIVED">{t("Received")}</option>
            <option value="CONFIRMED">{t("Confirmed")}</option>
            <option value="PREPARING">{t("Preparing")}</option>
            <option value="READY">{t("Ready")}</option>
          </select>
        </div>
      </div>

      {/* Orders Grid */}
      {loading && !tables ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2 className="size-8 animate-spin text-emerald-600" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
          <ShoppingBag className="size-12 text-muted-foreground/30 mb-3" />
          <h3 className="text-sm font-bold text-foreground">{t("No orders match your filter")}</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            {activeTab === "LIVE"
              ? t("All active kitchen orders have been served or no tables are currently ordering.")
              : t("No orders found for the selected criteria.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredOrders.map((order) => {
            const statusStyle = STATUS_CONFIG[order.status];
            const nextStatus = getNextStatus(order.status);
            const isUpdating = updatingOrderId === order.orderId;

            return (
              <div
                key={order.orderId}
                className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md"
              >
                {/* Order Card Header */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-extrabold text-sm">
                        T{order.tableNumber}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-foreground">
                            {t("Round #{id}", { id: order.orderNumber })}
                          </h4>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold border",
                              statusStyle.bg,
                              statusStyle.text,
                              statusStyle.border
                            )}
                          >
                            {t(statusStyle.label)}
                          </span>
                          <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-50 dark:bg-muted px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-400">
                            {t(ORDER_TYPE_LABEL[order.orderType] ?? "Dine In")}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {order.customerName || t("Guest")} •{" "}
                          {new Date(order.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-extrabold text-foreground">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>

                  {/* Note / Special Instructions */}
                  {order.note && (
                    <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50">
                      <p className="font-bold text-[10px] uppercase tracking-wide">
                        {t("Special Instructions:")}
                      </p>
                      <p className="mt-0.5 italic">&quot;{order.note}&quot;</p>
                    </div>
                  )}

                  {/* Order Items List */}
                  <div className="mt-4 space-y-2 border-t border-border/60 pt-3">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded bg-slate-100 dark:bg-muted text-[11px] font-bold text-foreground">
                            {item.quantity}×
                          </span>
                          <span className="font-semibold text-foreground">
                            {item.name}
                          </span>
                        </div>
                        <span className="text-muted-foreground font-medium">
                          {formatPrice(parseFloat(item.price) * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="mt-5 border-t border-border/60 pt-3 flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground">
                    {t("{count} items total", { count: order.items.reduce((s, i) => s + i.quantity, 0) })}
                  </span>

                  {nextStatus ? (
                    <button
                      disabled={isUpdating}
                      onClick={() =>
                        handleUpdateStatus(order.sessionId, order.orderId, nextStatus)
                      }
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs",
                        nextStatus === "CONFIRMED"
                          ? "bg-indigo-600 hover:bg-indigo-700 text-white"
                          : nextStatus === "PREPARING"
                          ? "bg-amber-600 hover:bg-amber-700 text-white"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      )}
                    >
                      {isUpdating ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : nextStatus === "READY" ? (
                        <ChefHat size={13} />
                      ) : (
                        <Sparkles size={13} />
                      )}
                      <span>
                        {t("Mark {status}", { status: t(STATUS_CONFIG[nextStatus]?.label || nextStatus) })}
                      </span>
                    </button>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                      <CheckCircle2 size={14} />
                      <span>{t("Completed")}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
