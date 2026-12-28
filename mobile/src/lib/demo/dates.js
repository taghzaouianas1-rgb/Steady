// Calendar dates are 'YYYY-MM-DD' strings. Arithmetic is done in UTC so DST can't shift a day.
export function localDate(timezone, instant = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
}

export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

// 0 = Monday ... 6 = Sunday
export const weekday = (date) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export const weekStart = (date) => addDays(date, -weekday(date));

export function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}

export function isTimezone(value) {
  try { localDate(value); return typeof value === 'string' && value.length > 0; } catch { return false; }
}
