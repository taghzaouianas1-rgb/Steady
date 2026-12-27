-- All DATETIME columns are UTC. DATE columns (entry_date, start_date...) are the
-- user's LOCAL calendar date, so "today" stays correct across time zones and DST.

CREATE TABLE users (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name  VARCHAR(60)  NOT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Login tokens. Only the SHA-256 hash is stored.
CREATE TABLE sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id    BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE user_preferences (
  user_id        BIGINT UNSIGNED PRIMARY KEY,
  timezone       VARCHAR(64) NOT NULL DEFAULT 'UTC',
  language       VARCHAR(10) NOT NULL DEFAULT 'en',
  wake_time      TIME NULL,
  bed_time       TIME NULL,
  challenge_mode ENUM('solo','shared') NOT NULL DEFAULT 'solo',
  onboarded_at   DATETIME NULL,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE notification_preferences (
  user_id          BIGINT UNSIGNED PRIMARY KEY,
  enabled          BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_start      TIME NOT NULL DEFAULT '22:00:00',
  quiet_end        TIME NOT NULL DEFAULT '07:00:00',
  daily_limit      TINYINT UNSIGNED NOT NULL DEFAULT 4,
  daily_summary    BOOLEAN NOT NULL DEFAULT FALSE,
  streak_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE habits (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         BIGINT UNSIGNED NOT NULL,
  name            VARCHAR(80) NOT NULL,
  category        ENUM('fitness','nutrition','sleep','growth','mindfulness','custom') NOT NULL,
  icon            VARCHAR(40) NOT NULL,
  color           CHAR(7) NOT NULL,
  description     VARCHAR(500) NOT NULL DEFAULT '',
  type            ENUM('binary','numeric','timed','avoidance') NOT NULL,
  unit            VARCHAR(20) NOT NULL DEFAULT '',
  tracking_method ENUM('manual','health_steps','health_sleep') NOT NULL DEFAULT 'manual',
  start_date      DATE NOT NULL,
  end_date        DATE NULL,
  archived_on     DATE NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (user_id, archived_on),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Targets are versioned: changing a goal adds a row, so past days keep their old target.
CREATE TABLE habit_schedules (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  habit_id       BIGINT UNSIGNED NOT NULL,
  effective_from DATE NOT NULL,
  period         ENUM('daily','weekly') NOT NULL DEFAULT 'daily',
  target         DECIMAL(10,2) NOT NULL DEFAULT 1,
  days_mask      TINYINT UNSIGNED NOT NULL DEFAULT 127, -- bit 0 = Monday ... bit 6 = Sunday
  UNIQUE (habit_id, effective_from),
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);

CREATE TABLE challenges (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id   BIGINT UNSIGNED NOT NULL,
  title      VARCHAR(80) NOT NULL,
  status     ENUM('draft','active','completed','cancelled') NOT NULL DEFAULT 'draft',
  start_date DATE NULL,
  end_date   DATE NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (owner_id, status),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE challenge_members (
  challenge_id BIGINT UNSIGNED NOT NULL,
  user_id      BIGINT UNSIGNED NOT NULL,
  role         ENUM('owner','member') NOT NULL DEFAULT 'member',
  joined_on    DATE NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (challenge_id, user_id),
  INDEX (user_id),
  FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE challenge_habits (
  challenge_id BIGINT UNSIGNED NOT NULL,
  habit_id     BIGINT UNSIGNED NOT NULL,
  visibility   ENUM('private','shared') NOT NULL DEFAULT 'private',
  PRIMARY KEY (challenge_id, habit_id),
  FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);

CREATE TABLE habit_entries (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  habit_id          BIGINT UNSIGNED NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  entry_date        DATE NOT NULL,
  value             DECIMAL(10,2) NOT NULL DEFAULT 0,
  outcome           ENUM('none','done','setback') NOT NULL DEFAULT 'none',
  note              VARCHAR(500) NOT NULL DEFAULT '',
  source            ENUM('manual','health') NOT NULL DEFAULT 'manual',
  client_updated_at DATETIME(3) NOT NULL, -- newest edit wins when syncing offline changes
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (habit_id, entry_date),
  INDEX (user_id, entry_date),
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Raw data from HealthKit / Health Connect. The unique key prevents duplicates.
CREATE TABLE activity_records (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT UNSIGNED NOT NULL,
  metric      ENUM('steps','sleep_minutes','workout_minutes','active_minutes') NOT NULL,
  value       DECIMAL(12,2) NOT NULL,
  start_at    DATETIME NOT NULL,
  end_at      DATETIME NOT NULL,
  local_date  DATE NOT NULL,
  provider    ENUM('healthkit','health_connect') NOT NULL,
  external_id VARCHAR(128) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, provider, external_id),
  INDEX (user_id, metric, local_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE reminder_schedules (
  id        BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id   BIGINT UNSIGNED NOT NULL,
  habit_id  BIGINT UNSIGNED NULL,
  time_of_day TIME NOT NULL,
  days_mask TINYINT UNSIGNED NOT NULL DEFAULT 127,
  enabled   BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (habit_id, time_of_day),
  INDEX (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);

CREATE TABLE partner_invitations (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  challenge_id BIGINT UNSIGNED NOT NULL,
  inviter_id   BIGINT UNSIGNED NOT NULL,
  code_hash    CHAR(64) NOT NULL UNIQUE,
  expires_at   DATETIME NOT NULL,
  accepted_by  BIGINT UNSIGNED NULL,
  accepted_at  DATETIME NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (challenge_id),
  FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  FOREIGN KEY (inviter_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (accepted_by) REFERENCES users(id) ON DELETE SET NULL
);
