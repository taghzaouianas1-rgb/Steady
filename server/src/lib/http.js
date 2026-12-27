export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(condition, message) {
  if (!condition) throw new HttpError(400, message);
}

export const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

export const time = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(value);

// Small in-memory limiter to slow down password guessing.
export function rateLimit({ max, windowMs }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes.');
    hits.set(req.ip, [...recent, now]);
    next();
  };
}
