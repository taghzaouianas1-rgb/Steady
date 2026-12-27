import { query } from './db.js';

// All of a user's habits, each with its schedule versions.
export async function loadHabits(userId) {
  const habits = await query('SELECT * FROM habits WHERE user_id = ? ORDER BY id', [userId]);
  const schedules = await query(
    `SELECT s.habit_id, s.effective_from, s.period, s.target, s.days_mask
     FROM habit_schedules s JOIN habits h ON h.id = s.habit_id
     WHERE h.user_id = ? ORDER BY s.effective_from`, [userId]);
  return habits.map((h) => ({ ...h, schedules: schedules.filter((s) => s.habit_id === h.id) }));
}

// Map of "habitId:date" -> entry
export async function loadEntries(userId, from, to) {
  const rows = await query(
    `SELECT habit_id, entry_date, value, outcome, note, source FROM habit_entries
     WHERE user_id = ? AND entry_date BETWEEN ? AND ?`, [userId, from, to]);
  return new Map(rows.map((r) => [`${r.habit_id}:${r.entry_date}`, r]));
}
