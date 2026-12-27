// Demo account with a 30-day challenge that is on day 30. Demo data only.
import { pool, query, transaction } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/auth.js';
import { insertHabit } from '../src/routes/habits.js';
import { localDate, addDays } from '../src/domain/dates.js';

const timezone = 'Africa/Casablanca';
const today = localDate(timezone);
const start = addDays(today, -29);
const email = 'demo@steady.local';

const habits = [
  { name: 'Walk 10,000 steps', category: 'fitness', icon: 'walk', color: '#6E9078', type: 'numeric', unit: 'steps', target: 10000 },
  { name: 'Read', category: 'growth', icon: 'book', color: '#6D87A8', type: 'numeric', unit: 'pages', target: 20 },
  { name: 'Prayer', category: 'mindfulness', icon: 'moon', color: '#8E7FB0', type: 'binary' },
  { name: 'No added sugar', category: 'nutrition', icon: 'nutrition', color: '#B08A5E', type: 'avoidance' },
];

await query('DELETE FROM users WHERE email = ?', [email]);
const hash = await hashPassword('demo-password');
await transaction(async (run) => {
  const { insertId: user } = await run("INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, 'Demo')", [email, hash]);
  await run('INSERT INTO user_preferences (user_id, timezone, onboarded_at) VALUES (?, ?, UTC_TIMESTAMP())', [user, timezone]);
  await run('INSERT INTO notification_preferences (user_id) VALUES (?)', [user]);
  const { insertId: challenge } = await run(
    "INSERT INTO challenges (owner_id, title, status, start_date, end_date) VALUES (?, 'A calmer month', 'active', ?, ?)", [user, start, today]);
  await run("INSERT INTO challenge_members (challenge_id, user_id, role, joined_on) VALUES (?, ?, 'owner', ?)", [challenge, user, start]);
  for (const [i, h] of habits.entries()) {
    const habit = await insertHabit(run, user, h, start);
    await run('INSERT INTO challenge_habits (challenge_id, habit_id) VALUES (?, ?)', [challenge, habit]);
    for (let d = 0; d < 30; d += 1) {
      const roll = (d * 7 + i * 3) % 11; // repeatable variety
      if (roll === 0 && d < 22) continue; // unreported day
      if (d === 29 && i > 1) continue; // today is only half done
      const measured = h.type === 'numeric';
      const value = measured ? (roll === 5 && d < 22 ? h.target / 2 : h.target) : 0;
      const outcome = measured ? 'none' : h.type === 'avoidance' && roll === 4 && d < 22 ? 'setback' : 'done';
      await run('INSERT INTO habit_entries (habit_id, user_id, entry_date, value, outcome, client_updated_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(3))',
        [habit, user, addDays(start, d), value, outcome]);
    }
  }
});
console.log('Demo login: demo@steady.local / demo-password');
await pool.end();
