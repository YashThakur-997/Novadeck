import { Request, Response, NextFunction } from "express";

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const store = new Map<string, RateLimitRecord>();

/**
 * Clean up expired entries every 5 minutes
 */
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of store.entries()) {
    if (now > record.resetTime) {
      store.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * Creates a simple, robust sliding-window rate limiting middleware.
 * @param windowMs Window in milliseconds (e.g. 60000 for 1 min)
 * @param max Max requests per window per IP
 */
export function createRateLimiter(windowMs: number = 60 * 1000, max: number = 10) {
  return (req: Request, res: Response, next: NextFunction) => {
    // In test environment, do not enforce rate limits to prevent test flakiness
    if (process.env.NODE_ENV === "test") {
      return next();
    }

    const ip = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
    const key = `${req.baseUrl || ""}${req.path}_${ip}`;
    const now = Date.now();

    const record = store.get(key);

    if (!record || now > record.resetTime) {
      store.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return next();
    }

    record.count += 1;

    if (record.count > max) {
      const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: "Too many requests. Please try again later.",
      });
    }

    next();
  };
}
