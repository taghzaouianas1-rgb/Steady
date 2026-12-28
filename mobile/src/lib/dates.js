const pad = (n) => String(n).padStart(2, '0');
export const toDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDate(new Date());
export const addDays = (date, n) => {
  const [y, m, d] = date.split('-').map(Number);
  return toDate(new Date(y, m - 1, d + n));
};
export const weekday = (date) => (new Date(`${date}T12:00:00`).getDay() + 6) % 7; // 0 = Monday
export const prettyDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
export const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
