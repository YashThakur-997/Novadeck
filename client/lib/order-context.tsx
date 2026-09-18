"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchSession } from "./order-api";

interface StoredSession {
  sessionId: string;
  tableNumber: number;
}

export interface OrderContextValue {
  slug: string;
  hydrated: boolean;
  sessionId: string | null;
  tableNumber: number | null;
  setSession: (sessionId: string, tableNumber: number) => void;
  resetSession: () => void;
  clearSession: () => void;
  cart: Record<string, number>;
  addToCart: (menuItemId: string, qty?: number) => void;
  setQty: (menuItemId: string, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
}

const OrderContext = createContext<OrderContextValue | null>(null);

const sessionKey = (slug: string) => `novadeck_session_${slug}`;
// The cart is device-level: it lives independently of any table session so
// guests can browse & pick items before choosing a table, then only bind a
// session when they place the order.
const cartKey = (slug: string) => `novadeck_cart_${slug}`;

export function OrderProvider({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSessionState] = useState<StoredSession | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        let storedSession: StoredSession | null = null;
        const rawSession = localStorage.getItem(sessionKey(slug));
        if (rawSession) {
          try {
            storedSession = JSON.parse(rawSession) as StoredSession;
          } catch {
            storedSession = null;
          }
        }

        // The stored session may have been closed (or expired) elsewhere,
        // e.g. by the staff dashboard. Drop it so the guest can pick a new
        // table instead of being stuck on the old one.
        if (storedSession) {
          try {
            await fetchSession(slug, storedSession.sessionId);
          } catch (err) {
            const message = err instanceof Error ? err.message : "";
            if (/(not found|expired|closed)/i.test(message)) {
              storedSession = null;
            }
          }
        }

        if (cancelled) return;
        setSessionState(storedSession);

        // Load the device-level cart (works even without a session yet)
        const rawCart = localStorage.getItem(cartKey(slug));
        if (rawCart) {
          try {
            setCart(JSON.parse(rawCart) as Record<string, number>);
          } catch {
            // ignore corrupt storage
          }
        }
        setHydrated(true);
      } catch {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const setSession = useCallback(
    (sessionId: string, tableNumber: number) => {
      const next: StoredSession = { sessionId, tableNumber };
      setSessionState(next);
      try {
        localStorage.setItem(sessionKey(slug), JSON.stringify(next));
      } catch {
        // ignore storage failures
      }
    },
    [slug]
  );

  const resetSession = useCallback(() => {
    setSessionState(null);
    try {
      localStorage.removeItem(sessionKey(slug));
    } catch {
      // ignore storage failures
    }
  }, [slug]);

  const clearSession = useCallback(() => {
    // Wipe the device cart and session reference so the next guest starts fresh
    setCart({});
    setSessionState(null);
    try {
      localStorage.removeItem(cartKey(slug));
      localStorage.removeItem(sessionKey(slug));
    } catch {
      // ignore storage failures
    }
  }, [slug]);

  const persistCart = useCallback(
    (next: Record<string, number>) => {
      try {
        localStorage.setItem(cartKey(slug), JSON.stringify(next));
      } catch {
        // ignore storage failures
      }
    },
    [slug]
  );

  const addToCart = useCallback(
    (menuItemId: string, qty = 1) => {
      setCart((prev) => {
        const next = { ...prev, [menuItemId]: (prev[menuItemId] ?? 0) + qty };
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const setQty = useCallback(
    (menuItemId: string, qty: number) => {
      setCart((prev) => {
        const next = { ...prev };
        if (qty <= 0) delete next[menuItemId];
        else next[menuItemId] = qty;
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    setCart({});
    try {
      localStorage.removeItem(cartKey(slug));
    } catch {
      // ignore storage failures
    }
  }, [slug]);

  const cartCount = useMemo(
    () => Object.values(cart).reduce((sum, qty) => sum + qty, 0),
    [cart]
  );

  return (
    <OrderContext.Provider
      value={{
        slug,
        hydrated,
        sessionId: session?.sessionId ?? null,
        tableNumber: session?.tableNumber ?? null,
        setSession,
        resetSession,
        clearSession,
        cart,
        addToCart,
        setQty,
        clearCart,
        cartCount,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error("useOrder must be used within OrderProvider");
  return ctx;
}