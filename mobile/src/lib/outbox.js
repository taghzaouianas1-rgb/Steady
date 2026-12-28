// Offline-first logging: every change is saved on the phone first, then sent.
import { api } from './api';
import { readJSON, writeJSON } from './storage';

let chain = Promise.resolve(); // one storage change at a time
const locked = (work) => (chain = chain.then(work, work));

export const pendingChanges = () => readJSON('outbox', []);

export const queueEntry = (change) => locked(async () => {
  const list = await pendingChanges();
  const others = list.filter((c) => !(c.habitId === change.habitId && c.date === change.date));
  await writeJSON('outbox', [...others, change]);
});

const remove = (sent) => locked(async () => {
  const list = await pendingChanges();
  await writeJSON('outbox', list.filter((c) =>
    !(c.habitId === sent.habitId && c.date === sent.date && c.updatedAt === sent.updatedAt)));
});

let running = null;
export function flush() {
  running ??= (async () => {
    for (const change of await pendingChanges()) {
      const { habitId, date, ...body } = change;
      try {
        await api(`/habits/${habitId}/entries/${date}`, { method: 'PUT', body });
      } catch (error) {
        // No connection, signed out or server trouble: keep it and retry later.
        if (error.status === 0 || error.status === 401 || error.status === 429 || error.status >= 500) break;
        console.warn('Change rejected by the server:', error.message);
      }
      await remove(change);
    }
  })().finally(() => { running = null; });
  return running;
}
