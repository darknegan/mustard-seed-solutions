-- ============================================================
-- Users table — run this in the Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,

  -- profile
  first_name    TEXT NOT NULL DEFAULT '',
  last_name     TEXT NOT NULL DEFAULT '',
  company_name  TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT NOT NULL DEFAULT '',

  -- account state
  role          TEXT NOT NULL DEFAULT 'client'
                CHECK (role IN ('client', 'admin')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  token_version INT NOT NULL DEFAULT 0,

  -- timestamps
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-update "updated_at" on every row change
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_users_updated_at'
  ) THEN
    CREATE TRIGGER trg_users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at();
  END IF;
END;
$$;

-- Row-level security (optional but recommended)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Design planning (client portal submissions)
CREATE TABLE IF NOT EXISTS mock_planning_briefs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_name     TEXT NOT NULL,
  primary_goal     TEXT NOT NULL,
  audience         TEXT NOT NULL,
  must_have_pages  TEXT NOT NULL,
  brand_notes      TEXT NOT NULL DEFAULT '',
  reference_notes  TEXT NOT NULL DEFAULT '',
  deadline         TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mock_planning_briefs_user_id ON mock_planning_briefs(user_id);
CREATE INDEX IF NOT EXISTS idx_mock_planning_briefs_created_at ON mock_planning_briefs(created_at DESC);

CREATE TABLE IF NOT EXISTS client_todos (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  category       TEXT NOT NULL DEFAULT 'general'
                 CHECK (category IN ('general', 'planning', 'content', 'access')),
  status         TEXT NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open', 'done', 'cancelled')),
  due_at         TIMESTAMPTZ NULL,
  sort_order     INT NOT NULL DEFAULT 0,
  source         TEXT NOT NULL DEFAULT 'staff'
                 CHECK (source IN ('staff', 'system')),
  source_key     TEXT NULL,
  action_route   TEXT NULL,
  completed_at   TIMESTAMPTZ NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_todos_user_status_sort
  ON client_todos (user_id, status, sort_order);

CREATE UNIQUE INDEX IF NOT EXISTS idx_client_todos_user_source_key
  ON client_todos (user_id, source_key)
  WHERE source_key IS NOT NULL;

-- Password reset (client portal custom auth; token_hash is SHA-256 hex of the 256-bit one-time secret)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash
  ON password_reset_tokens (token_hash);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id
  ON password_reset_tokens (user_id);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at
  ON password_reset_tokens (expires_at);

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PRODUCTION MIGRATION (Drake — run in Supabase SQL Editor)
-- Idempotent; safe to re-run.
-- ============================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_client_todos_updated_at'
  ) THEN
    CREATE TRIGGER trg_client_todos_updated_at
      BEFORE UPDATE ON client_todos
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at();
  END IF;
END;
$$;
