"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSession, type TableSession } from "@/lib/order-api";

/**
 * Polls a table session on an interval.
 * Overlapping requests are skipped and in-flight fetches are aborted on
 * unmount/interval change so slow responses can't pile up.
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

  const inFlight = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const onExpiredRef = useRef(onExpired);

  useEffect(() => {
    onExpiredRef.current = onExpired;
  }, [onExpired]);

  const refresh = useCallback(async () => {
    if (!enabled || !sessionId) return;
    if (inFlight.current) return;
    inFlight.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const next = await fetchSession(slug, sessionId, controller.signal);
      setSession(next);
      setError(null);
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : "Could not load your session";
      // If the session was not found or has expired, clear it from storage
      // so the customer can start fresh rather than seeing an error loop.
      if (
        msg.toLowerCase().includes("not found") ||
        msg.toLowerCase().includes("expired") ||
        msg.toLowerCase().includes("410")
      ) {
        onExpiredRef.current?.();
      }
      setError(msg);
    } finally {
      inFlight.current = false;
      if (abortRef.current === controller) abortRef.current = null;
      setLoading(false);
    }
  }, [enabled, sessionId, slug]);

  useEffect(() => {
    const initial = setTimeout(() => void refresh(), 0);
    const timer =
      intervalMs > 0 ? setInterval(refresh, intervalMs) : undefined;
    return () => {
      clearTimeout(initial);
      if (timer) clearInterval(timer);
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [refresh, intervalMs]);

  return { session, loading, error, refresh };
}