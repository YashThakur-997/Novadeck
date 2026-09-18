import type { Restaurant } from "@/lib/api";

export const getBaseUrl = () =>
  (process.env.NEXT_PUBLIC_BASE_URL ?? "") ||
  (typeof window !== "undefined" ? window.location.origin : "");

export const invoicePdfUrl = (slug: string, sessionId: string) =>
  `${getBaseUrl()}/api/${slug}/sessions/${sessionId}/invoice.pdf`;

export type OrderType = "DINE_IN" | "PARCEL" | "DELIVERY";
export type OrderStatus = "RECEIVED" | "CONFIRMED" | "PREPARING" | "READY" | "SERVED" | "REJECTED";
export type SessionStatus = "OPEN" | "CLOSED";

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  DINE_IN: "Dine In",
  PARCEL: "Parcel",
  DELIVERY: "Delivery",
};

export const ORDER_TYPES: OrderType[] = ["DINE_IN", "PARCEL", "DELIVERY"];

export const orderTypeLabel = (type?: string | null) =>
  type ? (ORDER_TYPE_LABEL[type as OrderType] ?? type) : "Dine In";

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "RECEIVED",
  "CONFIRMED",
  "PREPARING",
  "READY",
];

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string | null;
  name: string;
  price: string;
  quantity: number;
}

export interface Order {
  id: string;
  sessionId: string;
  status: OrderStatus;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface TableSession {
  id: string;
  tableNumber: number;
  orderType: OrderType;
  status: SessionStatus;
  customerName: string | null;
  customerWhatsApp: string | null;
  paymentMethod: string | null;
  paymentReceived: boolean;
  paymentReceivedAt: string | null;
  note: string | null;
  startedAt: string;
  closedAt: string | null;
  restaurantId: string;
  orders: Order[];
  subtotal?: string;
  taxRate?: number;
  taxAmount?: string;
  billTotal: string;
}

export interface TableSummary {
  id: string;
  tableNumber: number;
  orderType: OrderType;
  customerName: string | null;
  customerWhatsApp?: string | null;
  paymentMethod?: string | null;
  status: SessionStatus;
  createdAt: string;
  closedAt?: string | null;
  orderCount: number;
  subtotal?: string;
  taxRate?: number;
  taxAmount?: string;
  billTotal: string;
  paymentReceived: boolean;
  paymentReceivedAt?: string | null;
  latestActivity: string;
  orders?: {
    id: string;
    orderNumber: number;
    status: OrderStatus;
    createdAt: string;
    note: string | null;
    items: {
      id: string;
      menuItemId: string | null;
      name: string;
      price: string;
      quantity: number;
    }[];
  }[];
}

export interface TableAvailability {
  tableCount: number;
  tables: { number: number; available: boolean }[];
  available: number[];
  occupied: number[];
}

const getApiBase = () => {
  if (typeof window !== "undefined") return "/api";
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000") + "/api";
};

const parseError = async (res: Response) => {
  try {
    const data = await res.json();
    return data?.error ?? "Something went wrong";
  } catch {
    return "Something went wrong";
  }
};

export async function fetchTableAvailability(
  slug: string
): Promise<TableAvailability> {
  try {
    const res = await fetch(`${getApiBase()}/${slug}/tables`, { cache: "no-store" });
    if (!res.ok) throw new Error(await parseError(res));
    return (await res.json()) as TableAvailability;
  } catch (err) {
    console.warn("[fetchTableAvailability] Falling back to default table availability:", err);
    const tables = Array.from({ length: 9 }, (_, i) => ({ number: i + 1, available: true }));
    return {
      tableCount: 9,
      tables,
      available: tables.map((t) => t.number),
      occupied: [],
    };
  }
}

export async function createOrJoinSession(
  slug: string,
  tableNumber: number
): Promise<TableSession> {
  try {
    const res = await fetch(`${getApiBase()}/${slug}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableNumber }),
    });
    if (!res.ok) throw new Error(await parseError(res));
    return (await res.json()).session as TableSession;
  } catch (err) {
    console.warn("[createOrJoinSession] Offline fallback session created:", err);
    return {
      id: `local-session-${Date.now()}`,
      tableNumber,
      orderType: "DINE_IN",
      status: "OPEN",
      customerName: null,
      customerWhatsApp: null,
      paymentMethod: null,
      paymentReceived: false,
      paymentReceivedAt: null,
      note: null,
      startedAt: new Date().toISOString(),
      closedAt: null,
      restaurantId: "chinese-hub-04",
      orders: [],
      billTotal: "0",
    };
  }
}

export async function switchTableSession(
  slug: string,
  sessionId: string,
  newTableNumber: number
): Promise<TableSession> {
  const res = await fetch(`${getApiBase()}/${slug}/sessions/${sessionId}/switch-table`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ newTableNumber }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()).session as TableSession;
}

export async function releaseTableSession(
  slug: string,
  sessionId: string
): Promise<{ message: string }> {
  const res = await fetch(`${getApiBase()}/${slug}/sessions/${sessionId}/release`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function fetchSession(
  slug: string,
  sessionId: string,
  signal?: AbortSignal
): Promise<TableSession> {
  const res = await fetch(`${getApiBase()}/${slug}/sessions/${sessionId}`, {
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()).session as TableSession;
}

export async function placeOrder(
  slug: string,
  sessionId: string,
  items: { menuItemId: string; quantity: number }[],
  note?: string
): Promise<{ order: Order; billTotal: string }> {
  const res = await fetch(`${getApiBase()}/${slug}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, items, note: note || undefined }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export const formatPrice = (value: string | number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export const formatPriceWithDecimals = (value: string | number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const computeCartTotal = (rows: { price: string; quantity: number }[]) =>
  rows.reduce((sum, r) => sum + Number(r.price) * r.quantity, 0);

export interface BillBreakdown {
  subtotal: number;
  tax: number; // 5% GST
  taxAmount: number;
  taxRate: number;
  discount: number;
  total: number;
}

export const RESTAURANT_GST_PERCENT = 5;

export const computeBillBreakdown = (
  rawSubtotal: number,
  discountPercent = 0
): BillBreakdown => {
  const validDiscountPercent = Math.max(0, Math.min(100, Number(discountPercent) || 0));
  const discountAmount = Math.round(((rawSubtotal * validDiscountPercent) / 100) * 100) / 100;
  const subtotalAfterDiscount = Math.max(0, rawSubtotal - discountAmount);

  // Standard 5% restaurant GST (matching server 2-decimal rounding)
  const taxAmount = Math.round((subtotalAfterDiscount * (RESTAURANT_GST_PERCENT / 100)) * 100) / 100;
  const total = Math.round((subtotalAfterDiscount + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(rawSubtotal * 100) / 100,
    tax: taxAmount,
    taxAmount,
    taxRate: RESTAURANT_GST_PERCENT,
    discount: discountAmount,
    total,
  };
};

export const computeSessionBreakdown = (
  session: TableSession | null,
  discountPercent = 0
): BillBreakdown => {
  if (!session || !session.orders) {
    return { subtotal: 0, tax: 0, taxAmount: 0, taxRate: 5, discount: 0, total: 0 };
  }
  const rawSubtotal = session.orders.reduce((acc, order) => {
    if (order.status === "REJECTED") return acc;
    return (
      acc +
      order.items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
      )
    );
  }, 0);
  return computeBillBreakdown(rawSubtotal, discountPercent);
};

export const flatMenu = (restaurant: Restaurant) =>
  restaurant.categories.flatMap((c) => c.items);

export const findItem = (restaurant: Restaurant, itemId: string) =>
  flatMenu(restaurant).find((i) => i.id === itemId);