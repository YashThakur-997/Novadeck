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
// Cart is keyed by slug + sessionId so each dining session starts with a fresh cart.
const cartKey = (slug: string, sessionId?: string | null) =>
  `novadeck_cart_${slug}${sessionId ? `_${sessionId}` : ""}`;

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
        if (rawSession) {
          const parsed = JSON.parse(rawSession) as StoredSession;
          setSessionState(parsed);
          // Load the cart for this specific session
          const rawCart = localStorage.getItem(cartKey(slug, parsed.sessionId));
          if (rawCart) setCart(JSON.parse(rawCart) as Record<string, number>);
        }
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
      // Clear any cart from a previous session to ensure a fresh start
      setCart({});
      try {
        localStorage.setItem(sessionKey(slug), JSON.stringify(next));
        // Remove old generic cart keys that may exist from before this fix
        localStorage.removeItem(cartKey(slug));
      } catch {
        // ignore storage failures
      }
    },
    [slug]
  );

  const clearSession = useCallback(() => {
    // Wipe the cart for this session before clearing the session reference
    setCart({});
    setSessionState((prev) => {
      if (prev) {
        try {
          localStorage.removeItem(cartKey(slug, prev.sessionId));
        } catch {
          // ignore
        }
      }
      return null;
    });
    try {
      localStorage.removeItem(sessionKey(slug));
    } catch {
      // ignore storage failures
    }
  }, [slug]);

  const persistCart = useCallback(
    (next: Record<string, number>, currentSessionId?: string | null) => {
      try {
        localStorage.setItem(cartKey(slug, currentSessionId), JSON.stringify(next));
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
        persistCart(next, session?.sessionId);
        return next;
      });
    },
    [persistCart, session]
  );

  const setQty = useCallback(
    (menuItemId: string, qty: number) => {
      setCart((prev) => {
        const next = { ...prev };
        if (qty <= 0) delete next[menuItemId];
        else next[menuItemId] = qty;
        persistCart(next, session?.sessionId);
        return next;
      });
    },
    [persistCart, session]
  );

  const clearCart = useCallback(() => {
    setCart({});
    try {
      if (session) localStorage.removeItem(cartKey(slug, session.sessionId));
      // Also clear the legacy key shape
      localStorage.removeItem(`novadeck_cart_${slug}`);
    } catch {
      // ignore storage failures
    }
  }, [slug, session]);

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