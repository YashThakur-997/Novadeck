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
  billTotal: string;
}

export interface TableSummary {
  id: string;
  tableNumber: number;
  customerName: string | null;
  status: SessionStatus;
  createdAt: string;
  orderCount: number;
  billTotal: string;
  paymentReceived: boolean;
  latestActivity: string;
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
  `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const computeCartTotal = (rows: { price: string; quantity: number }[]) =>
  rows.reduce((sum, r) => sum + Number(r.price) * r.quantity, 0);

export const flatMenu = (restaurant: Restaurant) =>
  restaurant.categories.flatMap((c) => c.items);

export const findItem = (restaurant: Restaurant, itemId: string) =>
  flatMenu(restaurant).find((i) => i.id === itemId);