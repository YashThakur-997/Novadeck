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
import type { TableSummary } from "@/lib/order-api";
import { formatPrice } from "@/lib/order-api";
import TableSession from "./table-session";
import { cn } from "@/lib/utils";

interface RestaurantSettings {
  name: string;
  slug: string;
  tableCount: number;
}

export default function LiveTables() {
  const { api } = useAuth();
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTableNum, setSelectedTableNum] = useState<number | null>(null);
  const [creatingForTable, setCreatingForTable] = useState<number | null>(null);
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
      setError(err instanceof Error ? err.message : "Could not load tables");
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

  // Handle clicking a table
  const handleTableClick = (tableNum: number) => {
    const active = activeSessionByTable.get(tableNum);
    if (active) {
      setSelectedId(active.id);
      setSelectedTableNum(tableNum);
    } else {
      // Prompt creating new session for this table
      setSelectedId(null);
      setSelectedTableNum(tableNum);
      setCreatingForTable(tableNum);
    }
  };

  const handleStartSession = async (tableNum: number) => {
    if (!settings?.slug) return;
    try {
      const res = await fetch(`/api/${settings.slug}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableNumber: tableNum }),
      });
      const data = await res.json();
      if (data.session) {
        setSelectedId(data.session.id);
        setCreatingForTable(null);
        refresh();
      }
    } catch (err) {
      alert("Failed to start table session: " + String(err));
    }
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
          }}
        />
      ) : (
        <div className="space-y-6">
          {/* Header & Status Legend matching Screen 1 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                Live Tables
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground font-medium">
                Real-time table status, incoming rounds and counter billing
              </p>
            </div>

            {/* Status Legend matching Screen 1 */}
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
                <span>Available</span>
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
                <span>Occupied</span>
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
                <span>Order In Progress</span>
              </button>

              <button
                onClick={refresh}
                className="flex size-9 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground transition-colors"
                title="Refresh"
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

          {/* Grid of Tables 1 to N matching Reference Screen 1 */}
          {tables === null ? (
            <div className="flex items-center justify-center gap-2 py-20 text-xs text-muted-foreground">
              <Loader2 size={20} className="animate-spin text-emerald-600" />
              Loading live tables…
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
                        "group relative flex flex-col justify-between rounded-3xl p-5 border shadow-sm transition-all duration-200 cursor-pointer select-none hover:-translate-y-1 hover:shadow-lg min-h-[140px]",
                        statusType === "AVAILABLE" &&
                          "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/40 hover:border-emerald-500",
                        statusType === "OCCUPIED" &&
                          "bg-rose-50/60 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-800/40 hover:border-rose-500",
                        statusType === "ORDER_IN_PROGRESS" &&
                          "bg-sky-50/70 dark:bg-sky-950/20 border-sky-200/80 dark:border-sky-800/40 hover:border-sky-500"
                      )}
                    >
                      {/* Badge on top-right for orders count matching Screen 1 (e.g. '2' or '1') */}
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
                            {tableNum}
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
                              ? "Available"
                              : statusType === "OCCUPIED"
                                ? "Occupied"
                                : "Order"}
                          </p>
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

                      {/* Bottom details / bill total */}
                      <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between">
                        {session ? (
                          <>
                            <span className="truncate text-xs text-muted-foreground font-medium">
                              {session.customerName || "Guest"}
                            </span>
                            <span className="text-xs font-extrabold text-foreground">
                              {formatPrice(session.billTotal)}
                            </span>
                          </>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-400/80">
                            Ready for guests
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* New Session Dialog for Available Table */}
          {creatingForTable !== null && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
              <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-6 shadow-2xl text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 mb-3">
                  <Armchair size={28} />
                </div>
                <h3 className="text-lg font-bold text-foreground">
                  Open Table {creatingForTable}?
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Start a dining session for Table {creatingForTable} to take orders or seat guests.
                </p>

                <div className="mt-6 flex gap-2">
                  <button
                    onClick={() => setCreatingForTable(null)}
                    className="flex-1 rounded-xl border border-border py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleStartSession(creatingForTable)}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    Open Table
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}