import { Router } from 'express';
import { query, transaction } from '../lib/db.js';
import { check, text, HttpError } from '../lib/http.js';
import { loadHabits } from '../lib/habitData.js';
import { localDate, addDays, isDate } from '../domain/dates.js';
import { getProfile } from './me.js';

export const habits = Router();

const CATEGORIES = ['fitness', 'nutrition', 'sleep', 'growth', 'mindfulness', 'custom'];
const TYPES = ['binary', 'numeric', 'timed', 'avoidance'];
const TRACKING = ['manual', 'health_steps', 'health_sleep'];

export function validateHabit(h) {
  check(h && text(h.name, 80), 'Give the habit a name.');
  check(CATEGORIES.includes(h.category), 'Choose a category.');
  check(TYPES.includes(h.type), 'Choose a habit type.');
  check(text(h.icon, 40), 'Choose an icon.');
  check(/^#[0-9a-fA-F]{6}$/.test(h.color), 'Choose a color.');
  check(TRACKING.includes(h.trackingMethod ?? 'manual'), 'Unknown tracking method.');
  check((h.description ?? '').length <= 500 && (h.unit ?? '').length <= 20, 'Text is too long.');
  validateSchedule(h);
}

function validateSchedule({ type, period = 'daily', target = 1, daysMask = 127 }) {
  check(period === 'daily' || period === 'weekly', 'Goal must be daily or weekly.');
  check(Number.isFinite(target) && target > 0 && target <= 1000000, 'Target must be a positive number.');
  check(Number.isInteger(daysMask) && daysMask >= 1 && daysMask <= 127, 'Pick at least one day.');
  if (period === 'daily' && (type === 'binary' || type === 'avoidance')) check(target === 1, 'This habit is simply done or not done.');
  if (period === 'weekly') check(type !== 'avoidance', 'Avoidance habits are tracked daily.');
}

export async function insertHabit(run, userId, h, startDate) {
  const { insertId } = await run(
    `INSERT INTO habits (user_id, name, category, icon, color, description, type, unit, tracking_method, start_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, h.name.trim(), h.category, h.icon, h.color, h.description ?? '', h.type, h.unit ?? '', h.trackingMethod ?? 'manual', startDate]);
  await run('INSERT INTO habit_schedules (habit_id, effective_from, period, target, days_mask) VALUES (?, ?, ?, ?, ?)',
    [insertId, startDate, h.period ?? 'daily', h.target ?? 1, h.daysMask ?? 127]);
  return insertId;
}

async function ownHabit(userId, habitId) {
  const [habit] = (await loadHabits(userId)).filter((h) => String(h.id) === String(habitId));
  if (!habit) throw new HttpError(404, 'Habit not found.');
  return habit;
}

habits.get('/', async (req, res) => {
  res.json((await loadHabits(req.userId)).filter((h) => !h.archived_on));
});

habits.post('/', async (req, res) => {
  validateHabit(req.body);
  const { timezone } = await getProfile(req.userId);
  const today = localDate(timezone);
  const id = await transaction(async (run) => {
    const habitId = await insertHabit(run, req.userId, req.body, today);
    // New habits join the running challenge.
    await run(
      `INSERT INTO challenge_habits (challenge_id, habit_id)
       SELECT c.id, ? FROM challenges c WHERE c.owner_id = ? AND c.status = 'active'`, [habitId, req.userId]);
    return habitId;
  });
  res.status(201).json(await ownHabit(req.userId, id));
});

// Changing a goal starts a new schedule version from today. History is untouched.
habits.patch('/:id', async (req, res) => {
  const habit = await ownHabit(req.userId, req.params.id);
  const latest = habit.schedules.at(-1);
  const next = {
    name: habit.name, category: habit.category, icon: habit.icon, color: habit.color, type: habit.type,
    unit: habit.unit, description: habit.description, trackingMethod: habit.tracking_method,
    period: latest.period, target: latest.target, daysMask: latest.days_mask,
    ...req.body,
  };
  next.type = habit.type; // the type can't change, it would rewrite history
  validateHabit(next);
  const { timezone } = await getProfile(req.userId);
  await transaction(async (run) => {
    await run('UPDATE habits SET name = ?, category = ?, icon = ?, color = ?, description = ?, unit = ? WHERE id = ?',
      [next.name.trim(), next.category, next.icon, next.color, next.description, next.unit, habit.id]);
    await run(
      `INSERT INTO habit_schedules (habit_id, effective_from, period, target, days_mask) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE period = VALUES(period), target = VALUES(target), days_mask = VALUES(days_mask)`,
      [habit.id, localDate(timezone), next.period, next.target, next.daysMask]);
  });
  res.json(await ownHabit(req.userId, habit.id));
});

// Archive instead of delete, so past progress stays correct.
habits.delete('/:id', async (req, res) => {
  const habit = await ownHabit(req.userId, req.params.id);
  const { timezone } = await getProfile(req.userId);
  await query('UPDATE habits SET archived_on = ? WHERE id = ?', [localDate(timezone), habit.id]);
  res.status(204).end();
});

// Idempotent: sending the same change twice gives the same result, and an older
// offline edit never overwrites a newer one.
habits.put('/:id/entries/:date', async (req, res) => {
  const habit = await ownHabit(req.userId, req.params.id);
  const { date } = req.params;
  const { value = 0, outcome = 'none', note = '', updatedAt } = req.body;
  const { timezone } = await getProfile(req.userId);
  check(isDate(date), 'Invalid date.');
  check(date >= habit.start_date, 'This habit had not started on that day.');
  check(date <= addDays(localDate(timezone), 1), 'You cannot log future days.'); // +1 allows for travel
  check(Number.isFinite(value) && value >= 0 && value <= 1000000, 'Invalid amount.');
  check(['none', 'done', 'setback'].includes(outcome), 'Invalid outcome.');
  check(outcome !== 'setback' || habit.type === 'avoidance', 'Setbacks only apply to avoidance habits.');
  check(typeof note === 'string' && note.length <= 500, 'Note is too long.');
  check(typeof updatedAt === 'string' && !Number.isNaN(Date.parse(updatedAt)), 'Missing edit time.');
  // A device clock set in the future must not block later edits.
  const editedAt = new Date(Math.min(Date.parse(updatedAt), Date.now()));

  // client_updated_at is assigned last because MySQL applies these left to right.
  await query(
    `INSERT INTO habit_entries (habit_id, user_id, entry_date, value, outcome, note, client_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?) AS new
     ON DUPLICATE KEY UPDATE
       value   = IF(new.client_updated_at >= habit_entries.client_updated_at, new.value, habit_entries.value),
       outcome = IF(new.client_updated_at >= habit_entries.client_updated_at, new.outcome, habit_entries.outcome),
       note    = IF(new.client_updated_at >= habit_entries.client_updated_at, new.note, habit_entries.note),
       client_updated_at = GREATEST(new.client_updated_at, habit_entries.client_updated_at)`,
    [habit.id, req.userId, date, value, outcome, note, editedAt]);
  const [entry] = await query(
    'SELECT habit_id, entry_date, value, outcome, note, source FROM habit_entries WHERE habit_id = ? AND entry_date = ?',
    [habit.id, date]);
  res.json(entry);
});
