"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChefHat,
  Clock,
  CreditCard,
  DollarSign,
  Flame,
  Layers,
  Loader2,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { TableSummary } from "@/lib/order-api";
import { formatPrice } from "@/lib/order-api";
import { cn } from "@/lib/utils";

type TimeRange = "DAILY" | "WEEKLY" | "MONTHLY";

export default function AnalyticsDashboard() {
  const { api } = useAuth();
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>("DAILY");
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      // Fetch all sessions including history for comprehensive analytics
      const data = await api<{ tables: TableSummary[] }>("/api/client/tables?all=true");
      setTables(data.tables);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Filter sessions based on time range
  const filteredSessions = useMemo(() => {
    if (!tables) return [];
    const now = new Date();
    return tables.filter((s) => {
      const date = new Date(s.createdAt);
      if (timeRange === "DAILY") {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return date >= startOfDay;
      } else if (timeRange === "WEEKLY") {
        const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return date >= startOfWeek;
      } else {
        const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return date >= startOfMonth;
      }
    });
  }, [tables, timeRange]);

  // Compute key metrics
  const totalRevenue = useMemo(() => {
    return filteredSessions.reduce((sum, s) => {
      // If payment received or closed, or active bill
      const bill = parseFloat(s.billTotal || "0");
      return sum + (isNaN(bill) ? 0 : bill);
    }, 0);
  }, [filteredSessions]);

  const paidRevenue = useMemo(() => {
    return filteredSessions.reduce((sum, s) => {
      if (s.paymentReceived) {
        const bill = parseFloat(s.billTotal || "0");
        return sum + (isNaN(bill) ? 0 : bill);
      }
      return sum;
    }, 0);
  }, [filteredSessions]);

  const totalOrdersCount = useMemo(() => {
    return filteredSessions.reduce((sum, s) => sum + (s.orderCount || 0), 0);
  }, [filteredSessions]);

  const activeTablesCount = useMemo(() => {
    if (!tables) return 0;
    return tables.filter((s) => s.status === "OPEN").length;
  }, [tables]);

  const avgOrderValue = useMemo(() => {
    if (filteredSessions.length === 0) return 0;
    return totalRevenue / filteredSessions.length;
  }, [filteredSessions, totalRevenue]);

  // Aggregate Top Dishes
  const topDishes = useMemo(() => {
    const dishMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    
    filteredSessions.forEach((session) => {
      if (session.orders) {
        session.orders.forEach((order) => {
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
      }
    });

    return Array.from(dishMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);
  }, [filteredSessions]);

  // Chart data calculation
  const chartData = useMemo(() => {
    if (timeRange === "DAILY") {
      // 6 time buckets today: Morning, Lunch, Afternoon, Evening, Dinner, Late
      const buckets = [
        { label: "8-11 AM", rev: 0, orders: 0 },
        { label: "11-2 PM", rev: 0, orders: 0 },
        { label: "2-5 PM", rev: 0, orders: 0 },
        { label: "5-8 PM", rev: 0, orders: 0 },
        { label: "8-11 PM", rev: 0, orders: 0 },
        { label: "11+ PM", rev: 0, orders: 0 },
      ];

      filteredSessions.forEach((s) => {
        const hour = new Date(s.createdAt).getHours();
        const rev = parseFloat(s.billTotal || "0");
        let idx = 0;
        if (hour >= 8 && hour < 11) idx = 0;
        else if (hour >= 11 && hour < 14) idx = 1;
        else if (hour >= 14 && hour < 17) idx = 2;
        else if (hour >= 17 && hour < 20) idx = 3;
        else if (hour >= 20 && hour < 23) idx = 4;
        else idx = 5;

        buckets[idx].rev += isNaN(rev) ? 0 : rev;
        buckets[idx].orders += s.orderCount || 1;
      });

      return buckets;
    } else if (timeRange === "WEEKLY") {
      // Last 7 days
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const result: { label: string; rev: number; orders: number }[] = [];
      const now = new Date();

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayLabel = days[d.getDay()];
        const dateStr = d.toISOString().slice(0, 10);
        let dayRev = 0;
        let dayOrders = 0;

        filteredSessions.forEach((s) => {
          const sDate = new Date(s.createdAt).toISOString().slice(0, 10);
          if (sDate === dateStr) {
            const rev = parseFloat(s.billTotal || "0");
            dayRev += isNaN(rev) ? 0 : rev;
            dayOrders += s.orderCount || 1;
          }
        });

        result.push({ label: dayLabel, rev: dayRev, orders: dayOrders });
      }
      return result;
    } else {
      // Last 4 weeks
      const result = [
        { label: "Week 1", rev: 0, orders: 0 },
        { label: "Week 2", rev: 0, orders: 0 },
        { label: "Week 3", rev: 0, orders: 0 },
        { label: "Week 4", rev: 0, orders: 0 },
      ];
      const now = Date.now();
      const weekMs = 7 * 24 * 60 * 60 * 1000;

      filteredSessions.forEach((s) => {
        const diff = now - new Date(s.createdAt).getTime();
        const weekIdx = Math.min(3, Math.floor(diff / weekMs));
        const slot = 3 - weekIdx;
        if (slot >= 0 && slot < 4) {
          const rev = parseFloat(s.billTotal || "0");
          result[slot].rev += isNaN(rev) ? 0 : rev;
          result[slot].orders += s.orderCount || 1;
        }
      });
      return result;
    }
  }, [filteredSessions, timeRange]);

  const maxChartRev = Math.max(...chartData.map((d) => d.rev), 100);

  if (loading && !tables) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium text-muted-foreground">
          Loading real-time analytics...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Title and Time Range Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span>Analytics & Insights</span>
            <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time performance metrics and sales intelligence
          </p>
        </div>

        <div className="flex items-center gap-2">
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
                {range === "DAILY" ? "Daily" : range === "WEEKLY" ? "Weekly" : "Monthly"}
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

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Sales */}
        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {timeRange === "DAILY" ? "Today's Sales" : timeRange === "WEEKLY" ? "Weekly Sales" : "Monthly Sales"}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
              {formatPrice(totalRevenue)}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              <span className="inline-flex items-center text-emerald-600 font-semibold">
                <ArrowUpRight size={14} className="mr-0.5" />
                Live
              </span>
              <span className="text-muted-foreground">
                ({formatPrice(paidRevenue)} collected)
              </span>
            </div>
          </div>
        </div>

        {/* Total Orders */}
        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Orders Placed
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
              <span>Across {filteredSessions.length} sessions</span>
            </div>
          </div>
        </div>

        {/* Average Order Value */}
        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Avg Order Value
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
              <span>Per table session</span>
            </div>
          </div>
        </div>

        {/* Active Tables */}
        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Active Tables
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
              {activeTablesCount}
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              <span className="inline-flex size-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-emerald-600 font-semibold">Currently seated</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts & Rankings Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue Chart (2 cols) */}
        <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-foreground">Revenue Trend</h3>
              <p className="text-xs text-muted-foreground">
                {timeRange === "DAILY"
                  ? "Sales breakdown by time periods today"
                  : timeRange === "WEEKLY"
                  ? "Sales breakdown across the last 7 days"
                  : "Sales breakdown over the last 4 weeks"}
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg">
              {timeRange}
            </span>
          </div>

          {/* Bar Chart Visualization */}
          <div className="mt-4 flex h-60 items-end gap-3 pt-6 pb-2 px-2 border-b border-border/80">
            {chartData.map((d, i) => {
              const heightPct = maxChartRev > 0 ? Math.max(8, (d.rev / maxChartRev) * 100) : 8;
              return (
                <div key={i} className="group relative flex flex-1 flex-col items-center h-full justify-end">
                  {/* Hover Tooltip */}
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] font-semibold py-1 px-2 rounded shadow-lg pointer-events-none z-10 whitespace-nowrap">
                    {formatPrice(d.rev)} • {d.orders} orders
                  </div>

                  {/* The Bar */}
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={cn(
                      "w-full max-w-[48px] rounded-t-lg transition-all duration-500 relative overflow-hidden",
                      d.rev > 0
                        ? "bg-gradient-to-t from-emerald-700 to-emerald-500 group-hover:from-emerald-600 group-hover:to-emerald-400 shadow-xs"
                        : "bg-muted/40"
                    )}
                  >
                    {d.rev > 0 && (
                      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                  <span className="mt-2 text-[11px] font-semibold text-muted-foreground truncate w-full text-center">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground px-2">
            <span>Peak performance tracked automatically</span>
            <span className="font-bold text-foreground">Total: {formatPrice(totalRevenue)}</span>
          </div>
        </div>

        {/* Top Dishes Leaderboard (1 col) */}
        <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame size={18} className="text-amber-500" />
                <h3 className="text-base font-bold text-foreground">Top Dishes</h3>
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground">By Volume</span>
            </div>

            {topDishes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <ChefHat className="size-10 text-muted-foreground/40 mb-2" />
                <p className="text-xs font-semibold text-muted-foreground">
                  No orders recorded in this period yet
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
                            {dish.quantity} sold
                          </span>
                          <span className="text-muted-foreground font-medium">
                            ({formatPrice(dish.revenue)})
                          </span>
                        </div>
                      </div>
                      {/* Mini progress bar */}
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-emerald-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-border/80 text-[11px] text-muted-foreground text-center">
            Updated automatically with every live kitchen ticket
          </div>
        </div>
      </div>

      {/* Recent Sessions Activity */}
      <div className="rounded-2xl border border-border/80 bg-background p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-foreground">Recent Table Sessions</h3>
          <span className="text-xs text-muted-foreground">Latest dining activity</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/80 text-muted-foreground">
                <th className="pb-3 font-semibold">Table</th>
                <th className="pb-3 font-semibold">Customer</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Orders</th>
                <th className="pb-3 font-semibold">Total Amount</th>
                <th className="pb-3 font-semibold">Payment</th>
                <th className="pb-3 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 font-medium">
              {filteredSessions.slice(0, 5).map((s) => (
                <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3 font-bold text-foreground">Table {s.tableNumber}</td>
                  <td className="py-3 text-muted-foreground">{s.customerName || "Walk-in Guest"}</td>
                  <td className="py-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                        s.status === "OPEN"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      )}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3">{s.orderCount} rounds</td>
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
                      {s.paymentReceived ? "PAID" : "UNPAID"}
                    </span>
                  </td>
                  <td className="py-3 text-muted-foreground">
                    {new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
              {filteredSessions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No table sessions found for the selected period.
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
