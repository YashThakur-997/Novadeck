import type { Restaurant } from "@/lib/api";

export const getBaseUrl = () =>
  (process.env.NEXT_PUBLIC_BASE_URL ?? "") ||
  (typeof window !== "undefined" ? window.location.origin : "");

export const invoicePdfUrl = (slug: string, sessionId: string) =>
  `${getBaseUrl()}/api/${slug}/sessions/${sessionId}/invoice.pdf`;

export type OrderStatus = "RECEIVED" | "CONFIRMED" | "PREPARING" | "READY" | "SERVED";
export type SessionStatus = "OPEN" | "CLOSED";

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "RECEIVED",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "SERVED",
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

const BASE = "/api";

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
  const res = await fetch(`${BASE}/${slug}/tables`, { cache: "no-store" });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as TableAvailability;
}

export async function createOrJoinSession(
  slug: string,
  tableNumber: number
): Promise<TableSession> {
  const res = await fetch(`${BASE}/${slug}/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tableNumber }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()).session as TableSession;
}

export async function switchTableSession(
  slug: string,
  sessionId: string,
  newTableNumber: number
): Promise<TableSession> {
  const res = await fetch(`${BASE}/${slug}/sessions/${sessionId}/switch-table`, {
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
  const res = await fetch(`${BASE}/${slug}/sessions/${sessionId}/release`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function fetchSession(
  slug: string,
  sessionId: string
): Promise<TableSession> {
  const res = await fetch(`${BASE}/${slug}/sessions/${sessionId}`, {
    cache: "no-store",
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
  const res = await fetch(`${BASE}/${slug}/orders`, {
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

export const computeBillBreakdown = (
  rawSubtotal: number,
  discountAmount = 0
): BillBreakdown => {
  const subtotalAfterDiscount = Math.max(0, rawSubtotal - discountAmount);
  // Standard 5% restaurant GST
  const tax = Math.round(subtotalAfterDiscount * 0.05);
  const total = subtotalAfterDiscount + tax;
  return {
    subtotal: rawSubtotal,
    tax,
    taxAmount: tax,
    taxRate: 5,
    discount: discountAmount,
    total,
  };
};

export const computeSessionBreakdown = (
  session: TableSession | null,
  discountAmount = 0
): BillBreakdown => {
  if (!session || !session.orders) {
    return { subtotal: 0, tax: 0, taxAmount: 0, taxRate: 5, discount: 0, total: 0 };
  }
  const rawSubtotal = session.orders.reduce((acc, order) => {
    return (
      acc +
      order.items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
      )
    );
  }, 0);
  return computeBillBreakdown(rawSubtotal, discountAmount);
};

export const flatMenu = (restaurant: Restaurant) =>
  restaurant.categories.flatMap((c) => c.items);

export const findItem = (restaurant: Restaurant, itemId: string) =>
  flatMenu(restaurant).find((i) => i.id === itemId);