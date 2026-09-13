export type WaiterCallStatus = "PENDING" | "ACKNOWLEDGED";

export interface WaiterCall {
  id: string;
  tableNumber: number;
  sessionId: string | null;
  note: string | null;
  status: WaiterCallStatus;
  acknowledgedAt: string | null;
  restaurantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCustomerSession {
  sessionId: string;
  tableNumber: number;
}

export const customerSessionKey = (slug: string) => `novadeck_session_${slug}`;

export function readCustomerSession(slug: string): StoredCustomerSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(customerSessionKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCustomerSession;
    if (typeof parsed?.sessionId === "string" && typeof parsed?.tableNumber === "number") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function callWaiter(
  slug: string,
  payload: { tableNumber: number; sessionId?: string | null; note?: string | null }
): Promise<{ waiterCall: WaiterCall }> {
  const res = await fetch(`/api/${slug}/waiter-call`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tableNumber: payload.tableNumber,
      sessionId: payload.sessionId || undefined,
      note: payload.note?.trim() ? payload.note.trim() : undefined,
    }),
  });
  if (!res.ok) {
    let error = "Could not ring the waiter";
    try {
      const data = await res.json();
      if (data?.error) error = data.error;
    } catch {
      // ignore
    }
    throw new Error(error);
  }
  return res.json();
}