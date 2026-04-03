// Simple in-memory rate limiter — no external packages
// Uses a sliding window per IP

const windows = new Map();

export function rateLimit({ windowMs = 60_000, max = 20 } = {}) {
  return (req, res, next) => {
    const ip = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.socket.remoteAddress || "unknown";
    const now = Date.now();

    if (!windows.has(ip)) windows.set(ip, []);
    const hits = windows.get(ip).filter(t => now - t < windowMs);
    hits.push(now);
    windows.set(ip, hits);

    if (hits.length > max) {
      return res.status(429).json({
        error: `Too many requests. Max ${max} per ${windowMs / 1000}s window.`,
      });
    }

    next();
  };
}

// Clean up old entries every 5 minutes to prevent memory leak
setInterval(() => {
  const now = Date.now();
  for (const [ip, hits] of windows) {
    const fresh = hits.filter(t => now - t < 300_000);
    if (fresh.length === 0) windows.delete(ip);
    else windows.set(ip, fresh);
  }
}, 300_000);
