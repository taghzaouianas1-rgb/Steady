import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localDate, addDays, weekday, isDate } from '../src/domain/dates.js';
import { dayStatus, daySummary, streaks, weekProgress, completionRate } from '../src/domain/progress.js';

const habit = (over = {}) => ({
  id: 1, type: 'binary', start_date: '2026-03-01', end_date: null, archived_on: null,
  schedules: [{ effective_from: '2026-03-01', period: 'daily', target: 1, days_mask: 127 }], ...over,
});
const day = (date, scheduled, done) => ({ date, scheduled, done });

test('local date follows the time zone at midnight', () => {
  const instant = new Date('2026-03-08T23:30:00Z');
  assert.equal(localDate('UTC', instant), '2026-03-08');
  assert.equal(localDate('Asia/Tokyo', instant), '2026-03-09');
  assert.equal(localDate('America/New_York', instant), '2026-03-08');
});

test('date maths is not shifted by daylight saving', () => {
  assert.equal(addDays('2026-03-07', 1), '2026-03-08');
  assert.equal(addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(weekday('2026-12-27'), 6); // Sunday
  assert.equal(isDate('2026-02-30'), false);
});

test('numeric habit: unreported, partial, done', () => {
  const h = habit({ type: 'numeric' });
  const s = { period: 'daily', target: 10000 };
  assert.equal(dayStatus(h, s, undefined), 'unreported');
  assert.equal(dayStatus(h, s, { value: 4000, outcome: 'none' }), 'partial');
  assert.equal(dayStatus(h, s, { value: 10000, outcome: 'none' }), 'done');
});

test('a new target does not change past days', () => {
  const h = habit({ type: 'numeric', schedules: [
    { effective_from: '2026-03-01', period: 'daily', target: 5, days_mask: 127 },
    { effective_from: '2026-03-10', period: 'daily', target: 20, days_mask: 127 },
  ] });
  const entries = new Map([['1:2026-03-05', { value: 6, outcome: 'none' }], ['1:2026-03-11', { value: 6, outcome: 'none' }]]);
  assert.equal(daySummary([h], entries, '2026-03-05').done, 1);
  assert.equal(daySummary([h], entries, '2026-03-11').done, 0);
});

test('unscheduled days are not counted', () => {
  const h = habit({ schedules: [{ effective_from: '2026-03-01', period: 'daily', target: 1, days_mask: 1 }] }); // Mondays
  assert.equal(daySummary([h], new Map(), '2026-03-02').scheduled, 1);
  assert.equal(daySummary([h], new Map(), '2026-03-03').scheduled, 0);
});

test('streaks skip rest days and allow an unfinished today', () => {
  const days = [day('2026-03-01', 1, 1), day('2026-03-02', 1, 0), day('2026-03-03', 1, 1),
    day('2026-03-04', 0, 0), day('2026-03-05', 1, 1), day('2026-03-06', 1, 0)];
  assert.deepEqual(streaks(days, '2026-03-06'), { current: 2, longest: 2 });
  assert.deepEqual(streaks(days, '2026-03-07'), { current: 0, longest: 2 });
});

test('weekly goal adds up across the week', () => {
  const h = habit({ schedules: [{ effective_from: '2026-03-01', period: 'weekly', target: 3, days_mask: 127 }] });
  const entries = new Map(['2026-03-02', '2026-03-04', '2026-03-06'].map((d) => [`1:${d}`, { value: 0, outcome: 'done' }]));
  assert.deepEqual(weekProgress(h, entries, '2026-03-05'), { current: 2, target: 3, done: false });
  assert.equal(weekProgress(h, entries, '2026-03-06').done, true);
});

test('completion rate', () => {
  assert.equal(completionRate([day('a', 4, 3), day('b', 0, 0)]), 75);
  assert.equal(completionRate([]), null);
});
