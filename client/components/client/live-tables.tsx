"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Armchair,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Loader2,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { OrderType, TableSummary } from "@/lib/order-api";
import { ORDER_TYPES, ORDER_TYPE_LABEL, formatPrice } from "@/lib/order-api";
import { useI18n } from "@/lib/i18n";
import TableSession from "./table-session";
import ManagerOrderBuilder from "./manager-order-builder";
import { cn } from "@/lib/utils";

interface RestaurantSettings {
  name: string;
  slug: string;
  tableCount: number;
}

export default function LiveTables() {
  const { api } = useAuth();
  const { t } = useI18n();
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTableNum, setSelectedTableNum] = useState<number | null>(null);
  const [creatingForTable, setCreatingForTable] = useState<number | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestWhatsApp, setGuestWhatsApp] = useState("");
  const [guestNote, setGuestNote] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [transferringSession, setTransferringSession] = useState<{ id: string; tableNumber: number } | null>(null);
  const [targetTableNum, setTargetTableNum] = useState<number | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [orderBuilderTable, setOrderBuilderTable] = useState<number | null>(null);
  const [filter, setFilter] = useState<"ALL" | "AVAILABLE" | "OCCUPIED" | "ORDER_IN_PROGRESS">("ALL");

  const refresh = useCallback(async () => {
    try {
      const [tableData, settingsData] = await Promise.all([
        api<{ tables: TableSummary[] }>("/api/client/tables"),
        api<RestaurantSettings>("/api/client/settings").catch(() => ({
          name: "MenuFlow Diner",
          slug: "tasty-bites",
          tableCount: 12,
        })),
      ]);
      setTables(tableData.tables);
      setSettings(settingsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not load tables"));
    }
  }, [api]);

  useEffect(() => {
    const timer = setInterval(() => void refresh(), 4000);
    const initial = setTimeout(() => void refresh(), 0);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, [refresh]);

  const totalTableCount = settings?.tableCount || 12;

  // Map active sessions by table number
  const activeSessionByTable = new Map<number, TableSummary>();
  if (tables) {
    for (const t of tables) {
      if (t.status === "OPEN") {
        activeSessionByTable.set(t.tableNumber, t);
      }
    }
  }

  // Get list of currently free table numbers
  const availableTableNumbers = Array.from({ length: totalTableCount }, (_, i) => i + 1).filter(
    (num) => !activeSessionByTable.has(num)
  );

  // Handle clicking a table
  const handleTableClick = (tableNum: number) => {
    const active = activeSessionByTable.get(tableNum);
    if (active) {
      setSelectedId(active.id);
      setSelectedTableNum(tableNum);
    } else {
      setSelectedId(null);
      setSelectedTableNum(tableNum);
      setGuestName("");
      setGuestWhatsApp("");
      setGuestNote("");
      setOrderType("DINE_IN");
      setCreatingForTable(tableNum);
    }
  };

  const handleStartSession = async (tableNum: number) => {
    setActionBusy(true);
    try {
      const res = await api<{ session: any }>("/api/client/tables/manual-open", {
        method: "POST",
        body: JSON.stringify({
          tableNumber: tableNum,
          customerName: guestName.trim() || undefined,
          customerWhatsApp: guestWhatsApp.trim() || undefined,
          note: guestNote.trim() || undefined,
          orderType: orderType ?? undefined,
        }),
      });
      if (res.session) {
        setSelectedId(res.session.id);
        setCreatingForTable(null);
        await refresh();
      }
    } catch (err) {
      alert(t("Failed to start table session: {message}", { message: err instanceof Error ? err.message : String(err) }));
    } finally {
      setActionBusy(false);
    }
  };

  const handleTransferTable = async () => {
    if (!transferringSession || !targetTableNum) return;
    setActionBusy(true);
    try {
      await api(`/api/client/tables/${transferringSession.id}/transfer`, {
        method: "POST",
        body: JSON.stringify({ targetTableNumber: targetTableNum }),
      });
      setTransferringSession(null);
      setTargetTableNum(null);
      await refresh();
    } catch (err) {
      alert(t("Failed to transfer table: {message}", { message: err instanceof Error ? err.message : String(err) }));
    } finally {
      setActionBusy(false);
    }
  };

  const handleQuickRelease = async (e: React.MouseEvent, session: TableSummary) => {
    e.stopPropagation();
    const ok = window.confirm(`Clear Table ${session.tableNumber}? This will immediately mark the table as Available.`);
    if (!ok) return;
    try {
      await api(`/api/client/tables/${session.id}/release`, {
        method: "POST",
      });
      await refresh();
    } catch (err) {
      alert(t("Failed to clear table: {message}", { message: err instanceof Error ? err.message : String(err) }));
    }
  };

  const handleOpenTransferModal = (e: React.MouseEvent, session: TableSummary) => {
    e.stopPropagation();
    setTransferringSession({ id: session.id, tableNumber: session.tableNumber });
    setTargetTableNum(availableTableNumbers.length > 0 ? availableTableNumbers[0] : null);
  };

  const selected = tables?.find((t) => t.id === selectedId) ?? null;

  return (
    <div className="mx-auto max-w-6xl font-sans">
      {selected ? (
        <TableSession
          sessionId={selected.id}
          onClosed={() => {
            setSelectedId(null);
            setSelectedTableNum(null);
            refresh();
          }}
          onBack={() => {
            setSelectedId(null);
            setSelectedTableNum(null);
            refresh();
          }}
        />
      ) : (
        <div className="space-y-6">
          {/* Header & Status Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                {t("Live Tables")}
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground font-medium">
                {t("Real-time table status, customer order tracking, and manual session control")}
              </p>
            </div>

            {/* Status Legend */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setFilter(filter === "AVAILABLE" ? "ALL" : "AVAILABLE")}
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  filter === "AVAILABLE"
                    ? "bg-emerald-100 text-emerald-900 ring-2 ring-emerald-600"
                    : "bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <span>{t("Available")}</span>
              </button>

              <button
                onClick={() => setFilter(filter === "OCCUPIED" ? "ALL" : "OCCUPIED")}
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  filter === "OCCUPIED"
                    ? "bg-rose-100 text-rose-900 ring-2 ring-rose-600"
                    : "bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300"
                }`}
              >
                <span className="size-2.5 rounded-full bg-rose-500" />
                <span>{t("Occupied")}</span>
              </button>

              <button
                onClick={() =>
                  setFilter(
                    filter === "ORDER_IN_PROGRESS" ? "ALL" : "ORDER_IN_PROGRESS"
                  )
                }
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  filter === "ORDER_IN_PROGRESS"
                    ? "bg-sky-100 text-sky-900 ring-2 ring-sky-600"
                    : "bg-sky-50/70 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300"
                }`}
              >
                <span className="size-2.5 rounded-full bg-sky-500" />
                <span>{t("Order In Progress")}</span>
              </button>

              <button
                onClick={refresh}
                className="flex size-9 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground transition-colors"
                title={t("Refresh")}
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-destructive/10 p-4 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          {/* Grid of Tables 1 to N */}
          {tables === null ? (
            <div className="flex items-center justify-center gap-2 py-20 text-xs text-muted-foreground">
              <Loader2 size={20} className="animate-spin text-emerald-600" />
              {t("Loading live tables…")}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {Array.from({ length: totalTableCount }, (_, i) => i + 1).map(
                (tableNum) => {
                  const session = activeSessionByTable.get(tableNum);
                  const isOccupied = Boolean(session);
                  const hasActiveOrders = Boolean(
                    session && session.orderCount > 0 && !session.paymentReceived
                  );

                  let statusType: "AVAILABLE" | "OCCUPIED" | "ORDER_IN_PROGRESS" =
                    "AVAILABLE";
                  if (hasActiveOrders) statusType = "ORDER_IN_PROGRESS";
                  else if (isOccupied) statusType = "OCCUPIED";

                  if (filter !== "ALL" && filter !== statusType) return null;

                  return (
                    <div
                      key={tableNum}
                      onClick={() => handleTableClick(tableNum)}
                      className={cn(
                        "group relative flex flex-col justify-between rounded-3xl p-5 border shadow-sm transition-all duration-200 cursor-pointer select-none hover:-translate-y-1 hover:shadow-lg min-h-[160px]",
                        statusType === "AVAILABLE" &&
                          "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/40 hover:border-emerald-500",
                        statusType === "OCCUPIED" &&
                          "bg-rose-50/60 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-800/40 hover:border-rose-500",
                        statusType === "ORDER_IN_PROGRESS" &&
                          "bg-sky-50/70 dark:bg-sky-950/20 border-sky-200/80 dark:border-sky-800/40 hover:border-sky-500"
                      )}
                    >
                      {/* Badge on top-right for orders count */}
                      {statusType === "ORDER_IN_PROGRESS" && session && (
                        <div className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-rose-500 text-[11px] font-extrabold text-white shadow-md">
                          {session.orderCount}
                        </div>
                      )}

                      {/* Table Number & Status Label */}
                      <div className="flex items-start justify-between">
                        <div>
                          <p
                            className={cn(
                              "text-2xl font-black tracking-tight",
                              statusType === "AVAILABLE" && "text-emerald-950 dark:text-emerald-100",
                              statusType === "OCCUPIED" && "text-rose-950 dark:text-rose-100",
                              statusType === "ORDER_IN_PROGRESS" && "text-sky-950 dark:text-sky-100"
                            )}
                          >
                            {t("Table {num}", { num: tableNum })}
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 text-xs font-bold capitalize",
                              statusType === "AVAILABLE" && "text-emerald-700 dark:text-emerald-400",
                              statusType === "OCCUPIED" && "text-rose-700 dark:text-rose-400",
                              statusType === "ORDER_IN_PROGRESS" && "text-sky-700 dark:text-sky-400"
                            )}
                          >
{statusType === "AVAILABLE"
  ? t("Available")
  : statusType === "OCCUPIED"
    ? t("Occupied")
    : t("Order In Progress")}
                          </p>
                          {session && statusType !== "AVAILABLE" && (
                            <span className="inline-flex mt-0.5 rounded bg-slate-200/70 dark:bg-slate-700/50 px-1.5 py-[1px] text-[10px] font-bold text-slate-700 dark:text-slate-300">
                              {t(ORDER_TYPE_LABEL[session.orderType] ?? "Dine In")}
                            </span>
                          )}
                        </div>

                        <div
                          className={cn(
                            "flex size-8 items-center justify-center rounded-xl",
                            statusType === "AVAILABLE" && "bg-emerald-200/50 text-emerald-800 dark:bg-emerald-800/50 dark:text-emerald-200",
                            statusType === "OCCUPIED" && "bg-rose-200/50 text-rose-800 dark:bg-rose-800/50 dark:text-rose-200",
                            statusType === "ORDER_IN_PROGRESS" && "bg-sky-200/50 text-sky-800 dark:bg-sky-800/50 dark:text-sky-200"
                          )}
                        >
                          {statusType === "AVAILABLE" ? (
                            <Armchair size={16} />
                          ) : statusType === "OCCUPIED" ? (
                            <Users size={16} />
                          ) : (
                            <ShoppingBag size={16} />
                          )}
                        </div>
                      </div>

                      {/* Quick actions: place order on behalf of guest + session controls */}
                      <div className="mt-2 flex items-center gap-1.5 opacity-90 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOrderBuilderTable(tableNum);
                          }}
                          className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                          title={t("Place an order on behalf of a guest")}
                        >
                          {t("+ Order")}
                        </button>
                        {session && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => handleOpenTransferModal(e, session)}
                              className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-border px-2 py-0.5 text-[10px] font-bold text-foreground hover:bg-muted shadow-xs transition-colors"
                              title={t("Move session to another table")}
                            >
                              {t("Transfer")}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleQuickRelease(e, session)}
                              className="rounded-lg bg-white/80 dark:bg-slate-900/80 border border-border px-2 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 shadow-xs transition-colors"
                              title={t("Clear table session immediately")}
                            >
                              {t("Clear Table")}
                            </button>
                          </>
                        )}
                      </div>

                      {/* Bottom details / bill total */}
                      <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between">
                        {session ? (
                          <>
                            <span className="truncate text-xs text-muted-foreground font-medium">
                              {session.customerName || t("Guest")}
                            </span>
                            <span className="text-xs font-extrabold text-foreground">
                              {formatPrice(session.billTotal)}
                            </span>
                          </>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-400/80">
                            {t("+ Click to Open")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* New Manual Session Dialog for Available Table */}
          {creatingForTable !== null && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
              <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-6 shadow-2xl text-left">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                    <Armchair size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">
                      {t("Open Table {num}", { num: creatingForTable })}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t("Start a dining session to take orders or seat guests")}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">
                      {t("Guest Name (Optional)")}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">
                      {t("WhatsApp / Phone (Optional)")}
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={guestWhatsApp}
                      onChange={(e) => setGuestWhatsApp(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">
                      {t("Note / Request (Optional)")}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Window seat, Birthday, High chair"
                      value={guestNote}
                      onChange={(e) => setGuestNote(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">
                      {t("Order Type")}
                    </label>
                    <div className="flex gap-2">
                      {ORDER_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setOrderType(type)}
                          className={cn(
                            "flex-1 rounded-xl border py-2.5 text-xs font-bold transition-all",
                            orderType === type
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-border bg-background text-muted-foreground hover:border-emerald-500"
                          )}
                        >
                          {t(ORDER_TYPE_LABEL[type])}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex gap-2">
                  <button
                    disabled={actionBusy}
                    onClick={() => setCreatingForTable(null)}
                    className="flex-1 rounded-xl border border-border py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                  >
{t("Cancel")}
                  </button>
                  <button
                    disabled={actionBusy || !targetTableNum || availableTableNumbers.length === 0}
                    onClick={handleTransferTable}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {actionBusy ? t("Transferring…") : t("Move to Table {num}", { num: targetTableNum ?? "" })}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick Transfer Table Dialog */}
          {transferringSession !== null && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
              <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-6 shadow-2xl text-left">
                <h3 className="text-lg font-bold text-foreground">
                  {t("Transfer Table {num}", { num: transferringSession.tableNumber })}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("Move this active session and all its orders to another available table. Table {num} will immediately become free.", { num: transferringSession.tableNumber })}
                </p>

                {availableTableNumbers.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-destructive/10 p-3 text-xs text-destructive font-semibold text-center">
                    {t("No available tables to transfer to right now.")}
                  </p>
                ) : (
                  <div className="mt-4">
                    <label className="text-xs font-bold text-muted-foreground block mb-2">
                      {t("Select Target Table:")}
                    </label>
                    <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                      {availableTableNumbers.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setTargetTableNum(num)}
                          className={cn(
                            "rounded-xl border py-2.5 text-xs font-bold transition-all",
                            targetTableNum === num
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                              : "border-border bg-background hover:border-emerald-500 text-foreground"
                          )}
                        >
                          {t("Table {num}", { num })}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex gap-2">
                  <button
                    disabled={actionBusy}
                    onClick={() => {
                      setTransferringSession(null);
                      setTargetTableNum(null);
                    }}
                    className="flex-1 rounded-xl border border-border py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={actionBusy || !targetTableNum || availableTableNumbers.length === 0}
                    onClick={handleTransferTable}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {actionBusy ? "Transferring…" : `Move to Table ${targetTableNum ?? ""}`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Place order on behalf of guest */}
          <ManagerOrderBuilder
            open={orderBuilderTable !== null}
            tableNumber={orderBuilderTable ?? undefined}
            onClose={() => setOrderBuilderTable(null)}
            onPlaced={() => void refresh()}
          />
        </div>
      )}
    </div>
  );
}