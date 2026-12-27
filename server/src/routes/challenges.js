import { Router } from 'express';
import { query, transaction } from '../lib/db.js';
import { check, text, time, HttpError } from '../lib/http.js';
import { localDate, addDays } from '../domain/dates.js';
import { validateHabit, insertHabit } from './habits.js';
import { getProfile } from './me.js';

export const challenges = Router();

// Onboarding creates the habits and a DRAFT challenge. Nothing starts until the user approves it.
challenges.post('/onboarding', async (req, res) => {
  const { habits = [], wakeTime, bedTime, challengeMode = 'solo', title = 'My 30 days' } = req.body;
  check(Array.isArray(habits) && habits.length >= 1 && habits.length <= 12, 'Choose between 1 and 12 habits.');
  habits.forEach(validateHabit);
  check(!wakeTime || time(wakeTime), 'Invalid wake-up time.');
  check(!bedTime || time(bedTime), 'Invalid bedtime.');
  check(challengeMode === 'solo' || challengeMode === 'shared', 'Invalid challenge type.');
  check(text(title, 80), 'Give your challenge a name.');
  const profile = await getProfile(req.userId);
  if (profile.onboarded_at) throw new HttpError(409, 'You have already set up your account.');
  const today = localDate(profile.timezone);

  const id = await transaction(async (run) => {
    await run(
      `UPDATE user_preferences SET wake_time = ?, bed_time = ?, challenge_mode = ?, onboarded_at = UTC_TIMESTAMP()
       WHERE user_id = ?`, [wakeTime || null, bedTime || null, challengeMode, req.userId]);
    const { insertId } = await run('INSERT INTO challenges (owner_id, title) VALUES (?, ?)', [req.userId, title.trim()]);
    await run("INSERT INTO challenge_members (challenge_id, user_id, role) VALUES (?, ?, 'owner')", [insertId, req.userId]);
    for (const h of habits) {
      const habitId = await insertHabit(run, req.userId, h, today);
      await run('INSERT INTO challenge_habits (challenge_id, habit_id) VALUES (?, ?)', [insertId, habitId]);
    }
    return insertId;
  });
  res.status(201).json({ challengeId: id });
});

challenges.post('/:id/activate', async (req, res) => {
  const { timezone } = await getProfile(req.userId);
  const today = localDate(timezone);
  const result = await query(
    `UPDATE challenges SET status = 'active', start_date = ?, end_date = ?
     WHERE id = ? AND owner_id = ? AND status = 'draft'`, [today, addDays(today, 29), req.params.id, req.userId]);
  if (!result.affectedRows) throw new HttpError(404, 'No draft challenge to start.');
  await query('UPDATE challenge_members SET joined_on = ? WHERE challenge_id = ? AND user_id = ?', [today, req.params.id, req.userId]);
  res.status(204).end();
});

// Start another 30 days with the current habits. Old challenges stay in history.
challenges.post('/', async (req, res) => {
  const open = await query("SELECT id FROM challenges WHERE owner_id = ? AND status IN ('draft','active') AND (end_date IS NULL OR end_date >= ?)",
    [req.userId, localDate((await getProfile(req.userId)).timezone)]);
  if (open.length) throw new HttpError(409, 'You already have a challenge in progress.');
  const id = await transaction(async (run) => {
    await run("UPDATE challenges SET status = 'completed' WHERE owner_id = ? AND status = 'active'", [req.userId]);
    const { insertId } = await run("INSERT INTO challenges (owner_id, title) VALUES (?, 'My next 30 days')", [req.userId]);
    await run("INSERT INTO challenge_members (challenge_id, user_id, role) VALUES (?, ?, 'owner')", [insertId, req.userId]);
    await run('INSERT INTO challenge_habits (challenge_id, habit_id) SELECT ?, id FROM habits WHERE user_id = ? AND archived_on IS NULL', [insertId, req.userId]);
    return insertId;
  });
  res.status(201).json({ challengeId: id });
});
