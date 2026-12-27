// Passwords use scrypt and sessions use random tokens, both built into Node.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';
import { HttpError } from './http.js';

const scryptAsync = promisify(scrypt);
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function checkPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(actual, Buffer.from(key, 'hex'));
}

export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + Number(process.env.SESSION_DAYS || 30) * 86400000);
  await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [sha256(token), userId, expires]);
  return token;
}

export const destroySession = (token) => query('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)]);

export async function requireUser(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'Please sign in.');
  const rows = await query(
    'SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()', [sha256(token)]);
  if (!rows.length) throw new HttpError(401, 'Your session has expired. Please sign in again.');
  req.userId = rows[0].user_id;
  req.token = token;
  next();
}
