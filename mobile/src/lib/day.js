// Mirrors the server rules so the screen updates instantly, even offline.
import { weekday } from './dates';

export function statusOf(habit, { value, outcome }) {
  if (outcome === 'setback') return 'setback';
  if (habit.type === 'numeric' || habit.type === 'timed') {
    if (value <= 0) return 'unreported';
    return habit.period === 'weekly' || value >= habit.target ? 'done' : 'partial';
  }
  return outcome === 'done' ? 'done' : 'unreported';
}

// Apply changes that haven't reached the server yet.
export function withPending(day, pending) {
  return {
    ...day,
    habits: day.habits.map((h) => {
      const change = pending.find((p) => p.habitId === h.id && p.date === day.date);
      if (!change) return h;
      const next = { ...h, value: change.value, outcome: change.outcome, note: change.note };
      return { ...next, status: statusOf(next, next), pending: true };
    }),
  };
}

// Used when offline on a day that was never downloaded.
export function emptyDay(habits, date) {
  const list = [];
  for (const h of habits) {
    const s = h.schedules.filter((v) => v.effective_from <= date).at(-1);
    if (!s || date < h.start_date || (h.archived_on && date >= h.archived_on) || !(s.days_mask & (1 << weekday(date)))) continue;
    list.push({
      id: h.id, name: h.name, icon: h.icon, color: h.color, type: h.type, unit: h.unit,
      period: s.period, target: s.target, value: 0, outcome: 'none', note: '', status: 'unreported', week: null,
    });
  }
  return { date, challenge: null, streak: null, habits: list };
}
