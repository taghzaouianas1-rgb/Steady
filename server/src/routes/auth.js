import { Router } from 'express';
import { query, transaction } from '../lib/db.js';
import { check, text, rateLimit, HttpError } from '../lib/http.js';
import { hashPassword, checkPassword, createSession, destroySession, requireUser } from '../lib/auth.js';
import { isTimezone } from '../domain/dates.js';

export const auth = Router();
const limiter = rateLimit({ max: 20, windowMs: 15 * 60 * 1000 });

auth.post('/register', limiter, async (req, res) => {
  const { email, password, displayName, timezone = 'UTC' } = req.body;
  check(text(email, 254) && /^\S+@\S+\.\S+$/.test(email), 'Enter a valid email address.');
  check(typeof password === 'string' && password.length >= 8 && password.length <= 200, 'Use a password of at least 8 characters.');
  check(text(displayName, 60), 'Enter your name.');
  check(isTimezone(timezone), 'Unknown time zone.');
  const hash = await hashPassword(password);
  let userId;
  try {
    userId = await transaction(async (run) => {
      const { insertId } = await run('INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)',
        [email.trim().toLowerCase(), hash, displayName.trim()]);
      await run('INSERT INTO user_preferences (user_id, timezone) VALUES (?, ?)', [insertId, timezone]);
      await run('INSERT INTO notification_preferences (user_id) VALUES (?)', [insertId]);
      return insertId;
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'An account with this email already exists.');
    throw error;
  }
  res.status(201).json({ token: await createSession(userId) });
});

auth.post('/login', limiter, async (req, res) => {
  const { email, password } = req.body;
  check(text(email, 254) && text(password, 200), 'Enter your email and password.');
  const [user] = await query('SELECT id, password_hash FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  if (!user || !(await checkPassword(password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  res.json({ token: await createSession(user.id) });
});

auth.post('/logout', requireUser, async (req, res) => {
  await destroySession(req.token);
  res.status(204).end();
});
