// DEMO ONLY: a pretend server that runs inside the browser, with sample data.
// The real app uses the Express API in /server. Nothing here is sent anywhere.
// dates.js and progress.js are copies of server/src/domain (see scripts/build-demo.mjs).
import { readJSON, writeJSON, setToken } from '../storage';
import { deviceTimezone } from '../dates';
import { addDays, daysBetween, localDate, weekStart } from './dates';
import { completionRate, dayStatus, daySummary, isScheduledOn, scheduleOn, streaks, weekProgress } from './progress';

const today = () => localDate(deviceTimezone());

const profile = (name, onboarded) => ({
  id: 1, email: 'demo@steady.local', display_name: name, timezone: deviceTimezone(), language: 'en',
  wake_time: '07:00:00', bed_time: '23:00:00', challenge_mode: 'solo', onboarded_at: onboarded ? today() : null,
});

function addHabit(db, h, start) {
  const id = db.nextId++;
  db.habits.push({
    id, name: h.name, category: h.category, icon: h.icon, color: h.color, type: h.type, unit: h.unit ?? '',
    description: '', tracking_method: 'manual', start_date: start, end_date: null, archived_on: null,
    schedules: [{ effective_from: start, period: h.period ?? 'daily', target: Number(h.target ?? 1), days_mask: h.daysMask ?? 127 }],
  });
  return id;
}

// A challenge on day 18, so every screen has something to show.
function sample() {
  const start = addDays(today(), -17);
  const db = { nextId: 1, habits: [], entries: {}, profile: profile('Demo', true) };
  db.challenge = { id: 1, title: 'A calmer month', status: 'active', start_date: start, end_date: addDays(start, 29) };
  const habits = [
    { name: 'Walk 10,000 steps', category: 'fitness', icon: 'walk', color: '#6E9078', type: 'numeric', unit: 'steps', target: 10000 },
    { name: 'Read', category: 'growth', icon: 'book', color: '#6D87A8', type: 'numeric', unit: 'pages', target: 20 },
    { name: 'Study', category: 'growth', icon: 'school', color: '#5F8F94', type: 'timed', unit: 'min', target: 60 },
    { name: 'Prayer', category: 'mindfulness', icon: 'moon', color: '#8E7FB0', type: 'binary' },
    { name: 'No added sugar', category: 'nutrition', icon: 'nutrition', color: '#B08A5E', type: 'avoidance' },
  ];
  habits.forEach((h, i) => {
    const id = addHabit(db, h, start);
    for (let d = 0; d < 18; d += 1) {
      const roll = (d * 7 + i * 3) % 11;
      if (d === 17 && i > 1) continue; // today is still in progress
      if (roll === 0 && d < 12) continue;
      const measured = h.type === 'numeric' || h.type === 'timed';
      const value = measured ? (roll === 5 && d < 12 ? h.target / 2 : h.target) : 0;
      const outcome = measured ? 'none' : h.type === 'avoidance' && roll === 4 && d < 12 ? 'setback' : 'done';
      db.entries[`${id}:${addDays(start, d)}`] = { habit_id: id, entry_date: addDays(start, d), value, outcome, note: '' };
    }
  });
  return db;
}

export async function startDemo() {
  if (await readJSON('demo')) return;
  await writeJSON('demo', sample());
  await setToken('demo');
}

function history(db) {
  const now = today();
  const from = db.habits.reduce((min, h) => (h.start_date < min ? h.start_date : min), now);
  const entries = new Map(Object.entries(db.entries));
  const days = [];
  for (let d = from; d <= now; d = addDays(d, 1)) days.push(daySummary(db.habits, entries, d));
  return { entries, days };
}

function challengeNow(db) {
  const c = db.challenge;
  if (!c) return null;
  if (c.status === 'draft') return { ...c, day: 0 };
  return { ...c, status: today() > c.end_date ? 'completed' : c.status, day: Math.min(30, daysBetween(c.start_date, today()) + 1) };
}

function todayView(db, date) {
  const { entries, days } = history(db);
  const habits = db.habits.filter((h) => isScheduledOn(h, date)).map((h) => {
    const s = scheduleOn(h, date);
    const e = entries.get(`${h.id}:${date}`);
    return {
      id: h.id, name: h.name, icon: h.icon, color: h.color, type: h.type, unit: h.unit, period: s.period, target: s.target,
      value: e?.value ?? 0, outcome: e?.outcome ?? 'none', note: e?.note ?? '', status: dayStatus(h, s, e),
      week: s.period === 'weekly' ? weekProgress(h, entries, date) : null,
    };
  });
  return { date, challenge: challengeNow(db), streak: streaks(days, today()), habits };
}

function progressView(db) {
  const { entries, days } = history(db);
  const c = challengeNow(db);
  const inside = c?.start_date ? days.filter((d) => d.date >= c.start_date && d.date <= c.end_date) : [];
  const perHabit = db.habits.filter((h) => !h.archived_on).map((h) => {
    let scheduled = 0;
    let done = 0;
    for (const { date } of days) {
      if (!isScheduledOn(h, date) || scheduleOn(h, date).period !== 'daily') continue;
      scheduled += 1;
      if (dayStatus(h, scheduleOn(h, date), entries.get(`${h.id}:${date}`)) === 'done') done += 1;
    }
    return { id: h.id, name: h.name, color: h.color, icon: h.icon, scheduled, done };
  });
  const shown = inside.length ? inside : days.filter((d) => d.date >= weekStart(addDays(today(), -28)));
  return { today: today(), challenge: c, streak: streaks(days, today()), completionRate: completionRate(shown), days: shown, habits: perHabit };
}

export async function demoApi(path, { method = 'GET', body } = {}) {
  let db = (await readJSON('demo')) ?? sample();
  const [route, search] = path.split('?');
  const parts = route.split('/').filter(Boolean);
  const save = async (result = null) => { await writeJSON('demo', db); return result; };

  if (parts[0] === 'auth') {
    if (parts[1] === 'logout') return null;
    if (parts[1] === 'register') db = { nextId: 1, habits: [], entries: {}, challenge: null, profile: profile(body.displayName || 'You', false) };
    return save({ token: 'demo' });
  }
  if (route === '/me/export') return db;
  if (route === '/me') {
    if (method === 'DELETE') { db = sample(); return save(); }
    if (method === 'PATCH') {
      const names = { displayName: 'display_name', wakeTime: 'wake_time', bedTime: 'bed_time', timezone: 'timezone' };
      for (const [from, to] of Object.entries(names)) if (body[from] !== undefined) db.profile[to] = body[from];
      return save(db.profile);
    }
    return db.profile;
  }
  if (route === '/today') return todayView(db, new URLSearchParams(search).get('date') ?? today());
  if (route === '/progress') return progressView(db);
  if (parts[0] === 'habits') {
    const habit = db.habits.find((h) => String(h.id) === parts[1]);
    if (parts[2] === 'entries') {
      db.entries[`${habit.id}:${parts[3]}`] = { habit_id: habit.id, entry_date: parts[3], value: body.value, outcome: body.outcome, note: body.note };
      return save();
    }
    if (method === 'POST') { addHabit(db, body, today()); return save(); }
    if (method === 'DELETE') { habit.archived_on = today(); return save(); }
    if (method === 'PATCH') {
      Object.assign(habit, { name: body.name, icon: body.icon, color: body.color, unit: body.unit });
      habit.schedules = [...habit.schedules.filter((s) => s.effective_from !== today()),
        { effective_from: today(), period: body.period, target: body.target, days_mask: body.daysMask }];
      return save();
    }
    return db.habits.filter((h) => !h.archived_on);
  }
  if (parts[0] === 'challenges') {
    if (parts[1] === 'onboarding') {
      body.habits.forEach((h) => addHabit(db, h, today()));
      db.profile.onboarded_at = today();
      db.challenge = { id: 1, title: 'My 30 days', status: 'draft', start_date: null, end_date: null };
      return save({ challengeId: 1 });
    }
    if (parts[2] === 'activate') {
      Object.assign(db.challenge, { status: 'active', start_date: today(), end_date: addDays(today(), 29) });
      return save();
    }
    db.challenge = { id: db.challenge.id + 1, title: 'My next 30 days', status: 'draft', start_date: null, end_date: null };
    return save();
  }
  return null;
}
