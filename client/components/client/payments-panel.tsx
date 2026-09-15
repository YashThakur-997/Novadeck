"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  Filter,
  Loader2,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { TableSummary } from "@/lib/order-api";
import { computeSessionBreakdown, formatPrice, invoicePdfUrl } from "@/lib/order-api";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

type DateFilter = "ALL" | "TODAY" | "WEEK" | "MONTH";
type MethodFilter = "ALL" | "CASH" | "CARD" | "UPI";
type StatusFilter = "ALL" | "PAID" | "PENDING";

export default function PaymentsPanel() {
  const { t } = useI18n();
  const { api } = useAuth();
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [restaurantSlug, setRestaurantSlug] = useState<string>("tasty-bites");
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilter>("ALL");
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = useCallback(async () => {
    try {
      const [tableData, settingsData] = await Promise.all([
        api<{ tables: TableSummary[] }>("/api/client/tables?all=true"),
        api<{ slug?: string }>("/api/client/settings").catch(() => ({ slug: "tasty-bites" })),
      ]);
      setTables(tableData.tables);
      if (settingsData?.slug) setRestaurantSlug(settingsData.slug);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Failed to load payment records"));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchPayments();
    const interval = setInterval(fetchPayments, 6000);
    return () => clearInterval(interval);
  }, [fetchPayments]);

  // Filtered Payments List
  const filteredSessions = useMemo(() => {
    if (!tables) return [];
    const now = new Date();

    return tables.filter((s) => {
      const sDate = new Date(s.createdAt);

      // Date Filter
      if (dateFilter === "TODAY") {
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (sDate < startOfToday) return false;
      } else if (dateFilter === "WEEK") {
        const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (sDate < startOfWeek) return false;
      } else if (dateFilter === "MONTH") {
        const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        if (sDate < startOfMonth) return false;
      }

      // Status Filter
      if (statusFilter === "PAID" && !s.paymentReceived) return false;
      if (statusFilter === "PENDING" && s.paymentReceived) return false;

      // Method Filter
      if (methodFilter !== "ALL") {
        const method = (s.paymentMethod || "").toUpperCase();
        if (!method.includes(methodFilter)) return false;
      }

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTable = `table ${s.tableNumber}`.includes(q) || `${s.tableNumber}` === q;
        const matchesCustomer = s.customerName?.toLowerCase().includes(q);
        const matchesPhone = s.customerWhatsApp?.includes(q);
        const matchesId = s.id.toLowerCase().includes(q);
        if (!matchesTable && !matchesCustomer && !matchesPhone && !matchesId) {
          return false;
        }
      }

      return true;
    });
  }, [tables, dateFilter, statusFilter, methodFilter, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    if (!tables) return { totalPaid: 0, totalPending: 0, countPaid: 0, countPending: 0, cash: 0, card: 0, upi: 0 };
    let totalPaid = 0;
    let totalPending = 0;
    let countPaid = 0;
    let countPending = 0;
    let cash = 0;
    let card = 0;
    let upi = 0;

    tables.forEach((s) => {
      const bill = parseFloat(s.billTotal || "0");
      const val = isNaN(bill) ? 0 : bill;
      if (s.paymentReceived) {
        totalPaid += val;
        countPaid++;
        const method = (s.paymentMethod || "").toUpperCase();
        if (method.includes("CASH")) cash += val;
        else if (method.includes("CARD")) card += val;
        else if (method.includes("UPI")) upi += val;
        else cash += val; // default
      } else {
        totalPending += val;
        countPending++;
      }
    });

    return { totalPaid, totalPending, countPaid, countPending, cash, card, upi };
  }, [tables]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span>{t("Payment History & Billing")}</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("Audit logs, settlements, tax receipts, and payment method reconciliations")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchPayments()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <RefreshCw size={14} className={cn(loading && "animate-spin text-emerald-600")} />
            <span>{t("Refresh Ledger")}</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("Total Collected")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Receipt size={18} />
            </div>
          </div>
          <h3 className="mt-3 text-2xl font-extrabold text-foreground">
            {formatPrice(metrics.totalPaid)}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground font-medium">
            {t("{count} settled bills", { count: metrics.countPaid })}
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("Pending Payments")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
              <Clock size={18} />
            </div>
          </div>
          <h3 className="mt-3 text-2xl font-extrabold text-foreground">
            {formatPrice(metrics.totalPending)}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground font-medium">
            {t("{count} active open tables", { count: metrics.countPending })}
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("UPI & Digital")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <QrCode size={18} />
            </div>
          </div>
          <h3 className="mt-3 text-2xl font-extrabold text-foreground">
            {formatPrice(metrics.upi)}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground font-medium">
            {t("Instant QR / UPI payments")}
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("Cash & Cards")}
            </span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400">
              <Banknote size={18} />
            </div>
          </div>
          <h3 className="mt-3 text-2xl font-extrabold text-foreground">
            {formatPrice(metrics.cash + metrics.card)}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground font-medium">
            {t("Counter & POS settlements")}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-border/80 bg-background p-4 shadow-xs flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search table, customer name, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-border/80 bg-background pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Time Filter */}
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateFilter)}
            className="rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold text-foreground focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">{t("All Time")}</option>
            <option value="TODAY">{t("Today")}</option>
            <option value="WEEK">{t("This Week")}</option>
            <option value="MONTH">{t("This Month")}</option>
          </select>

          {/* Method Filter */}
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as MethodFilter)}
            className="rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold text-foreground focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">{t("All Payment Methods")}</option>
            <option value="CASH">{t("Cash")}</option>
            <option value="CARD">{t("Card / POS")}</option>
            <option value="UPI">{t("UPI / Online")}</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold text-foreground focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">{t("All Status")}</option>
            <option value="PAID">{t("Paid & Settled")}</option>
            <option value="PENDING">{t("Pending Payment")}</option>
          </select>
        </div>
      </div>

      {/* Structured Payments Table */}
      <div className="rounded-2xl border border-border/80 bg-background shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/80 bg-muted/30 text-muted-foreground">
                <th className="py-3.5 px-4 font-bold">{t("Date & Time")}</th>
                <th className="py-3.5 px-4 font-bold">{t("Table / Customer")}</th>
                <th className="py-3.5 px-4 font-bold">{t("Items & Orders")}</th>
                <th className="py-3.5 px-4 font-bold">{t("Subtotal")}</th>
                <th className="py-3.5 px-4 font-bold">{t("GST (5%)")}</th>
                <th className="py-3.5 px-4 font-bold">{t("Total Bill")}</th>
                <th className="py-3.5 px-4 font-bold">{t("Method")}</th>
                <th className="py-3.5 px-4 font-bold">{t("Status")}</th>
                <th className="py-3.5 px-4 font-bold text-right">{t("Invoice")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 font-medium">
              {loading && !tables ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-muted-foreground">
                    <Loader2 className="size-6 animate-spin mx-auto mb-2 text-emerald-600" />
                    {t("Loading payment records...")}
                  </td>
                </tr>
              ) : filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-muted-foreground">
                    {t("No transactions match your filter criteria.")}
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session) => {
                  // Use true breakdown computed from actual item prices — no reverse-engineering
                  const bd = computeSessionBreakdown(
                    session.orders?.length
                      ? (session as any)
                      : null
                  );
                  // Prefer server-provided billTotal (tax-inclusive) for the total
                  const totalBill = parseFloat(session.billTotal || "0") || bd.total;
                  const subtotalAmt = bd.subtotal || (totalBill / 1.05);
                  const gstAmt = bd.tax || (totalBill - subtotalAmt);
                  const method = session.paymentMethod || "CASH";

                  return (
                    <tr key={session.id} className="hover:bg-muted/20 transition-colors">
                      {/* Date & Time */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground">
                          {new Date(session.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {new Date(session.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>

                      {/* Table / Customer */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground">
                          {t("Table {num}", { num: session.tableNumber })}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {session.customerName || t("Walk-in Guest")}
                          {session.customerWhatsApp && ` • ${session.customerWhatsApp}`}
                        </div>
                      </td>

                      {/* Items & Orders */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-foreground">
                          {session.orderCount} {t(session.orderCount === 1 ? "round" : "rounds")}
                        </span>
                        <div className="text-[10px] text-muted-foreground">
                          {session.orders?.reduce(
                            (s, o) => s + o.items.reduce((sum, it) => sum + it.quantity, 0),
                            0
                          ) || 0}{" "}
                          {t("items")}
                        </div>
                      </td>

                      {/* Subtotal */}
                      <td className="py-3.5 px-4 text-muted-foreground">
                        {formatPrice(subtotalAmt)}
                      </td>

                      {/* GST */}
                      <td className="py-3.5 px-4 text-muted-foreground">
                        {formatPrice(gstAmt)}
                      </td>

                      {/* Total Bill */}
                      <td className="py-3.5 px-4 font-extrabold text-foreground">
                        {formatPrice(session.billTotal)}
                      </td>

                      {/* Method */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold bg-slate-100 dark:bg-muted text-slate-700 dark:text-slate-300">
                          {method.toUpperCase().includes("UPI") ? (
                            <QrCode size={11} className="text-blue-600" />
                          ) : method.toUpperCase().includes("CARD") ? (
                            <CreditCard size={11} className="text-purple-600" />
                          ) : (
                            <Banknote size={11} className="text-emerald-600" />
                          )}
                          {method.toUpperCase()}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold",
                            session.paymentReceived
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          )}
                        >
                          {session.paymentReceived ? (
                            <>
                              <CheckCircle2 size={11} />
                              {t("PAID")}
                            </>
                          ) : (
                            <>
                              <Clock size={11} />
                              {t("PENDING")}
                            </>
                          )}
                        </span>
                      </td>

                      {/* Invoice Link */}
                      <td className="py-3.5 px-4 text-right">
                        <a
                          href={invoicePdfUrl(restaurantSlug, session.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted/50 text-[11px] font-bold text-foreground transition-colors"
                        >
                          <Download size={12} className="text-emerald-600" />
                          <span>PDF</span>
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
