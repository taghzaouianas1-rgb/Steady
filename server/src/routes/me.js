import { Router } from 'express';
import { query } from '../lib/db.js';
import { check, text, time } from '../lib/http.js';
import { checkPassword } from '../lib/auth.js';
import { isTimezone } from '../domain/dates.js';

export const me = Router();

export async function getProfile(userId) {
  const [row] = await query(
    `SELECT u.id, u.email, u.display_name, p.timezone, p.language, p.wake_time, p.bed_time,
            p.challenge_mode, p.onboarded_at
     FROM users u JOIN user_preferences p ON p.user_id = u.id WHERE u.id = ?`, [userId]);
  return row;
}

me.get('/', async (req, res) => res.json(await getProfile(req.userId)));

// Only the fields that are sent are changed. Column names come from this fixed list.
me.patch('/', async (req, res) => {
  const b = req.body;
  if (b.displayName !== undefined) {
    check(text(b.displayName, 60), 'Enter your name.');
    await query('UPDATE users SET display_name = ? WHERE id = ?', [b.displayName.trim(), req.userId]);
  }
  const fields = {
    timezone: [b.timezone, isTimezone],
    language: [b.language, (v) => text(v, 10)],
    wake_time: [b.wakeTime, time],
    bed_time: [b.bedTime, time],
    challenge_mode: [b.challengeMode, (v) => v === 'solo' || v === 'shared'],
  };
  for (const [column, [value, valid]] of Object.entries(fields)) {
    if (value === undefined) continue;
    const clearing = value === null && column.endsWith('_time');
    check(clearing || valid(value), `Invalid ${column}.`);
    await query(`UPDATE user_preferences SET ${column} = ? WHERE user_id = ?`, [value, req.userId]);
  }
  res.json(await getProfile(req.userId));
});

me.get('/export', async (req, res) => {
  const id = [req.userId];
  res.json({
    profile: await getProfile(req.userId),
    habits: await query('SELECT * FROM habits WHERE user_id = ?', id),
    schedules: await query('SELECT s.* FROM habit_schedules s JOIN habits h ON h.id = s.habit_id WHERE h.user_id = ?', id),
    entries: await query('SELECT * FROM habit_entries WHERE user_id = ?', id),
    challenges: await query('SELECT c.* FROM challenges c JOIN challenge_members m ON m.challenge_id = c.id WHERE m.user_id = ?', id),
  });
});

// Deleting the user cascades to all of their data.
me.delete('/', async (req, res) => {
  const [user] = await query('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
  check(typeof req.body.password === 'string' && await checkPassword(req.body.password, user.password_hash), 'Password is incorrect.');
  await query('DELETE FROM users WHERE id = ?', [req.userId]);
  res.status(204).end();
});
