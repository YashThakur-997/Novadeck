"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChefHat,
  Clock,
  DollarSign,
  Flame,
  Layers,
  Loader2,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/lib/auth-context";
import type { OrderType, TableSummary } from "@/lib/order-api";
import { formatPrice, ORDER_TYPES, ORDER_TYPE_LABEL } from "@/lib/order-api";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

type TimeRange = "DAILY" | "WEEKLY" | "MONTHLY";
type TypeFilter = "ALL" | OrderType;

const TYPE_COLORS: Record<string, string> = {
  DINE_IN: "#059669",
  PARCEL: "#f59e0b",
  DELIVERY: "#0284c7",
};

const TYPE_ICONS: Record<string, typeof UtensilsCrossed> = {
  DINE_IN: UtensilsCrossed,
  PARCEL: Package,
  DELIVERY: Truck,
};

const safeType = (s: TableSummary): OrderType =>
  ORDER_TYPES.includes(s.orderType as OrderType) ? (s.orderType as OrderType) : "DINE_IN";

const billOf = (s: TableSummary) => {
  const bill = parseFloat(s.billTotal || "0");
  return isNaN(bill) ? 0 : bill;
};

interface TypeStat {
  revenue: number;
  paid: number;
  sessions: number;
  orders: number;
}

const emptyTypeStats = (): Record<OrderType, TypeStat> => ({
  DINE_IN: { revenue: 0, paid: 0, sessions: 0, orders: 0 },
  PARCEL: { revenue: 0, paid: 0, sessions: 0, orders: 0 },
  DELIVERY: { revenue: 0, paid: 0, sessions: 0, orders: 0 },
});

function ChartTooltip({
  active,
  payload,
  label,
  money,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string | number;
  money?: boolean;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-background/95 px-3 py-2 shadow-lg backdrop-blur-sm text-xs">
      {label !== undefined && (
        <p className="font-bold text-foreground mb-1">{label}</p>
      )}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 font-medium text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: entry.color ?? "#059669" }} />
          <span>{entry.name}</span>
          <span className="font-extrabold text-foreground">
            {money ? formatPrice(entry.value ?? 0) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsDashboard() {
  const { t } = useI18n();
  const { api } = useAuth();
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>("DAILY");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const data = await api<{ tables: TableSummary[] }>("/api/client/tables?all=true");
      setTables(data.tables);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to load analytics"));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Time-range filtered sessions (feeds the type breakdown + donut)
  const filteredSessions = useMemo(() => {
    if (!tables) return [];
    const now = new Date();
    return tables.filter((s) => {
      const date = new Date(s.createdAt);
      if (timeRange === "DAILY") {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return date >= startOfDay;
      }
      if (timeRange === "WEEKLY") {
        const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return date >= startOfWeek;
      }
      const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return date >= startOfMonth;
    });
  }, [tables, timeRange]);

  // Apply the order-type filter on top of the time range
  const visibleSessions = useMemo(() => {
    if (typeFilter === "ALL") return filteredSessions;
    return filteredSessions.filter((s) => safeType(s) === typeFilter);
  }, [filteredSessions, typeFilter]);

  // ── Per-type stats (always over the full time-range set, for the breakdown) ──
  const typeStats = useMemo<Record<OrderType, TypeStat>>(() => {
    const stats = emptyTypeStats();
    for (const s of filteredSessions) {
      const t = safeType(s);
      stats[t].revenue += billOf(s);
      if (s.paymentReceived) stats[t].paid += billOf(s);
      stats[t].sessions += 1;
      stats[t].orders += s.orderCount || 0;
    }
    return stats;
  }, [filteredSessions]);

  const totalRevenue = useMemo(
    () => filteredSessions.reduce((sum, s) => sum + billOf(s), 0),
    [filteredSessions]
  );

  const paidRevenue = useMemo(
    () =>
      filteredSessions.reduce((sum, s) => (s.paymentReceived ? sum + billOf(s) : sum), 0),
    [filteredSessions]
  );

  const donutData = useMemo(
    () =>
      ORDER_TYPES.map((t) => ({
        name: ORDER_TYPE_LABEL[t],
        key: t,
        value: typeStats[t].revenue,
        color: TYPE_COLORS[t],
      })).filter((d) => d.value > 0),
    [typeStats]
  );

  // ── KPIs (respects the active order-type filter) ──
  const visibleRevenue = useMemo(
    () => visibleSessions.reduce((sum, s) => sum + billOf(s), 0),
    [visibleSessions]
  );

  const visiblePaidRevenue = useMemo(
    () => visibleSessions.reduce((sum, s) => (s.paymentReceived ? sum + billOf(s) : sum), 0),
    [visibleSessions]
  );

  const totalOrdersCount = useMemo(
    () => visibleSessions.reduce((sum, s) => sum + (s.orderCount || 0), 0),
    [visibleSessions]
  );

  const avgOrderValue = useMemo(() => {
    if (visibleSessions.length === 0) return 0;
    return visibleRevenue / visibleSessions.length;
  }, [visibleSessions, visibleRevenue]);

  const openSessionsCount = useMemo(
    () => tables?.filter((s) => s.status === "OPEN" && (typeFilter === "ALL" || safeType(s) === typeFilter)).length ?? 0,
    [tables, typeFilter]
  );

  // ── Top dishes per type (respects the active filter) ──
  const topDishes = useMemo(() => {
    const dishMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    visibleSessions.forEach((session) => {
      session.orders?.forEach((order) => {
        order.items.forEach((item) => {
          const price = parseFloat(item.price || "0");
          const existing = dishMap.get(item.name);
          if (existing) {
            existing.quantity += item.quantity;
            existing.revenue += price * item.quantity;
          } else {
            dishMap.set(item.name, {
              name: item.name,
              quantity: item.quantity,
              revenue: price * item.quantity,
            });
          }
        });
      });
    });
    return Array.from(dishMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);
  }, [visibleSessions]);

  // ── Revenue trend stacked by order type ──
  interface Bucket {
    label: string;
    DINE_IN: number;
    PARCEL: number;
    DELIVERY: number;
    orders: number;
  }

  const chartData = useMemo(() => {
    const build = (): Bucket[] => {
      const buckets: Bucket[] = [];

      const isActive = (t: OrderType) => typeFilter === "ALL" || typeFilter === t;

      const add = (s: TableSummary, idx: number, label: string) => {
        let bucket = buckets[idx];
        if (!bucket) {
          bucket = { label, DINE_IN: 0, PARCEL: 0, DELIVERY: 0, orders: 0 };
          buckets[idx] = bucket;
        }
        const t = safeType(s);
        if (!isActive(t)) return;
        bucket[t] += billOf(s);
        bucket.orders += s.orderCount || 1;
      };

      if (timeRange === "DAILY") {
        const labels = ["8-11 AM", "11-2 PM", "2-5 PM", "5-8 PM", "8-11 PM", "11+ PM"];
        visibleSessions.forEach((s) => {
          const hour = new Date(s.createdAt).getHours();
          let idx = 0;
          if (hour >= 8 && hour < 11) idx = 0;
          else if (hour >= 11 && hour < 14) idx = 1;
          else if (hour >= 14 && hour < 17) idx = 2;
          else if (hour >= 17 && hour < 20) idx = 3;
          else if (hour >= 20 && hour < 23) idx = 4;
          else idx = 5;
          add(s, idx, labels[idx]);
        });
        return buckets.slice(0, 6).map((b, i) => b ?? { label: labels[i], DINE_IN: 0, PARCEL: 0, DELIVERY: 0, orders: 0 });
      }

      if (timeRange === "WEEKLY") {
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const now = new Date();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
          const dateStr = d.toISOString().slice(0, 10);
          const idx = 6 - i;
          buckets[idx] = { label: days[d.getDay()], DINE_IN: 0, PARCEL: 0, DELIVERY: 0, orders: 0 };
          visibleSessions.forEach((s) => {
            if (new Date(s.createdAt).toISOString().slice(0, 10) === dateStr) add(s, idx, days[d.getDay()]);
          });
        }
        return buckets;
      }

      const weekMs = 7 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      for (let i = 3; i >= 0; i--) {
        const idx = 3 - i;
        buckets[idx] = { label: `Week ${idx + 1}`, DINE_IN: 0, PARCEL: 0, DELIVERY: 0, orders: 0 };
      }
      visibleSessions.forEach((s) => {
        const diff = now - new Date(s.createdAt).getTime();
        const weekIdx = Math.min(3, Math.floor(diff / weekMs));
        const slot = 3 - weekIdx;
        if (slot >= 0 && slot < 4) add(s, slot, `Week ${slot + 1}`);
      });
      return buckets;
    };
    return build();
  }, [visibleSessions, timeRange, typeFilter]);

  const activeTypeKeys = useMemo(() => {
    if (typeFilter === "ALL") return ORDER_TYPES;
    return [typeFilter];
  }, [typeFilter]);

  const selectedTypeLabel = typeFilter === "ALL" ? t("All Channels") : t(ORDER_TYPE_LABEL[typeFilter]);

  if (loading && !tables) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium text-muted-foreground">
          {t("Loading real-time analytics...")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Title, Time Range & Order Type Filter */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span>{t("Analytics & Insights")}</span>
            <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("Dine In · Parcel · Delivery — channel performance and sales intelligence")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Time range pills */}
          <div className="flex items-center rounded-xl bg-slate-100 dark:bg-muted p-1 border border-border/60">
            {(["DAILY", "WEEKLY", "MONTHLY"] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                  timeRange === range
                    ? "bg-white dark:bg-card text-emerald-700 dark:text-emerald-400 shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t(range === "DAILY" ? "Daily" : range === "WEEKLY" ? "Weekly" : "Monthly")}
              </button>
            ))}
          </div>

          <button
            onClick={() => fetchData()}
            className="flex size-9 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            title="Refresh data"
          >
            <RefreshCw size={15} className={cn(loading && "animate-spin text-emerald-600")} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* Order Type Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(["ALL", ...ORDER_TYPES] as TypeFilter[]).map((ft) => {
          const active = typeFilter === ft;
          const count =
            ft === "ALL"
              ? filteredSessions.length
              : filteredSessions.filter((s) => safeType(s) === ft).length;
          const Icon = ft === "ALL" ? Layers : TYPE_ICONS[ft];
          return (
            <button
              key={ft}
              onClick={() => setTypeFilter(ft)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all",
                active
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                  : "border-border bg-background text-muted-foreground hover:text-foreground hover:border-emerald-500"
              )}
            >
              <Icon size={14} />
              <span>{ft === "ALL" ? t("All Channels") : t(ORDER_TYPE_LABEL[ft])}</span>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-[10px] font-extrabold",
                  active ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-muted text-muted-foreground"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t(timeRange === "DAILY" ? "Today's Sales" : timeRange === "WEEKLY" ? "Weekly Sales" : "Monthly Sales")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
              {formatPrice(visibleRevenue)}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              <span className="inline-flex items-center text-emerald-600 font-semibold">
                <ArrowUpRight size={14} className="mr-0.5" />
                {t("Live")}
              </span>
              <span className="text-muted-foreground">
                {t("({paid} collected)", { paid: formatPrice(visiblePaidRevenue) })}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("Orders Placed")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <ShoppingBag size={18} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
              {totalOrdersCount}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{t("Across {count} sessions · {channel}", { count: visibleSessions.length, channel: selectedTypeLabel })}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("Avg Order Value")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
              {formatPrice(avgOrderValue)}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{t(typeFilter === "DINE_IN" ? "Per table session" : "Per order")}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t(typeFilter === "DINE_IN" || typeFilter === "ALL" ? "Active Tables" : "Open Orders")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
              {openSessionsCount}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              <span className="inline-flex size-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-emerald-600 font-semibold">
                {t(typeFilter === "DINE_IN" || typeFilter === "ALL" ? "Currently seated" : "In progress")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sales by Order Type (always all channels for this time range) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Donut: revenue split */}
        <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-foreground">{t("Revenue Split")}</h3>
              <p className="text-xs text-muted-foreground">{t("Share by sales channel")}</p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg">
              {t(timeRange)}
            </span>
          </div>

          {donutData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Clock className="size-10 text-muted-foreground/40 mb-2" />
              <p className="text-xs font-semibold text-muted-foreground">
                {t("No sales recorded in this period yet")}
              </p>
            </div>
          ) : (
            <>
              <div className="relative mx-auto mt-2 h-52 w-full max-w-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip money />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("Total")}
                  </span>
                  <span className="text-lg font-extrabold text-foreground">
                    {formatPrice(totalRevenue)}
                  </span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {ORDER_TYPES.map((type) => {
                  const Icon = TYPE_ICONS[type];
                  const stat = typeStats[type];
                  const share = totalRevenue > 0 ? (stat.revenue / totalRevenue) * 100 : 0;
                  return (
                    <div key={type} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-semibold text-foreground">
                        <span className="size-2.5 rounded-full" style={{ background: TYPE_COLORS[type] }} />
                        <Icon size={13} className="text-muted-foreground" />
                        {t(ORDER_TYPE_LABEL[type])}
                      </span>
                      <span className="text-muted-foreground font-medium">
                        {formatPrice(stat.revenue)}{" "}
                        <span className="font-extrabold text-foreground">· {share.toFixed(1)}%</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Per-type KPI cards (Dine In / Parcel / Delivery) */}
        <div className="grid grid-cols-1 gap-4 lg:col-span-2 sm:grid-cols-3 lg:grid-cols-3">
          {ORDER_TYPES.map((type) => {
            const stat = typeStats[type];
            const share = totalRevenue > 0 ? (stat.revenue / totalRevenue) * 100 : 0;
            const avg = stat.sessions > 0 ? stat.revenue / stat.sessions : 0;
            const Icon = TYPE_ICONS[type];
            return (
              <div
                key={type}
                className={cn(
                  "rounded-2xl border p-4 shadow-xs transition-all hover:shadow-md",
                  typeFilter === type ? "border-emerald-500 ring-1 ring-emerald-500" : "border-border/80"
                )}
                style={{ background: `${TYPE_COLORS[type]}0d` }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex size-9 items-center justify-center rounded-xl text-white"
                    style={{ background: TYPE_COLORS[type] }}
                  >
                    <Icon size={16} />
                  </div>
                  <span className="text-xs font-extrabold" style={{ color: TYPE_COLORS[type] }}>
                    {share.toFixed(1)}%
                  </span>
                </div>
                <h3 className="mt-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t(ORDER_TYPE_LABEL[type])}
                </h3>
                <div className="mt-1 text-lg font-extrabold tracking-tight text-foreground">
                  {formatPrice(stat.revenue)}
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                  <p className="flex items-center justify-between">
                    <span>{t("Orders")}</span>
                    <span className="font-bold text-foreground">{stat.orders}</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span>{t("Avg value")}</span>
                    <span className="font-bold text-foreground">{formatPrice(avg)}</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span>{t("Sessions")}</span>
                    <span className="font-bold text-foreground">{stat.sessions}</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span>{t("Collected")}</span>
                    <span className="font-bold text-emerald-600">{formatPrice(stat.paid)}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Charts & Rankings Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue trend stacked by order type (2 cols) */}
        <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-base font-bold text-foreground">{t("Revenue Trend by Order Type")}</h3>
              <p className="text-xs text-muted-foreground">
                {timeRange === "DAILY"
                  ? t("Sales by time period today")
                  : timeRange === "WEEKLY"
                  ? t("Sales across the last 7 days")
                  : t("Sales over the last 4 weeks")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {activeTypeKeys.map((type) => (
                <span key={type} className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                  <span className="size-2.5 rounded-full" style={{ background: TYPE_COLORS[type] }} />
                  {t(ORDER_TYPE_LABEL[type])}
                </span>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip content={<ChartTooltip money />} cursor={{ fill: "rgba(148,163,184,0.12)" }} />
                {ORDER_TYPES.map((t) => (
                  <Bar
                    key={t}
                    dataKey={t}
                    name={ORDER_TYPE_LABEL[t]}
                    stackId="rev"
                    fill={TYPE_COLORS[t]}
                    radius={t === "DELIVERY" ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                    maxBarSize={48}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground px-2">
            <span>{t("Peak performance tracked automatically")}</span>
            <span className="font-bold text-foreground">{t("Total: {total}", { total: formatPrice(visibleRevenue) })}</span>
          </div>
        </div>

        {/* Top Dishes (1 col) */}
        <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame size={18} className="text-amber-500" />
                <h3 className="text-base font-bold text-foreground">{t("Top Dishes")}</h3>
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground">
                {t("{channel} · By Volume", { channel: selectedTypeLabel })}
              </span>
            </div>

            {topDishes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <ChefHat className="size-10 text-muted-foreground/40 mb-2" />
                <p className="text-xs font-semibold text-muted-foreground">
                  {t("No orders recorded in this period yet")}
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {topDishes.map((dish, idx) => {
                  const maxQty = topDishes[0]?.quantity || 1;
                  const pct = Math.round((dish.quantity / maxQty) * 100);
                  return (
                    <div key={dish.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground truncate max-w-[160px] flex items-center gap-1.5">
                          <span
                            className={cn(
                              "flex size-4 items-center justify-center rounded text-[10px] font-black",
                              idx === 0
                                ? "bg-amber-100 text-amber-700"
                                : idx === 1
                                ? "bg-slate-200 text-slate-700"
                                : idx === 2
                                ? "bg-amber-50 text-amber-800"
                                : "text-muted-foreground"
                            )}
                          >
                            {idx + 1}
                          </span>
                          {dish.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-foreground">
                            {t("{qty} sold", { qty: dish.quantity })}
                          </span>
                          <span className="text-muted-foreground font-medium">
                            ({formatPrice(dish.revenue)})
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          style={{ width: `${pct}%`, background: typeFilter === "ALL" ? "#10b981" : TYPE_COLORS[typeFilter] }}
                          className="h-full rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-border/80 text-[11px] text-muted-foreground text-center">
            {t("Updated automatically with every live kitchen ticket")}
          </div>
        </div>
      </div>

      {/* Recent Sessions Activity */}
      <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-foreground">{t("Recent Sessions")}</h3>
          <span className="text-xs text-muted-foreground">{t("{channel} · Latest activity", { channel: selectedTypeLabel })}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/80 text-muted-foreground">
                <th className="pb-3 font-semibold">{t("Type")}</th>
                <th className="pb-3 font-semibold">{t("Table")}</th>
                <th className="pb-3 font-semibold">{t("Customer")}</th>
                <th className="pb-3 font-semibold">{t("Status")}</th>
                <th className="pb-3 font-semibold">{t("Orders")}</th>
                <th className="pb-3 font-semibold">{t("Total Amount")}</th>
                <th className="pb-3 font-semibold">{t("Payment")}</th>
                <th className="pb-3 font-semibold">{t("Time")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 font-medium">
              {visibleSessions.slice(0, 6).map((s) => {
                const type = safeType(s);
                const Icon = TYPE_ICONS[type];
                return (
                  <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3">
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                        style={{ background: TYPE_COLORS[type] }}
                      >
                        <Icon size={11} />
                        {t(ORDER_TYPE_LABEL[type])}
                      </span>
                    </td>
                    <td className="py-3 font-bold text-foreground">
                      {type === "DINE_IN" ? t("Table {num}", { num: s.tableNumber }) : t("Slip #{num}", { num: s.tableNumber })}
                    </td>
                    <td className="py-3 text-muted-foreground">{s.customerName || t("Walk-in Guest")}</td>
                    <td className="py-3">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                          s.status === "OPEN"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        )}
                      >
                        {t(s.status)}
                      </span>
                    </td>
                    <td className="py-3">{t("{count} rounds", { count: s.orderCount })}</td>
                    <td className="py-3 font-extrabold text-foreground">{formatPrice(s.billTotal)}</td>
                    <td className="py-3">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold",
                          s.paymentReceived
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                        )}
                      >
                        {t(s.paymentReceived ? "PAID" : "UNPAID")}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </td>
                  </tr>
                );
              })}
              {visibleSessions.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    {t("No sessions found for the selected period.")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}