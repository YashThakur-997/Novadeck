"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchSession, type TableSession } from "@/lib/order-api";

export function useSession(
  slug: string,
  sessionId: string | null,
  enabled = true,
  intervalMs = 3000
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
      setError(
        err instanceof Error ? err.message : "Could not load your session"
      );
    } finally {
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
    };
  }, [refresh, intervalMs]);

  return { session, loading, error, refresh };
}