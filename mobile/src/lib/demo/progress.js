// Pure functions: no database, no network. Easy to test.
import { addDays, weekday, weekStart } from './dates.js';

// The schedule version that was in force on a given date.
export function scheduleOn(habit, date) {
  let current = null;
  for (const s of habit.schedules) { // sorted by effective_from
    if (s.effective_from <= date) current = s;
  }
  return current;
}

export function isActiveOn(habit, date) {
  return date >= habit.start_date
    && (!habit.end_date || date <= habit.end_date)
    && (!habit.archived_on || date < habit.archived_on);
}

export function isScheduledOn(habit, date) {
  const s = scheduleOn(habit, date);
  return Boolean(s) && isActiveOn(habit, date) && Boolean(s.days_mask & (1 << weekday(date)));
}

// 'done' | 'partial' | 'setback' | 'unreported'
// A missing entry is "unreported", which is different from a reported setback.
export function dayStatus(habit, schedule, entry) {
  if (!entry) return 'unreported';
  if (entry.outcome === 'setback') return 'setback';
  const measured = habit.type === 'numeric' || habit.type === 'timed';
  // Weekly goals add up over the week, so any logged amount counts for that day.
  if (measured && schedule?.period !== 'weekly') {
    if (entry.value >= schedule.target) return 'done';
    return entry.value > 0 ? 'partial' : 'unreported';
  }
  if (measured) return entry.value > 0 ? 'done' : 'unreported';
  return entry.outcome === 'done' ? 'done' : 'unreported';
}

export function weekProgress(habit, entries, date) {
  const schedule = scheduleOn(habit, date);
  const measured = habit.type === 'numeric' || habit.type === 'timed';
  let current = 0;
  for (let d = weekStart(date); d <= date; d = addDays(d, 1)) {
    const e = entries.get(`${habit.id}:${d}`);
    if (e) current += measured ? e.value : e.outcome === 'done' ? 1 : 0;
  }
  return { current, target: schedule.target, done: current >= schedule.target };
}

// Only habits with a DAILY goal that are scheduled that day count.
export function daySummary(habits, entries, date) {
  let scheduled = 0;
  let done = 0;
  let reported = 0;
  for (const habit of habits) {
    if (!isScheduledOn(habit, date)) continue;
    const schedule = scheduleOn(habit, date);
    if (schedule.period !== 'daily') continue;
    scheduled += 1;
    const status = dayStatus(habit, schedule, entries.get(`${habit.id}:${date}`));
    if (status === 'done') done += 1;
    if (status !== 'unreported') reported += 1;
  }
  return { date, scheduled, done, reported };
}

// A streak day = every scheduled habit done. Rest days are skipped.
// Today doesn't break the streak while it is still in progress.
export function streaks(days, today) {
  let current = 0;
  let longest = 0;
  for (const day of days) {
    if (day.scheduled === 0 || day.date > today) continue;
    if (day.done === day.scheduled) current += 1;
    else if (day.date !== today) current = 0;
    longest = Math.max(longest, current);
  }
  return { current, longest };
}

export function completionRate(days) {
  const scheduled = days.reduce((n, d) => n + d.scheduled, 0);
  const done = days.reduce((n, d) => n + d.done, 0);
  return scheduled ? Math.round((done / scheduled) * 100) : null;
}
