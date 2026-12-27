import { Router } from 'express';
import { query } from '../lib/db.js';
import { check } from '../lib/http.js';
import { loadHabits, loadEntries } from '../lib/habitData.js';
import { localDate, addDays, daysBetween, weekStart, isDate } from '../domain/dates.js';
import { isScheduledOn, scheduleOn, dayStatus, weekProgress, daySummary, streaks, completionRate } from '../domain/progress.js';
import { getProfile } from './me.js';

export const dashboard = Router();

async function currentChallenge(userId, today) {
  const [c] = await query(
    `SELECT id, title, status, start_date, end_date FROM challenges
     WHERE owner_id = ? AND status <> 'cancelled' ORDER BY id DESC LIMIT 1`, [userId]);
  if (!c) return null;
  if (c.status === 'draft') return { ...c, day: 0 };
  const finished = today > c.end_date;
  return { ...c, status: finished ? 'completed' : c.status, day: Math.min(30, daysBetween(c.start_date, today) + 1) };
}

// Every day from the first habit until today (at most one year).
async function history(userId, today) {
  const habits = await loadHabits(userId);
  let from = habits.reduce((min, h) => (h.start_date < min ? h.start_date : min), today);
  if (daysBetween(from, today) > 365) from = addDays(today, -365);
  const entries = await loadEntries(userId, weekStart(from), today);
  const days = [];
  for (let d = from; d <= today; d = addDays(d, 1)) days.push(daySummary(habits, entries, d));
  return { habits, entries, days };
}

dashboard.get('/today', async (req, res) => {
  const profile = await getProfile(req.userId);
  const today = localDate(profile.timezone);
  const date = req.query.date ?? today;
  check(isDate(date) && date <= addDays(today, 1), 'Invalid date.');
  const { habits, entries, days } = await history(req.userId, date > today ? date : today);
  const list = habits.filter((h) => isScheduledOn(h, date)).map((h) => {
    const schedule = scheduleOn(h, date);
    const entry = entries.get(`${h.id}:${date}`);
    return {
      id: h.id, name: h.name, icon: h.icon, color: h.color, type: h.type, unit: h.unit,
      trackingMethod: h.tracking_method, period: schedule.period, target: schedule.target,
      value: entry?.value ?? 0, outcome: entry?.outcome ?? 'none', note: entry?.note ?? '',
      status: dayStatus(h, schedule, entry),
      week: schedule.period === 'weekly' ? weekProgress(h, entries, date) : null,
    };
  });
  res.json({ date, challenge: await currentChallenge(req.userId, today), streak: streaks(days, today), habits: list });
});

dashboard.get('/progress', async (req, res) => {
  const { timezone } = await getProfile(req.userId);
  const today = localDate(timezone);
  const { habits, entries, days } = await history(req.userId, today);
  const challenge = await currentChallenge(req.userId, today);
  const inChallenge = challenge?.start_date
    ? days.filter((d) => d.date >= challenge.start_date && d.date <= challenge.end_date) : [];
  const perHabit = habits.filter((h) => !h.archived_on).map((h) => {
    let scheduled = 0;
    let done = 0;
    for (const { date } of days) {
      if (!isScheduledOn(h, date) || scheduleOn(h, date).period !== 'daily') continue;
      scheduled += 1;
      if (dayStatus(h, scheduleOn(h, date), entries.get(`${h.id}:${date}`)) === 'done') done += 1;
    }
    return { id: h.id, name: h.name, color: h.color, icon: h.icon, scheduled, done };
  });
  res.json({
    today, challenge, streak: streaks(days, today),
    completionRate: completionRate(inChallenge.length ? inChallenge : days),
    days: inChallenge.length ? inChallenge : days.slice(-30),
    habits: perHabit,
  });
});
