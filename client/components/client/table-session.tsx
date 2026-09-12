"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  MessageCircle,
  Save,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  computeCartTotal,
  formatPrice,
  invoicePdfUrl,
  ORDER_STATUS_FLOW,
  type Order,
  type OrderStatus,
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
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<OrderStatus, string> = {
  RECEIVED: "bg-muted text-muted-foreground border-border",
  CONFIRMED: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  PREPARING: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  READY: "bg-violet-500/10 text-violet-600 border-violet-500/20",
  SERVED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
};

const buildInvoiceMessage = (
  session: TableSession,
  restaurantName: string,
  slug: string
) => {
  const url = invoicePdfUrl(slug, session.id);
  const lines: string[] = [];
  lines.push(`${restaurantName || "Our Restaurant"} — Invoice`);
  lines.push(`Table ${session.tableNumber}`);
  lines.push(`Total: ${formatPrice(session.billTotal)}`);
  if (session.paymentReceived && session.paymentMethod) {
    lines.push(`Paid via ${session.paymentMethod}`);
  }
  lines.push("");
  lines.push(`Your invoice is ready: ${url}`);
  lines.push("Thank you for dining with us!");
  return lines.join("\n");
};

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
  const [session, setSession] = useState<TableSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState("");
  const [restaurantSlug, setRestaurantSlug] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerWhatsApp, setCustomerWhatsApp] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [closeOpen, setCloseOpen] = useState(false);
  const seededRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ session: TableSession }>(
        `/api/client/tables/${sessionId}`
      );
      setSession(data.session);
      if (!seededRef.current) {
        seededRef.current = true;
        setCustomerName(data.session.customerName ?? "");
        setCustomerWhatsApp(data.session.customerWhatsApp ?? "");
        setPaymentMethod(data.session.paymentMethod ?? "CASH");
        const next: Record<string, string> = {};
        data.session.orders.forEach((o) => {
          next[o.id] = o.note ?? "";
        });
        setNotes((prev) => ({ ...next, ...prev }));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load table");
    } finally {
      setLoading(false);
    }
  }, [api, sessionId]);

  useEffect(() => {
    const initial = setTimeout(() => void load(), 0);
    return () => clearTimeout(initial);
  }, [load]);

  useEffect(() => {
    api<{ name: string; slug: string }>("/api/client/settings")
      .then((s) => {
        setRestaurantName(s.name ?? "");
        setRestaurantSlug(s.slug ?? "");
      })
      .catch(() => {});
  }, [api]);

  const replaceOrder = (updated: Order) =>
    setSession((prev) =>
      prev
        ? { ...prev, orders: prev.orders.map((o) => (o.id === updated.id ? updated : o)) }
        : prev
    );

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    setAction(`status:${orderId}`);
    try {
      const data = await api<{ order: Order }>(
        `/api/client/tables/${sessionId}/orders/${orderId}`,
        { method: "PATCH", body: JSON.stringify({ status }) }
      );
      replaceOrder(data.order);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update order");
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
      setError(err instanceof Error ? err.message : "Could not save note");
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
        err instanceof Error ? err.message : "Could not save customer details"
      );
    } finally {
      setAction(null);
    }
  };

  const markPaid = async () => {
    setAction("paid");
    try {
      const data = await api<{ session: TableSession }>(
        `/api/client/tables/${sessionId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ paymentReceived: true, paymentMethod }),
        }
      );
      setSession(data.session);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not record payment"
      );
    } finally {
      setAction(null);
    }
  };

  const sendWhatsApp = () => {
    if (!session) return;
    const digits = (session.customerWhatsApp ?? customerWhatsApp).replace(
      /\D/g,
      ""
    );
    if (!digits) return;
    const text = buildInvoiceMessage(session, restaurantName, restaurantSlug);
    window.open(
      `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener"
    );
  };

  const downloadInvoice = async () => {
    if (!session) return;
    setAction("invoice");
    try {
      const raw = localStorage.getItem("vyntrasaas_auth");
      const token = raw
        ? ((JSON.parse(raw) as { token?: string }).token ?? "")
        : "";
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
      setError(
        err instanceof Error ? err.message : "Could not download the invoice"
      );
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
      setError(err instanceof Error ? err.message : "Could not close session");
      setAction(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border py-16 text-sm text-muted-foreground">
        <Loader2 size={16} className="animate-spin" />
        Loading table…
      </div>
    );
  }

  if (!session) {
    return (
      <div className="rounded-2xl border border-border p-6 text-center">
        <p className="text-sm text-muted-foreground">
          {error ?? "This table session is no longer available."}
        </p>
        <Button variant="outline" className="mt-4" onClick={onBack}>
          Back to tables
        </Button>
      </div>
    );
  }

  const waPhone = (session.customerWhatsApp ?? customerWhatsApp).replace(
    /\D/g,
    ""
  );
  const closed = session.status === "CLOSED";

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label="Back">
            <ArrowLeft />
          </Button>
          <div>
            <p className="text-xl font-bold tracking-tight">
              Table {session.tableNumber}
            </p>
            <p className="text-sm text-muted-foreground">
              {session.customerName || "Guest"} ·{" "}
              {new Date(session.startedAt).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold">{formatPrice(session.billTotal)}</p>
          <span
            className={cn(
              "mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
              closed
                ? session.paymentReceived
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-muted text-muted-foreground"
                : session.paymentReceived
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-amber-500/10 text-amber-600"
            )}
          >
            {closed ? "Closed" : session.paymentReceived ? "Paid" : "Unpaid"}
          </span>
        </div>
      </div>

      {/* Rounds */}
      {session.orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No orders placed in this session yet.
        </div>
      ) : (
        <div className="space-y-4">
          {session.orders.map((order, i) => (
            <div
              key={order.id}
              className="rounded-2xl border border-border bg-background p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">Round {i + 1}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <ul className="mt-2 space-y-1">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-medium">{item.quantity}×</span>{" "}
                      {item.name}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {formatPrice(Number(item.price) * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm">
                <span className="text-muted-foreground">Round total</span>
                <span className="font-semibold">
                  {formatPrice(
                    computeCartTotal(
                      order.items.map((it) => ({
                        price: it.price,
                        quantity: it.quantity,
                      }))
                    )
                  )}
                </span>
              </div>

              {/* Status selector */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {closed ? (
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-semibold",
                      STATUS_STYLES[order.status]
                    )}
                  >
                    {order.status.charAt(0) + order.status.slice(1).toLowerCase()}
                  </span>
                ) : (
                  ORDER_STATUS_FLOW.map((status) => (
                    <button
                      key={status}
                      onClick={() => updateOrderStatus(order.id, status)}
                      disabled={action === `status:${order.id}`}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors",
                        order.status === status
                          ? STATUS_STYLES[status]
                          : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                      )}
                    >
                      {status === order.status && action === `status:${order.id}` ? (
                        <Loader2 size={11} className="mr-1 inline animate-spin" />
                      ) : null}
                      {status.charAt(0) + status.slice(1).toLowerCase()}
                    </button>
                  ))
                )}
              </div>

              {/* Kitchen note */}
              {closed ? (
                order.note ? (
                  <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                    {order.note}
                  </p>
                ) : null
              ) : (
                <div className="mt-3 flex gap-2">
                  <Input
                    value={notes[order.id] ?? ""}
                    onChange={(e) =>
                      setNotes((prev) => ({
                        ...prev,
                        [order.id]: e.target.value,
                      }))
                    }
                    placeholder="Message to kitchen (e.g. allergy, extra sauce)…"
                    className="h-9 text-sm"
                  />
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => updateOrderNote(order.id)}
                    disabled={action === `note:${order.id}`}
                    aria-label="Save kitchen note"
                  >
                    {action === `note:${order.id}` ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Save />
                    )}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Customer details */}
      <div className="rounded-2xl border border-border bg-background p-4">
        <p className="font-bold">Customer details</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer name"
          />
          <Input
            value={customerWhatsApp}
            onChange={(e) => setCustomerWhatsApp(e.target.value)}
            placeholder="WhatsApp number (with country code)"
            inputMode="tel"
          />
        </div>
        <Button
          variant="outline"
          className="mt-3"
          onClick={saveCustomer}
          disabled={action === "customer"}
        >
          {action === "customer" && <Loader2 className="animate-spin" />}
          Save details
        </Button>
      </div>

      {/* Payment */}
      <div className="rounded-2xl border border-border bg-background p-4">
        <p className="font-bold">Payment</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          MenuFlow only records payment — collect it at the counter.
        </p>

        {session.paymentReceived ? (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-600">
            <CheckCircle2 size={16} />
            Payment received{session.paymentMethod ? ` via ${session.paymentMethod}` : ""}
          </div>
        ) : closed ? null : (
          <>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {["CASH", "CARD", "UPI", "OTHER"].map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={cn(
                    "rounded-xl border px-2 py-2 text-xs font-semibold transition-colors",
                    paymentMethod === method
                      ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                      : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {method}
                </button>
              ))}
            </div>
            <Button
              className="mt-3 w-full"
              variant="secondary"
              onClick={markPaid}
              disabled={action === "paid"}
            >
              {action === "paid" && <Loader2 className="animate-spin" />}
              Mark payment received
            </Button>
          </>
        )}
      </div>

      {/* Invoice actions */}
      <div className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            variant="outline"
            onClick={sendWhatsApp}
            disabled={!waPhone}
            className="w-full"
          >
            <MessageCircle />
            Send invoice on WhatsApp
          </Button>
          <Button
            variant="outline"
            onClick={downloadInvoice}
            disabled={action === "invoice"}
            className="w-full"
          >
            {action === "invoice" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Download />
            )}
            Download invoice (PDF)
          </Button>
        </div>

        {closed ? (
          <div className="flex items-center justify-center rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-muted-foreground">
            Session closed
          </div>
        ) : (
          <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Close table session?</DialogTitle>
                <DialogDescription>
                  Closing Table {session.tableNumber} marks the bill as paid and
                  frees the table. This cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCloseOpen(false)}
                  disabled={action === "close"}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={closeSession}
                  disabled={action === "close"}
                >
                  {action === "close" && <Loader2 className="animate-spin" />}
                  Close table session
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {!closed && !session.paymentReceived && (
        <p className="text-center text-xs text-muted-foreground">
          Mark payment as received to close the table.
        </p>
      )}
    </div>
  );
}