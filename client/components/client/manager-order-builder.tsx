"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Armchair,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  computeBillBreakdown,
  formatPrice,
  ORDER_STATUS_FLOW,
  ORDER_TYPES,
  ORDER_TYPE_LABEL,
  type OrderStatus,
  type OrderType,
} from "@/lib/order-api";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface MenuItem {
  id: string;
  name: string;
  description?: string | null;
  price: string;
  imageUrl?: string | null;
  isAvailable: boolean;
  categoryId?: string | null;
  category?: { id: string; name: string } | null;
}

interface OpenTableInfo {
  tableNumber: number;
  status: string;
  orderType?: string | null;
}

export default function ManagerOrderBuilder({
  open,
  onClose,
  tableNumber,
  onPlaced,
}: {
  open: boolean;
  onClose: () => void;
  tableNumber?: number;
  onPlaced?: () => void;
}) {
  const { api } = useAuth();
  const { t } = useI18n();

  const [items, setItems] = useState<MenuItem[]>([]);
  const [tableCount, setTableCount] = useState(20);
  const [openTables, setOpenTables] = useState<Set<number>>(new Set());
  const [openTableTypes, setOpenTableTypes] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ orderNumber: string; billTotal: string } | null>(null);

  const [selectedTable, setSelectedTable] = useState<number | null>(tableNumber ?? null);
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsApp, setCustomerWhatsApp] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<OrderStatus>("RECEIVED");
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [menuData, settingsData, tablesData] = await Promise.all([
        api<MenuItem[]>("/api/client/items").catch(() => [] as MenuItem[]),
        api<{ tableCount?: number }>("/api/client/settings").catch(() => ({ tableCount: undefined })),
        api<{ tables: OpenTableInfo[] }>("/api/client/tables").catch(() => null),
      ]);
      setItems((menuData ?? []).filter((i) => i.isAvailable));
      if (settingsData?.tableCount) setTableCount(settingsData.tableCount);
      const openNums = new Set((tablesData?.tables ?? []).filter((t) => t.status === "OPEN").map((t) => t.tableNumber));
      const typeMap: Record<number, string> = {};
      for (const t of tablesData?.tables ?? []) {
        if (t.status === "OPEN" && t.orderType) typeMap[t.tableNumber] = t.orderType;
      }
      setOpenTables(openNums);
      setOpenTableTypes(typeMap);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!open) return;
    setSelectedTable(tableNumber ?? null);
    setCart({});
    setCustomerName("");
    setCustomerWhatsApp("");
    setNote("");
    setStatus("RECEIVED");
    setOrderType("DINE_IN");
    setDone(null);
    setError(null);
    void load();
  }, [open, tableNumber, load]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (item.category) map.set(item.category.id, item.category.name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory && item.categoryId !== activeCategory) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, activeCategory]);

  const cartRows = useMemo(
    () =>
      Object.entries(cart)
        .map(([menuItemId, quantity]) => {
          const item = items.find((i) => i.id === menuItemId);
          return item ? { item, quantity } : null;
        })
        .filter((r): r is { item: MenuItem; quantity: number } => r !== null),
    [cart, items]
  );

  const cartCount = cartRows.reduce((sum, r) => sum + r.quantity, 0);
  const subtotal = cartRows.reduce((sum, r) => sum + Number(r.item.price) * r.quantity, 0);
  const breakdown = computeBillBreakdown(subtotal);

  const addToCart = (id: string) =>
    setCart((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  const removeFromCart = (id: string) =>
    setCart((prev) => {
      const next = { ...prev };
      const qty = (next[id] ?? 0) - 1;
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });

  const hasOpenSession = selectedTable !== null && openTables.has(selectedTable);
  const openSessionType =
    hasOpenSession && selectedTable !== null ? openTableTypes[selectedTable] : undefined;

  const handlePlace = async () => {
    if (!selectedTable || cartRows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ order: { id: string }; session?: { billTotal: string } }>(
        "/api/client/orders",
        {
          method: "POST",
          body: JSON.stringify({
            tableNumber: selectedTable,
            items: cartRows.map((r) => ({ menuItemId: r.item.id, quantity: r.quantity })),
            note: note.trim() || undefined,
            status,
            customerName: hasOpenSession && !customerName ? undefined : customerName.trim() || undefined,
            customerWhatsApp: hasOpenSession && !customerWhatsApp ? undefined : customerWhatsApp.trim() || undefined,
            orderType: openSessionType ?? orderType,
          }),
        }
      );
      setDone({
        orderNumber: (res.order?.id ?? "").slice(-4).toUpperCase(),
        billTotal: res.session?.billTotal ?? "0",
      });
      setCart({});
      onPlaced?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not place the order"));
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                {t("New Order (for Guest)")}
              </h2>
              <p className="text-xs text-slate-500">
                {t("Place an order on behalf of a customer — a session is opened automatically if the table is free.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center px-6">
            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">{t("Order Placed!")}</h3>
            <p className="text-sm text-slate-500 max-w-sm">
              {t("Order #{id} has been sent to the kitchen for Table {table}. Bill:", {
                id: done.orderNumber,
                table: selectedTable ?? "",
              })}{" "}
              <span className="font-bold text-slate-800">{formatPrice(done.billTotal)}</span>
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDone(null);
                  setSelectedTable(null);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                {t("Place Another Order")}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                {t("Done")}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px]">
            {/* ── Left: table + menu picker ── */}
            <div className="overflow-y-auto p-5 space-y-5">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-xs text-slate-500">
                  <Loader2 size={18} className="animate-spin text-emerald-600" />
                  {t("Loading menu…")}
                </div>
              ) : (
                <>
                  {/* Table picker */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                      {t("Serving Table")}
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                      {Array.from({ length: tableCount }, (_, i) => i + 1).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setSelectedTable(num)}
                          className={cn(
                            "relative rounded-xl border px-1 py-2.5 text-xs font-bold transition-all",
                            selectedTable === num
                              ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                              : openTables.has(num)
                                ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500"
                                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-500"
                          )}
                        >
                          {num}
                          {openTables.has(num) && (
                            <span
                              className={cn(
                                "absolute -top-1.5 -right-1.5 rounded-full px-1 text-[9px] font-extrabold",
                                selectedTable === num
                                  ? "bg-white text-emerald-700"
                                  : "bg-amber-400 text-white"
                              )}
                            >
                              {t("OPEN")}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 font-medium">
                      {hasOpenSession
                        ? t("Table {num} has an active session — this order will be added to it.", { num: selectedTable })
                        : selectedTable
                          ? t("Table {num} is free — a session will be opened automatically.", { num: selectedTable })
                          : t("Pick a table to start.")}
                    </p>
                  </div>

                  {/* Guest identity — only when no open session */}
                  {!hasOpenSession && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">
                          {t("Guest Name (Optional)")}
                        </label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Rahul Sharma"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">
                          {t("WhatsApp / Phone (Optional)")}
                        </label>
                        <input
                          type="tel"
                          value={customerWhatsApp}
                          onChange={(e) => setCustomerWhatsApp(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* Order type */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                      {t("Order Type")}
                    </label>
                    {openSessionType ? (
                      <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">
                        {t("Table {num} already has an active {type} session — new orders will follow it.", {
                          num: selectedTable ?? "",
                          type: t(ORDER_TYPE_LABEL[openSessionType as OrderType] ?? openSessionType),
                        })}
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {ORDER_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setOrderType(type)}
                            className={cn(
                              "rounded-xl border px-2 py-2 text-xs font-bold transition-all",
                              orderType === type
                                ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-600 hover:border-emerald-500"
                            )}
                          >
                            {t(ORDER_TYPE_LABEL[type])}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Search + categories */}
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search menu items…"
                        className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    {categories.length > 0 && (
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setActiveCategory(null)}
                          className={cn(
                            "shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-all",
                            activeCategory === null
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:border-emerald-500"
                          )}
                        >
                          {t("All")}
                        </button>
                        {categories.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setActiveCategory(activeCategory === c.id ? null : c.id)}
                            className={cn(
                              "shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-all",
                              activeCategory === c.id
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : "border-slate-200 bg-white text-slate-600 hover:border-emerald-500"
                            )}
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Menu items */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredItems.map((item) => {
                      const qty = cart[item.id] ?? 0;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                            {item.description && (
                              <p className="truncate text-[11px] text-slate-500">{item.description}</p>
                            )}
                            <p className="text-xs font-extrabold text-emerald-700 mt-0.5">
                              {formatPrice(item.price)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {qty > 0 ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(item.id)}
                                  className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="w-6 text-center text-sm font-extrabold text-slate-900">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => addToCart(item.id)}
                                  className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                                >
                                  <Plus size={13} />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(item.id)}
                                className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 transition-colors"
                              >
                                <Plus size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {filteredItems.length === 0 && (
                      <p className="col-span-full py-10 text-center text-xs text-slate-400">
                        {t("No menu items match your search.")}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* ── Right: cart + place order ── */}
            <div className="flex flex-col border-l border-slate-100 bg-slate-50/60">
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <ShoppingBag size={14} className="text-emerald-600" />
                    {t("Cart ({count})", { count: cartCount })}
                  </h3>
                  {cartCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart({})}
                      className="text-[11px] font-bold text-rose-500 hover:text-rose-600"
                    >
                      {t("Clear")}
                    </button>
                  )}
                </div>

                {cartRows.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-[11px] text-slate-400">
                    <Armchair size={22} className="mx-auto mb-1.5 text-slate-300" />
                    {t("No items added yet.")}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {cartRows.map(({ item, quantity }) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">
                            {quantity}× {item.name}
                          </p>
                          <p className="text-slate-500">
                            {formatPrice(Number(item.price) * quantity)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>{t("Items Subtotal")}</span>
                    <span className="font-semibold text-slate-900">{formatPrice(breakdown.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{t("Restaurant GST (5%)")}</span>
                    <span className="font-semibold text-slate-900">{formatPrice(breakdown.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between items-baseline border-t border-slate-100 pt-1.5">
                    <span className="font-bold text-slate-900">{t("Total")}</span>
                    <span className="text-lg font-extrabold text-slate-900">{formatPrice(breakdown.total)}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 p-4 space-y-3 bg-white">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">
                    {t("Kitchen Notes (Optional)")}
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Extra spicy, no onions…"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">
                    {t("Starting Status")}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as OrderStatus)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {ORDER_STATUS_FLOW.map((s) => (
                      <option key={s} value={s}>
                        {t(s)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={busy || cartCount === 0 || !selectedTable}
                  onClick={handlePlace}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {busy ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      {t("Placing order…")}
                    </>
                  ) : (
                    <>
                      <ClipboardList size={15} />
                      {t("Place Order")}
                      {selectedTable ? t(" · Table {num}", { num: selectedTable }) : ""}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}