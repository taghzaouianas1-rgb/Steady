// Runs against a real MySQL database (see .env.test). It empties that database first.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../scripts/migrate.js';
import { app } from '../src/app.js';
import { pool, query } from '../src/lib/db.js';
import { localDate, addDays } from '../src/domain/dates.js';

let server;
let base;
const today = localDate('Africa/Casablanca');

before(async () => {
  assert.match(process.env.DB_NAME, /_test$/, 'tests only run on a database ending in _test');
  await migrate();
  await query('DELETE FROM users');
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server.close(); await pool.end(); });

async function call(method, path, token, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

const register = async (email) => (await call('POST', '/auth/register', null,
  { email, password: 'long-password', displayName: 'Test', timezone: 'Africa/Casablanca' })).body.token;

const read = { name: 'Read', category: 'growth', icon: 'book', color: '#6f8f7a', type: 'numeric', unit: 'pages', target: 20 };

test('onboarding, approval, logging, offline sync and privacy', async () => {
  const a = await register('a@example.com');
  const b = await register('b@example.com');
  assert.equal((await call('GET', '/today')).status, 401);

  const setup = await call('POST', '/challenges/onboarding', a, { habits: [read], bedTime: '23:00' });
  assert.equal(setup.status, 201);
  let now = await call('GET', '/today', a);
  assert.equal(now.body.challenge.status, 'draft');
  assert.equal((await call('POST', `/challenges/${setup.body.challengeId}/activate`, b)).status, 404);
  assert.equal((await call('POST', `/challenges/${setup.body.challengeId}/activate`, a)).status, 204);

  const id = now.body.habits[0].id;
  const put = (token, value, updatedAt, date = today) =>
    call('PUT', `/habits/${id}/entries/${date}`, token, { value, updatedAt });

  const newer = new Date(Date.now() - 1000).toISOString();
  const older = new Date(Date.now() - 60000).toISOString();
  assert.equal((await put(a, 25, newer)).status, 200);
  await put(a, 25, newer); // sent twice: still one entry
  assert.equal((await put(a, 3, older)).body.value, 25); // stale offline edit is ignored
  assert.equal((await query('SELECT COUNT(*) AS n FROM habit_entries'))[0].n, 1);

  now = await call('GET', '/today', a);
  assert.equal(now.body.habits[0].status, 'done');
  assert.equal(now.body.challenge.day, 1);
  assert.equal(now.body.streak.current, 1);

  // Another user can't see or change it.
  assert.equal((await put(b, 1, newer)).status, 404);
  assert.equal((await call('GET', '/habits', b)).body.length, 0);
  assert.equal((await put(a, 5, newer, addDays(today, 5))).status, 400);

  const progress = await call('GET', '/progress', a);
  assert.equal(progress.body.completionRate, 100);

  // Changing the target keeps one history per day.
  const changed = await call('PATCH', `/habits/${id}`, a, { target: 30 });
  assert.equal(changed.body.schedules.at(-1).target, 30);

  assert.equal((await call('DELETE', '/me', a, { password: 'wrong-password' })).status, 400);
  assert.equal((await call('DELETE', '/me', a, { password: 'long-password' })).status, 204);
  assert.equal((await query('SELECT COUNT(*) AS n FROM habits'))[0].n, 0);
});
