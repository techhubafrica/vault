-- SecureVault PostgreSQL Schema (Compatible with PostgreSQL 13+)
-- Database: techhub_vault

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price TEXT NOT NULL,
  seat_cap INTEGER,
  summary TEXT NOT NULL,
  points JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS regions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('healthy', 'degraded', 'draining')),
  stores TEXT NOT NULL,
  latency TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  legal_name TEXT,
  detail TEXT,
  city TEXT,
  address TEXT,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  region_id TEXT NOT NULL REFERENCES regions(id),
  status TEXT NOT NULL CHECK (status IN ('active', 'trial', 'suspended')),
  seats INTEGER NOT NULL DEFAULT 1,
  vaults INTEGER NOT NULL DEFAULT 1,
  owner TEXT NOT NULL,
  created_label TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  recovery_key_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Administrator', 'Editor', 'Viewer')),
  status TEXT NOT NULL CHECK (status IN ('active', 'locked', 'invited')),
  mfa BOOLEAN NOT NULL DEFAULT FALSE,
  last_seen TEXT NOT NULL DEFAULT 'Just now',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accounts_org ON accounts(org_id);
CREATE INDEX IF NOT EXISTS idx_accounts_email ON accounts(LOWER(email));

CREATE TABLE IF NOT EXISTS operators (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Operator', 'Billing', 'Support')),
  status TEXT NOT NULL CHECK (status IN ('active', 'disabled')),
  is_self BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  place TEXT NOT NULL,
  started_label TEXT NOT NULL DEFAULT 'Just now',
  is_console BOOLEAN NOT NULL DEFAULT FALSE,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  token_hash TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_account ON user_sessions(account_id);

CREATE TABLE IF NOT EXISTS vault_items (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
  vault_type TEXT NOT NULL CHECK (vault_type IN ('personal', 'developer', 'shared')),
  kind TEXT NOT NULL CHECK (kind IN ('login', 'document', 'identity', 'card', 'note', 'wifi', 'recovery', 'secret')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  updated_label TEXT NOT NULL DEFAULT 'Just now',
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  weak BOOLEAN NOT NULL DEFAULT FALSE,
  reused BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_user BOOLEAN NOT NULL DEFAULT FALSE,
  env TEXT CHECK (env IS NULL OR env IN ('Development', 'Staging', 'Production')),
  project TEXT,
  design TEXT,
  deleted BOOLEAN NOT NULL DEFAULT FALSE,
  fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  encrypted_blob TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_items_org_deleted ON vault_items(org_id, deleted);
CREATE INDEX IF NOT EXISTS idx_vault_items_vault_kind ON vault_items(vault_type, kind);

CREATE TABLE IF NOT EXISTS vault_attachments (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES vault_items(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  encrypted_data TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_attachments_item ON vault_attachments(item_id);

CREATE TABLE IF NOT EXISTS vault_handoffs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  title TEXT NOT NULL,
  recipient TEXT NOT NULL,
  window_label TEXT NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_handoffs_org ON vault_handoffs(org_id);

CREATE TABLE IF NOT EXISTS vault_activity (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
  item_id TEXT,
  title TEXT NOT NULL,
  label TEXT NOT NULL,
  who TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('reveal', 'copy', 'share', 'revoke', 'travel', 'trash', 'restore', 'unlock', 'lock')),
  at_ms BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_activity_org_at ON vault_activity(org_id, at_ms DESC);

CREATE TABLE IF NOT EXISTS vault_settings (
  org_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  travel_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  travel_seal TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incidents (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'resolved')),
  opened TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  when_label TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_events_created ON audit_events(created_at DESC);

CREATE TABLE IF NOT EXISTS feature_flags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  detail TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenance_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  armed BOOLEAN NOT NULL DEFAULT FALSE,
  window_label TEXT NOT NULL,
  message TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  org_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  renewal TEXT NOT NULL,
  interval TEXT NOT NULL CHECK (interval IN ('Monthly', 'Yearly')),
  cancel_at_end BOOLEAN NOT NULL DEFAULT FALSE,
  brand TEXT NOT NULL,
  last4 TEXT NOT NULL,
  exp TEXT NOT NULL,
  email TEXT NOT NULL,
  storage TEXT NOT NULL,
  monthly INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL UNIQUE,
  amount TEXT NOT NULL,
  cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('paid', 'due', 'failed', 'refunded')),
  issued TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  from_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'waiting', 'resolved')),
  opened TEXT NOT NULL,
  reply TEXT
);

CREATE TABLE IF NOT EXISTS background_jobs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region_id TEXT NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('running', 'ok', 'failed')),
  detail TEXT NOT NULL,
  when_label TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS platform_notices (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_requests (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('export', 'deletion')),
  from_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'declined')),
  opened TEXT NOT NULL,
  detail TEXT NOT NULL
);
