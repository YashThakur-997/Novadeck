"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSession, type TableSession } from "@/lib/order-api";

/**
 * Polls a table session on an interval.
 * @param onExpired  Called when the server returns 404 or 410 — use this to
 *                   clear the session from storage and redirect to table picker.
 */
export function useSession(
  slug: string,
  sessionId: string | null,
  enabled = true,
  intervalMs = 3000,
  onExpired?: () => void
) {
  const [session, setSession] = useState<TableSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || !sessionId) return;
    try {
      const next = await fetchSession(slug, sessionId);
      setSession(next);
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load your session";
      // If the session was not found or has expired, clear it from storage
      // so the customer can start fresh rather than seeing an error loop.
      if (
        msg.toLowerCase().includes("not found") ||
        msg.toLowerCase().includes("expired") ||
        msg.toLowerCase().includes("410")
      ) {
        onExpired?.();
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [enabled, sessionId, slug, onExpired]);

  useEffect(() => {
    const initial = setTimeout(() => void refresh(), 0);
    const timer =
      intervalMs > 0 ? setInterval(refresh, intervalMs) : undefined;
    return () => {
      clearTimeout(initial);
      if (timer) clearInterval(timer);
    };
  }, [refresh, intervalMs]);

  return { session, loading, error, refresh };
}