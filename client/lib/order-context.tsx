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
  clearSession: () => void;
  cart: Record<string, number>;
  addToCart: (menuItemId: string, qty?: number) => void;
  setQty: (menuItemId: string, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
}

const OrderContext = createContext<OrderContextValue | null>(null);

const sessionKey = (slug: string) => `novadeck_session_${slug}`;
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
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const rawSession = localStorage.getItem(sessionKey(slug));
        if (rawSession) setSessionState(JSON.parse(rawSession) as StoredSession);
        const rawCart = localStorage.getItem(cartKey(slug));
        if (rawCart) setCart(JSON.parse(rawCart) as Record<string, number>);
      } catch {
        // ignore corrupt storage
      }
      setHydrated(true);
    });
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

  const clearSession = useCallback(() => {
    setSessionState(null);
    try {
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