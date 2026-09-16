"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  Percent,
  Plus,
  Receipt,
  Save,
  Send,
  Sparkles,
  Tag,
  User,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  computeBillBreakdown,
  computeCartTotal,
  computeSessionBreakdown,
  formatPrice,
  invoicePdfUrl,
  ORDER_STATUS_FLOW,
  ORDER_TYPES,
  ORDER_TYPE_LABEL,
  type Order,
  type OrderStatus,
  type OrderType,
  type TableSession,
} from "@/lib/order-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ManagerOrderBuilder from "./manager-order-builder";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<OrderStatus, { bg: string; text: string; label: string }> = {
  RECEIVED: { bg: "bg-slate-100 text-slate-700 border-slate-300", text: "text-slate-700", label: "Received" },
  CONFIRMED: { bg: "bg-blue-50 text-blue-700 border-blue-200", text: "text-blue-700", label: "Confirmed" },
  PREPARING: { bg: "bg-amber-50 text-amber-700 border-amber-200", text: "text-amber-700", label: "Preparing" },
  READY: { bg: "bg-purple-50 text-purple-700 border-purple-200", text: "text-purple-700", label: "Ready" },
  SERVED: { bg: "bg-emerald-50 text-emerald-700 border-emerald-200", text: "text-emerald-700", label: "Served" },
  REJECTED: { bg: "bg-red-50 text-red-700 border-red-200", text: "text-red-700", label: "Rejected" },
};

type ViewMode = "BILL" | "ORDER_DETAILS" | "ORDER_STATUS" | "PAYMENT" | "COMPLETED";

export default function TableSession({
  sessionId,
  onBack,
  onClosed,
}: {
  sessionId: string;
  onBack: () => void;
  onClosed: () => void;
}) {
  const { api } = useAuth();
  const { t } = useI18n();
  const [session, setSession] = useState<TableSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState("");
  const [restaurantSlug, setRestaurantSlug] = useState("");

  // Views & Selection
  const [viewMode, setViewMode] = useState<ViewMode>("BILL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Discount state
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [tempDiscount, setTempDiscount] = useState<string>("");

  // Table transfer & manual controls
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [editDetailsModalOpen, setEditDetailsModalOpen] = useState(false);
  const [targetTableNum, setTargetTableNum] = useState<number | null>(null);
  const [availableTables, setAvailableTables] = useState<number[]>([]);
  const [totalTableCount, setTotalTableCount] = useState<number>(12);

  // Payment Form State
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsApp, setCustomerWhatsApp] = useState("");
  const [sessionNote, setSessionNote] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [sendWhatsAppOnPayment, setSendWhatsAppOnPayment] = useState(true);

  // Notes state
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [closeOpen, setCloseOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const seededRef = useRef(false);

  // Live copy of the session for the auto-advance timer so it always checks
  // the latest status instead of a stale closure.
  const sessionRef = useRef<TableSession | null>(null);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);
  const confirmTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    const timers = confirmTimersRef.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  const load = useCallback(async () => {
    try {
      const [data, tableData] = await Promise.all([
        api<{ session: TableSession }>(`/api/client/tables/${sessionId}`),
        api<{ tables: { tableNumber: number; status: string }[] }>("/api/client/tables").catch(() => null),
      ]);
      setSession(data.session);
      if (data.session.status === "CLOSED") {
        setViewMode("COMPLETED");
      }
      if (tableData?.tables) {
        const occupied = new Set(
          tableData.tables.filter((t) => t.status === "OPEN" && t.tableNumber !== data.session.tableNumber).map((t) => t.tableNumber)
        );
        const free = Array.from({ length: totalTableCount }, (_, i) => i + 1).filter((n) => !occupied.has(n));
        setAvailableTables(free);
      }
      if (!seededRef.current) {
        seededRef.current = true;
        setCustomerName(data.session.customerName ?? "");
        setCustomerWhatsApp(data.session.customerWhatsApp ?? "");
        setSessionNote(data.session.note ?? "");
        setPaymentMethod(data.session.paymentMethod ?? "UPI");
        setOrderType((data.session.orderType as OrderType) ?? "DINE_IN");
        const next: Record<string, string> = {};
        data.session.orders.forEach((o) => {
          next[o.id] = o.note ?? "";
        });
        setNotes((prev) => ({ ...next, ...prev }));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not load table"));
    } finally {
      setLoading(false);
    }
  }, [api, sessionId, totalTableCount]);

  useEffect(() => {
    const initial = setTimeout(() => void load(), 0);
    return () => clearTimeout(initial);
  }, [load]);

  useEffect(() => {
    api<{ name: string; slug: string; tableCount?: number }>("/api/client/settings")
      .then((s) => {
        setRestaurantName(s.name ?? "");
        setRestaurantSlug(s.slug ?? "");
        if (s.tableCount) setTotalTableCount(s.tableCount);
      })
      .catch(() => {});
  }, [api]);

  const handleTransfer = async () => {
    if (!targetTableNum) return;
    setAction("transfer");
    try {
      const data = await api<{ session: TableSession }>(
        `/api/client/tables/${sessionId}/transfer`,
        {
          method: "POST",
          body: JSON.stringify({ targetTableNumber: targetTableNum }),
        }
      );
      setSession(data.session);
      setTransferModalOpen(false);
      setTargetTableNum(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not transfer table"));
    } finally {
      setAction(null);
    }
  };

  const handleRelease = async () => {
    const ok = window.confirm(
      `Clear Table ${session?.tableNumber}? This will immediately mark the table as Available and free for guests.`
    );
    if (!ok) return;
    setAction("release");
    try {
      await api(`/api/client/tables/${sessionId}/release`, {
        method: "POST",
      });
      onClosed();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not release table"));
      setAction(null);
    }
  };

  const handleSaveDetails = async () => {
    setAction("saveDetails");
    try {
      const data = await api<{ session: TableSession }>(
        `/api/client/tables/${sessionId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            customerName: customerName.trim() || null,
            customerWhatsApp: customerWhatsApp.trim() || null,
            note: sessionNote.trim() || null,
            orderType,
          }),
        }
      );
      setSession(data.session);
      setEditDetailsModalOpen(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not save details"));
    } finally {
      setAction(null);
    }
  };

  const replaceOrder = (updated: Order) =>
    setSession((prev) =>
      prev
        ? { ...prev, orders: prev.orders.map((o) => (o.id === updated.id ? updated : o)) }
        : prev
    );

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    setAction(`status:${orderId}:${status}`);
    try {
      const data = await api<{ order: Order }>(
        `/api/client/tables/${sessionId}/orders/${orderId}`,
        { method: "PATCH", body: JSON.stringify({ status }) }
      );
      replaceOrder(data.order);
      setError(null);

      // Auto-advance CONFIRMED → PREPARING after 5 seconds so the kitchen
      // ticket flows into the cooking stage without an extra click. Skips if
      // the order was already moved past CONFIRMED by then.
      if (status === "CONFIRMED") {
        const timer = setTimeout(() => {
          void (async () => {
            const current = sessionRef.current?.orders.find((o) => o.id === orderId);
            if (current?.status === "CONFIRMED") {
              await updateOrderStatus(orderId, "PREPARING");
            }
          })();
        }, 5000);
        confirmTimersRef.current[orderId] = timer;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not update order"));
    } finally {
      setAction(null);
    }
  };

  const updateOrderNote = async (orderId: string) => {
    const note = notes[orderId] ?? "";
    setAction(`note:${orderId}`);
    try {
      const data = await api<{ order: Order }>(
        `/api/client/tables/${sessionId}/orders/${orderId}`,
        { method: "PATCH", body: JSON.stringify({ note }) }
      );
      replaceOrder(data.order);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not save note"));
    } finally {
      setAction(null);
    }
  };

  const saveCustomer = async () => {
    setAction("customer");
    try {
      const data = await api<{ session: TableSession }>(
        `/api/client/tables/${sessionId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            customerName: customerName || undefined,
            customerWhatsApp: customerWhatsApp || undefined,
          }),
        }
      );
      setSession(data.session);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Could not save customer details")
      );
    } finally {
      setAction(null);
    }
  };

  const handleConfirmAndPay = async () => {
    setAction("payment");
    try {
      const data = await api<{ session: TableSession }>(
        `/api/client/tables/${sessionId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            customerName: customerName || undefined,
            customerWhatsApp: customerWhatsApp || undefined,
            paymentReceived: true,
            paymentMethod,
            orderType,
          }),
        }
      );
      setSession(data.session);
      setError(null);

      // Trigger WhatsApp if requested
      if (sendWhatsAppOnPayment && customerWhatsApp) {
        sendWhatsApp();
      }

      setViewMode("COMPLETED");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not record payment"));
    } finally {
      setAction(null);
    }
  };

  const sendWhatsApp = () => {
    if (!session) return;
    const digits = (session.customerWhatsApp ?? customerWhatsApp).replace(/\D/g, "");
    if (!digits) return;
    const url = invoicePdfUrl(restaurantSlug, session.id);
    const text = `${restaurantName || "MenuFlow Restaurant"} — Invoice\nTable ${session.tableNumber}\nTotal Paid: ${formatPrice(discountedTotal)}\nPaid via: ${paymentMethod}\n\nDownload Your Bill: ${url}\n\nThank you for dining with us!`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const downloadInvoice = async () => {
    if (!session) return;
    setAction("invoice");
    try {
      const raw = localStorage.getItem("nexasaas_auth");
      const token = raw ? ((JSON.parse(raw) as { token?: string }).token ?? "") : "";
      const res = await fetch(`/api/client/tables/${session.id}/invoice.pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Could not generate the invoice");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-table-${session.tableNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not download invoice"));
    } finally {
      setAction(null);
    }
  };

  const closeSession = async () => {
    setAction("close");
    try {
      await api(`/api/client/tables/${sessionId}/close`, {
        method: "POST",
        body: JSON.stringify({
          customerName: customerName || undefined,
          customerWhatsApp: customerWhatsApp || undefined,
          paymentMethod,
        }),
      });
      setCloseOpen(false);
      onClosed();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not close session"));
      setAction(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-16 text-sm text-slate-500 bg-white">
        <Loader2 size={18} className="animate-spin text-emerald-600" />
        {t("Loading table session…")}
      </div>
    );
  }

  if (!session) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-slate-500">
          {error ?? t("This table session is no longer available.")}
        </p>
        <Button variant="outline" className="mt-4" onClick={onBack}>
          {t("Back to tables")}
        </Button>
      </div>
    );
  }

  const breakdown = computeSessionBreakdown(session, discountPercent);
  const discountAmount = breakdown.discount;
  const discountedSubtotal = Math.max(0, breakdown.subtotal - discountAmount);
  const discountedTax = breakdown.taxAmount;
  const discountedTotal = breakdown.total;

  const selectedOrder = session.orders.find((o) => o.id === selectedOrderId) ?? session.orders[0];

  // --------------------------------------------------------------------------
  // SCREEN 2: ORDER DETAILS (Reception)
  // --------------------------------------------------------------------------
  if (viewMode === "ORDER_DETAILS" && selectedOrder) {
    const orderIndex = session.orders.findIndex((o) => o.id === selectedOrder.id);
    const orderSubtotal = computeCartTotal(
      selectedOrder.items.map((it) => ({ price: it.price, quantity: it.quantity }))
    );

    return (
      <div className="max-w-2xl mx-auto space-y-5 animate-in fade-in duration-200">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("BILL")}
            className="text-slate-600 hover:text-slate-900 -ml-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t("Back to Table Bill")}
          </Button>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {t("Table {num}", { num: session.tableNumber })}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">
                  {t("Order #{id}", { id: selectedOrder.id.slice(-4).toUpperCase() })}
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  {t("(Round {n})", { n: orderIndex + 1 })}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {t("Placed at")} {new Date(selectedOrder.createdAt).toLocaleTimeString("en-IN", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold",
                STATUS_STYLES[selectedOrder.status]?.bg || "bg-slate-100 text-slate-700"
              )}
            >
              {t(STATUS_STYLES[selectedOrder.status]?.label || selectedOrder.status)}
            </span>
          </div>

          {/* Items List */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              {t("Ordered Items")}
            </h3>
            <div className="space-y-3">
              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                      {item.quantity}×
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatPrice(item.price)} {t("each")}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {formatPrice(Number(item.price) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Special Instructions Note */}
          {selectedOrder.note && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                {t("Special Instructions")}
              </p>
              <p className="text-xs text-amber-800 mt-1 font-medium">{selectedOrder.note}</p>
            </div>
          )}

          {/* Order Summary */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm font-semibold text-slate-600">{t("Round Subtotal")}</span>
            <span className="text-lg font-bold text-slate-900">
              {formatPrice(orderSubtotal)}
            </span>
          </div>

          {/* Action Buttons: Reject & Confirm / Track */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            {selectedOrder.status === "RECEIVED" ? (
              <>
                <Button
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 h-11 font-semibold"
                  onClick={() => updateOrderStatus(selectedOrder.id, "REJECTED")}
                  disabled={Boolean(action?.startsWith(`status:${selectedOrder.id}`))}
                >
                  {action === `status:${selectedOrder.id}:REJECTED` ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <XCircle className="h-4 w-4 mr-1.5" />
                  )}
                  {t("Reject")}
                </Button>
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white h-11 font-semibold shadow-sm"
                  onClick={() => updateOrderStatus(selectedOrder.id, "CONFIRMED")}
                  disabled={Boolean(action?.startsWith(`status:${selectedOrder.id}`))}
                >
                  {action === `status:${selectedOrder.id}:CONFIRMED` ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mr-1.5" />
                  )}
                  {t("Confirm Order")}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="h-11 font-semibold"
                  onClick={() => setViewMode("BILL")}
                >
                  {t("Back to Bill")}
                </Button>
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white h-11 font-semibold"
                  onClick={() => setViewMode("ORDER_STATUS")}
                >
                  {t("Update Order Status")}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // SCREEN 3: UPDATE ORDER STATUS (Reception Stepper)
  // --------------------------------------------------------------------------
  if (viewMode === "ORDER_STATUS" && selectedOrder) {
    const currentStatusIndex = ORDER_STATUS_FLOW.indexOf(selectedOrder.status);
    const nextStatus =
      currentStatusIndex >= 0 && currentStatusIndex < ORDER_STATUS_FLOW.length - 1
        ? ORDER_STATUS_FLOW[currentStatusIndex + 1]
        : null;

    const nextActionLabels: Record<OrderStatus, string> = {
      RECEIVED: "Confirm Order",
      CONFIRMED: "Mark as Preparing",
      PREPARING: "Mark as Ready",
      READY: "Order Ready",
      SERVED: "Order Ready",
      REJECTED: "Rejected",
    };

    return (
      <div className="max-w-2xl mx-auto space-y-5 animate-in fade-in duration-200">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("BILL")}
            className="text-slate-600 hover:text-slate-900 -ml-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t("Back to Table Bill")}
          </Button>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {t("Table {num}", { num: session.tableNumber })}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900">
              {t("Update Order Status")}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t("Order #{id} · {count} items", {
                id: selectedOrder.id.slice(-4).toUpperCase(),
                count: selectedOrder.items.length,
              })}
            </p>
          </div>

          {/* Stepper */}
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
            {ORDER_STATUS_FLOW.map((status, idx) => {
              const isPast = idx < currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;
              const isPending = idx > currentStatusIndex;

              const stepLabels: Record<OrderStatus, { title: string; desc: string }> = {
                RECEIVED: { title: "Order Received", desc: "Sent to kitchen counter" },
                CONFIRMED: { title: "Order Confirmed", desc: "Kitchen accepted ticket" },
                PREPARING: { title: "Preparing Food", desc: "Chef is cooking your order" },
                READY: { title: "Food Ready", desc: "Plated & awaiting pickup" },
                SERVED: { title: "Served to Table", desc: "Delivered to customer" },
                REJECTED: { title: "Rejected", desc: "Order declined" },
              };

              return (
                <div key={status} className="relative flex items-start gap-4">
                  {/* Step Icon */}
                  <div
                    className={cn(
                      "absolute -left-6 top-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-all shadow-sm",
                      isPast
                        ? "bg-emerald-600 text-white"
                        : isCurrent
                        ? "bg-emerald-600 text-white ring-4 ring-emerald-100 animate-pulse"
                        : "bg-white border-2 border-slate-300 text-slate-400"
                    )}
                  >
                    {isPast || isCurrent ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>

                  <div className="flex-1 ml-2">
                    <div className="flex items-center justify-between">
                      <p
                        className={cn(
                          "text-sm font-bold",
                          isCurrent
                            ? "text-emerald-700 font-extrabold"
                            : isPast
                            ? "text-slate-800"
                            : "text-slate-400"
                        )}
                      >
                        {t(stepLabels[status].title)}
                      </p>
                      {isCurrent && (
                        <span className="text-[11px] font-bold text-emerald-600 uppercase bg-emerald-50 px-2 py-0.5 rounded-full">
                          {t("Current Stage")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t(stepLabels[status].desc)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Note input */}
          <div className="border-t border-slate-100 pt-4">
            <label className="text-xs font-bold text-slate-600 mb-1.5 block">
              {t("Kitchen Notes / Allergies")}
            </label>
            <div className="flex gap-2">
              <Input
                value={notes[selectedOrder.id] ?? ""}
                onChange={(e) =>
                  setNotes((prev) => ({
                    ...prev,
                    [selectedOrder.id]: e.target.value,
                  }))
                }
                placeholder="e.g. Extra spicy, no onions..."
                className="h-10 text-sm"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => updateOrderNote(selectedOrder.id)}
                disabled={action === `note:${selectedOrder.id}`}
              >
                {action === `note:${selectedOrder.id}` ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Single 1-Click CTA */}
          <div className="pt-2">
            {nextStatus ? (
              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 text-sm shadow-sm"
                onClick={() => updateOrderStatus(selectedOrder.id, nextStatus)}
                disabled={action === `status:${selectedOrder.id}`}
              >
                {action === `status:${selectedOrder.id}` ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {t(nextActionLabels[selectedOrder.status])}
              </Button>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 p-3.5 text-sm font-bold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                {t("This order is plated and ready to serve!")}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // SCREEN 5: PAYMENT & CUSTOMER DETAILS (Reception)
  // --------------------------------------------------------------------------
  if (viewMode === "PAYMENT") {
    return (
      <div className="max-w-2xl mx-auto space-y-5 animate-in fade-in duration-200">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode("BILL")}
            className="text-slate-600 hover:text-slate-900 -ml-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t("Back to Table Bill")}
          </Button>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {t("Table {num}", { num: session.tableNumber })}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          {/* Header & Total */}
          <div className="text-center pb-4 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t("Total Amount to Collect")}
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-1">
              {formatPrice(discountedTotal)}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t("Includes 5% Restaurant GST ({amount})", { amount: formatPrice(discountedTax) })}
            </p>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-2.5">
              {t("Select Payment Method")}
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {[
                { id: "UPI", label: "UPI", sub: "GPay/PhonePe" },
                { id: "CASH", label: "Cash", sub: "Counter Cash" },
                { id: "CARD", label: "Card", sub: "Credit/Debit" },
                { id: "OTHER", label: "Other", sub: "Online/Split" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setPaymentMethod(m.id)}
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all",
                    paymentMethod === m.id
                      ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 ring-2 ring-emerald-600/30"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  )}
                >
                  <span className="text-sm font-bold">{t(m.label)}</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">{t(m.sub)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Order Type Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-2.5">
              {t("Order Type")}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {ORDER_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setOrderType(type)}
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all",
                    orderType === type
                      ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 ring-2 ring-emerald-600/30"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  )}
                >
                  <span className="text-sm font-bold">{t(ORDER_TYPE_LABEL[type])}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Customer Details */}
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
              {t("Customer Details (Optional)")}
            </label>
            <div>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name (e.g. Rahul Sharma)"
                className="h-11 text-sm rounded-xl"
              />
            </div>
            <div>
              <Input
                value={customerWhatsApp}
                onChange={(e) => setCustomerWhatsApp(e.target.value)}
                placeholder="WhatsApp Number (e.g. +91 98765 43210)"
                inputMode="tel"
                className="h-11 text-sm rounded-xl"
              />
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sendWhatsAppOnPayment}
                onChange={(e) => setSendWhatsAppOnPayment(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
              />
              <span className="text-xs font-semibold text-slate-700">
                {t("Send bill & invoice receipt on WhatsApp automatically")}
              </span>
            </label>
          </div>

          {/* Confirm Button */}
          <div className="pt-3">
            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 text-sm rounded-xl shadow-sm"
              onClick={handleConfirmAndPay}
              disabled={action === "payment"}
            >
              {action === "payment" ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              {t("Confirm & Settle Table")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // SCREEN 6: COMPLETED TABLE (Reception)
  // --------------------------------------------------------------------------
  if (viewMode === "COMPLETED" || session.status === "CLOSED") {
    return (
      <div className="max-w-xl mx-auto space-y-6 animate-in zoom-in-95 duration-200 text-center py-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto ring-8 ring-emerald-50">
          <CheckCircle2 className="h-10 w-10" />
        </div>

        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            {t("Table Session Closed")}
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {t("Payment of {amount} recorded successfully and bill sent. Table {num} is now free.", {
              amount: formatPrice(discountedTotal),
              num: session.tableNumber,
            })}
          </p>
        </div>

        {/* Receipt Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {t("Receipt Summary")}
            </span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {t("PAID ({method})", { method: session.paymentMethod || paymentMethod })}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-400">{t("Table")}</p>
              <p className="font-bold text-slate-800">{t("Table {num}", { num: session.tableNumber })}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t("Total Paid")}</p>
              <p className="font-bold text-slate-900">{formatPrice(discountedTotal)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t("Customer")}</p>
              <p className="font-semibold text-slate-800">
                {session.customerName || customerName || t("Walk-in Guest")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{t("WhatsApp")}</p>
              <p className="font-semibold text-slate-800">
                {session.customerWhatsApp || customerWhatsApp || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Button
            variant="outline"
            className="h-11 font-semibold border-slate-200"
            onClick={downloadInvoice}
            disabled={action === "invoice"}
          >
            {action === "invoice" ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            {t("Download PDF Bill")}
          </Button>

          {(session.customerWhatsApp || customerWhatsApp) && (
            <Button
              variant="outline"
              className="h-11 font-semibold text-emerald-700 border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50"
              onClick={sendWhatsApp}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              {t("Resend on WhatsApp")}
            </Button>
          )}

          <Button
            className="h-11 font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            onClick={onBack}
          >
            {t("Back to Live Tables")}
          </Button>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // SCREEN 4 / HUB: TABLE BILL (Reception Table Management)
  // --------------------------------------------------------------------------
  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-xs font-bold text-red-800">
            {t("Dismiss")}
          </button>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-slate-600 hover:text-slate-900 -ml-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t("Live Tables")}
          </Button>
          <div className="h-5 w-[1px] bg-slate-200" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                {t("Table {num}", { num: session.tableNumber })}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                {t("Active Session")}
              </span>
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold">
                {t(ORDER_TYPE_LABEL[orderType])}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {session.customerName || t("Guest")} · {t("Started at")}{" "}
              {new Date(session.startedAt).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 shadow-sm"
            onClick={() => setBuilderOpen(true)}
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            {t("New Order")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setTargetTableNum(availableTables.length > 0 ? availableTables[0] : null);
              setTransferModalOpen(true);
            }}
            className="text-slate-700 font-medium text-xs h-9"
          >
            {t("Transfer Table")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditDetailsModalOpen(true)}
            className="text-slate-700 font-medium text-xs h-9"
          >
            {t("Edit Guest")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRelease}
            disabled={action === "release"}
            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 font-medium text-xs h-9"
          >
            {action === "release" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
            ) : null}
            {t("Clear Table")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={downloadInvoice}
            disabled={action === "invoice"}
            className="text-slate-700 font-medium text-xs h-9"
          >
            {action === "invoice" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
            ) : (
              <Download className="h-3.5 w-3.5 mr-1.5" />
            )}
            {t("PDF Bill")}
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 shadow-sm"
            onClick={() => setViewMode("PAYMENT")}
          >
            {t("Proceed to Payment")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Orders & Rounds */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              {t("Order Rounds ({count})", { count: session.orders.length })}
            </h2>
            <span className="text-xs text-slate-500">
              Click round to view details or update status
            </span>
          </div>

          {session.orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              <UtensilsCrossed className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <p>{t("No orders placed in this session yet.")}</p>
              <Button
                className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 shadow-sm"
                onClick={() => setBuilderOpen(true)}
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                {t("Create First Order for this Guest")}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {session.orders.map((order, i) => {
                const roundTotal = computeCartTotal(
                  order.items.map((it) => ({ price: it.price, quantity: it.quantity }))
                );
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-slate-300"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                          #{i + 1}
                        </span>
                        <p className="font-bold text-sm text-slate-900">
                          {t("Order #{id}", { id: order.id.slice(-4).toUpperCase() })}
                        </p>
                        <span className="text-xs text-slate-400">
                          {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrderId(order.id);
                          setViewMode("ORDER_STATUS");
                        }}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-xs font-bold transition-all hover:scale-105",
                          STATUS_STYLES[order.status]?.bg || "bg-slate-100 text-slate-700"
                        )}
                      >
                        {t(STATUS_STYLES[order.status]?.label || order.status)} →
                      </button>
                    </div>

                    <ul className="mt-3 space-y-1.5">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex justify-between text-xs text-slate-700"
                        >
                          <span>
                            <span className="font-bold text-slate-900">{item.quantity}×</span>{" "}
                            {item.name}
                          </span>
                          <span className="text-slate-500 font-medium">
                            {formatPrice(Number(item.price) * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.note && (
                      <p className="mt-2.5 rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 italic">
                        {t("Note")}: {order.note}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-xs text-slate-600 hover:text-slate-900 font-semibold h-7"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setViewMode("ORDER_DETAILS");
                          }}
                        >
                          {t("View Details")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-xs text-emerald-700 hover:bg-emerald-50 font-semibold h-7"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setViewMode("ORDER_STATUS");
                          }}
                        >
                          {t("Update Status")}
                        </Button>
                      </div>
                      <span className="text-xs font-bold text-slate-900">
                        {formatPrice(roundTotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Col: Bill Breakdown & Quick Settlement */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="h-4 w-4 text-emerald-600" />
                {t("Live Bill Breakdown")}
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                {t("{count} Rounds", { count: session.orders.length })}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{t("Items Subtotal")}</span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(breakdown.subtotal)}
                </span>
              </div>

              {discountPercent > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span className="flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    {t("Discount ({pct}%)", { pct: discountPercent })}
                  </span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>{t("Restaurant GST (5%)")}</span>
                <span className="font-semibold text-slate-900">
                  {formatPrice(discountedTax)}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-2.5 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-900">{t("Total Amount")}</span>
                <span className="text-xl font-extrabold text-slate-900">
                  {formatPrice(discountedTotal)}
                </span>
              </div>
            </div>

            {/* Discount Action */}
            <div className="pt-1">
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs font-semibold text-slate-700 border-dashed"
                onClick={() => {
                  setTempDiscount(discountPercent ? String(discountPercent) : "");
                  setDiscountModalOpen(true);
                }}
              >
                <Percent className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
                {discountPercent > 0 ? t("Modify Discount ({pct}%)", { pct: discountPercent }) : t("Add Discount / Promo")}
              </Button>
            </div>

            {/* Settle / Proceed Button */}
            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 text-xs shadow-sm"
              onClick={() => setViewMode("PAYMENT")}
            >
              {t("Proceed to Payment ({amount})", { amount: formatPrice(discountedTotal) })}
            </Button>
          </div>

          {/* Quick Customer Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-slate-500" />
                {t("Customer Info")}
              </span>
              <Button
                variant="ghost"
                size="xs"
                className="text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 h-6"
                onClick={saveCustomer}
                disabled={action === "customer"}
              >
                {action === "customer" ? <Loader2 className="h-3 w-3 animate-spin" /> : t("Save")}
              </Button>
            </div>

            <div className="space-y-2">
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className="h-8 text-xs"
              />
              <Input
                value={customerWhatsApp}
                onChange={(e) => setCustomerWhatsApp(e.target.value)}
                placeholder="WhatsApp (+91...)"
                className="h-8 text-xs"
                inputMode="tel"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transfer Table Dialog */}
      <Dialog open={transferModalOpen} onOpenChange={setTransferModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {t("Transfer Table {num}", { num: session.tableNumber })}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t("Move this active session to another table. Table {num} will immediately show as Available.", { num: session.tableNumber })}
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            {availableTables.length === 0 ? (
              <p className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive text-center">
                {t("All tables are currently occupied.")}
              </p>
            ) : (
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-600 block">
                  {t("Select Destination Table:")}
                </label>
                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {availableTables.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTargetTableNum(num)}
                      className={cn(
                        "rounded-xl border py-2.5 text-xs font-bold transition-all",
                        targetTableNum === num
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                          : "border-slate-200 bg-white hover:border-emerald-500 text-slate-800"
                      )}
                    >
                      {t("Table {num}", { num })}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTransferModalOpen(false);
                setTargetTableNum(null);
              }}
            >
              {t("Cancel")}
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              size="sm"
              disabled={action === "transfer" || !targetTableNum}
              onClick={handleTransfer}
            >
              {action === "transfer" ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {t("Confirm Move")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Details Dialog */}
      <Dialog open={editDetailsModalOpen} onOpenChange={setEditDetailsModalOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {t("Edit Table {num} Details", { num: session.tableNumber })}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t("Update customer contact info and notes for kitchen / service.")}
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                {t("Customer Name")}
              </label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. John Doe"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                {t("WhatsApp / Phone")}
              </label>
              <Input
                value={customerWhatsApp}
                onChange={(e) => setCustomerWhatsApp(e.target.value)}
                placeholder="e.g. 9876543210"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                {t("Table / Service Note")}
              </label>
              <Input
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                placeholder="e.g. Birthday celebration, Window seat"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">
                {t("Order Type")}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {ORDER_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setOrderType(type)}
                    className={cn(
                      "rounded-lg border py-1.5 text-xs font-bold transition-all",
                      orderType === type
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : "border-slate-200 bg-white hover:border-emerald-500 text-slate-800"
                    )}
                  >
                    {t(ORDER_TYPE_LABEL[type])}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditDetailsModalOpen(false)}
            >
              {t("Cancel")}
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              size="sm"
              disabled={action === "saveDetails"}
              onClick={handleSaveDetails}
            >
              {action === "saveDetails" ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {t("Save Changes")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Dialog */}
      <Dialog open={discountModalOpen} onOpenChange={setDiscountModalOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{t("Apply Discount")}</DialogTitle>
            <DialogDescription className="text-xs">
              {t("Enter percentage discount for Table {num}.", { num: session.tableNumber })}
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-2">
            <div className="relative">
              <Input
                type="number"
                min="0"
                max="100"
                value={tempDiscount}
                onChange={(e) => setTempDiscount(e.target.value)}
                placeholder="e.g. 10"
                className="pr-8"
              />
              <span className="absolute right-3 top-2.5 text-slate-400 font-bold text-sm">%</span>
            </div>
            <div className="flex gap-1.5">
              {[5, 10, 15, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setTempDiscount(String(pct))}
                  className="flex-1 py-1 rounded-md border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDiscountPercent(0);
                setDiscountModalOpen(false);
              }}
            >
              {t("Clear")}
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              size="sm"
              onClick={() => {
                setDiscountPercent(Number(tempDiscount) || 0);
                setDiscountModalOpen(false);
              }}
            >
              {t("Apply Discount")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Order (manager places order on behalf of guest) */}
      <ManagerOrderBuilder
        open={builderOpen}
        tableNumber={session.tableNumber}
        onClose={() => setBuilderOpen(false)}
        onPlaced={() => void load()}
      />
    </div>
  );
}