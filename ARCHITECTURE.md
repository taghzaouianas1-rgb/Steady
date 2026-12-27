# Architecture

```
Phone (Expo app)                     Server                  MySQL
screens -> useResource/outbox  ->  Express routes  ->  parameterized queries
           AsyncStorage cache        domain rules (pure functions)
```

## Folders
- `server/src/domain`: dates, targets, streaks. Pure functions, unit tested.
- `server/src/routes`: REST endpoints. `server/src/lib`: database, login, validation.
- `server/migrations`: numbered SQL files, each run once.
- `mobile/src/app`: one file per screen (Expo Router).
- `mobile/src/components`, `context`, `lib`, `data`, `theme.js` (design tokens).

## Data model
users 1-1 user_preferences, notification_preferences. users 1-n sessions, habits, challenges.
habits 1-n habit_schedules (versioned goals), habit_entries (one per habit per day),
reminder_schedules. challenges n-n users (challenge_members), n-n habits (challenge_habits,
private by default). challenges 1-n partner_invitations. users 1-n activity_records.

## Rules
- Timestamps are UTC. Habit days are the user's local date.
- Changing a goal adds a schedule version; old days keep the old goal.
- Archiving keeps history.
- "Unreported" (no entry) is different from a setback.
- Streak: consecutive days with every daily habit done. Rest days are skipped; an
  unfinished today does not break it. Weekly goals are not part of the daily streak.
- Offline: changes go to an outbox first. The server upserts on (habit, date), and the
  newest edit time wins, so retries are safe.

## API (`/api`, Bearer token except register/login/health)
| Method and path | Purpose |
|---|---|
| POST /auth/register, /auth/login, /auth/logout | Account session |
| GET, PATCH, DELETE /me ; GET /me/export | Profile, deletion, export |
| GET, POST /habits ; PATCH, DELETE /habits/:id | Habits |
| PUT /habits/:id/entries/:date | Log a day (idempotent) |
| POST /challenges/onboarding, /challenges, /challenges/:id/activate | 30-day challenges |
| GET /today?date=, /progress | Dashboard and analytics |

## Next steps
1. Reminders: local notifications, quiet hours, daily limit, skip completed habits.
2. Partner challenges: invite code, per-habit sharing, encouragement; authorization tests.
3. Health data: steps and sleep through a development build, with manual fallback.
4. App tests and an accessibility pass on real devices.
