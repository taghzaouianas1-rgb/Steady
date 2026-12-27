import express from 'express';
import { auth } from './routes/auth.js';
import { me } from './routes/me.js';
import { habits } from './routes/habits.js';
import { challenges } from './routes/challenges.js';
import { dashboard } from './routes/dashboard.js';
import { requireUser } from './lib/auth.js';

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));
// Only needed for trying the app in a web browser during development.
if (process.env.CORS_ORIGIN) {
  app.use((req, res, next) => {
    res.set({
      'Access-Control-Allow-Origin': process.env.CORS_ORIGIN,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE',
    });
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  });
}
app.use((req, res, next) => { req.body ??= {}; next(); });

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', auth);
app.use('/api/me', requireUser, me);
app.use('/api/habits', requireUser, habits);
app.use('/api/challenges', requireUser, challenges);
app.use('/api', requireUser, dashboard);

app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error.code || error.name, error.message); // never log request bodies
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : error.message });
});
