"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Loader2, Users } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { TableSummary } from "@/lib/order-api";
import { formatPrice } from "@/lib/order-api";
import TableSession from "./table-session";
import { cn } from "@/lib/utils";

export default function LiveTables() {
  const { api } = useAuth();
  const [tables, setTables] = useState<TableSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ tables: TableSummary[] }>("/api/client/tables");
      setTables(data.tables);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load tables");
    }
  }, [api]);

  useEffect(() => {
    const timer = setInterval(() => void refresh(), 3000);
    const initial = setTimeout(() => void refresh(), 0);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, [refresh]);

  const selected = tables?.find((t) => t.id === selectedId) ?? null;
  const live = tables?.filter((t) => t.status === "OPEN") ?? [];
  const completed = tables?.filter((t) => t.status === "CLOSED") ?? [];

  const handleClosed = () => {
    setSelectedId(null);
    refresh();
  };

  const renderCard = (table: TableSummary) => {
    const isClosed = table.status === "CLOSED";
    return (
      <button
        key={table.id}
        onClick={() => setSelectedId(table.id)}
        className="group rounded-2xl border border-border bg-background p-4 text-left shadow-sm transition-shadow hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xl font-bold tracking-tight">
              Table {table.tableNumber}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {table.customerName || "Guest"}
            </p>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              isClosed
                ? table.paymentReceived
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-muted text-muted-foreground"
                : table.paymentReceived
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-amber-500/10 text-amber-600"
            )}
          >
            {isClosed ? "Closed" : table.paymentReceived ? "Paid" : "Unpaid"}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {table.orderCount} round
            {table.orderCount !== 1 ? "s" : ""}
          </span>
          <span className="font-bold">{formatPrice(table.billTotal)}</span>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {new Date(table.latestActivity).toLocaleTimeString("en-IN", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
          <ChevronRight
            size={15}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </div>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Live Tables</h2>
          <p className="text-sm text-muted-foreground">
            {tables === null
              ? "Loading…"
              : live.length === 0 && completed.length === 0
                ? "No tables yet today"
                : `${live.length} live table${live.length !== 1 ? "s" : ""}${
                    completed.length > 0
                      ? ` · ${completed.length} completed today`
                      : ""
                  }`}
          </p>
        </div>
        <button
          onClick={refresh}
          className={cn(
            "rounded-xl border border-border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
          )}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {selected ? (
        <TableSession
          sessionId={selected.id}
          onClosed={handleClosed}
          onBack={() => setSelectedId(null)}
        />
      ) : tables === null ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border py-16 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          Loading live tables…
        </div>
      ) : live.length === 0 && completed.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted">
            <Users size={20} className="text-muted-foreground" />
          </span>
          <p className="mt-3 font-semibold">No tables yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            New orders will appear here as customers scan and order.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {live.length > 0 && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                Live
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {live.map(renderCard)}
              </div>
            </section>
          )}

          {completed.length > 0 && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                Completed today
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {completed.map(renderCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}