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

--
-- PostgreSQL database dump
--


-- Dumped from database version 16.14
-- Dumped by pg_dump version 16.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: plans; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.plans (id, name, price, seat_cap, summary, points) VALUES ('personal', 'Personal', '$0', 1, 'One person, one vault.', '["Personal vault", "Recovery kit", "Device list"]');
INSERT INTO public.plans (id, name, price, seat_cap, summary, points) VALUES ('team', 'Team', '$8 / seat', 10, 'A shared vault for a small group.', '["Shared vault", "Roles through Viewer", "Expiring shares"]');
INSERT INTO public.plans (id, name, price, seat_cap, summary, points) VALUES ('business', 'Business', '$14 / seat', 50, 'Organization vaults with an administrator.', '["Multiple vaults", "Administrator role", "Session controls"]');
INSERT INTO public.plans (id, name, price, seat_cap, summary, points) VALUES ('enterprise', 'Enterprise', 'Custom', NULL, 'A regional deployment with a seat agreement.', '["Region pin", "Named support"]');


--
-- Data for Name: regions; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.regions (id, name, city, status, stores, latency, updated_at) VALUES ('eu-central', 'EU Central', 'Frankfurt', 'healthy', '1,104 ciphertext stores', '18 ms', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.regions (id, name, city, status, stores, latency, updated_at) VALUES ('eu-west', 'EU West', 'Dublin', 'healthy', '640 ciphertext stores', '22 ms', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.regions (id, name, city, status, stores, latency, updated_at) VALUES ('us-east', 'US East', 'Virginia', 'healthy', '880 ciphertext stores', '31 ms', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.regions (id, name, city, status, stores, latency, updated_at) VALUES ('us-west', 'US West', 'Oregon', 'healthy', '410 ciphertext stores', '44 ms', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.regions (id, name, city, status, stores, latency, updated_at) VALUES ('ap-southeast', 'Asia Pacific', 'Singapore', 'degraded', '190 ciphertext stores', '240 ms', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note, created_at) VALUES ('northwind', 'Northwind Studio', 'Northwind Studio Ltd', 'Design and engineering studio', 'Lagos', '14B Admiralty Way, Lekki', 'business', 'eu-central', 'active', 4, 3, 'sam@northwind.example', '4 Mar 2024', 'Design and engineering studio in Lagos.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note, created_at) VALUES ('harbor', 'Harbor & Co', 'Harbor & Co Ltd', NULL, NULL, NULL, 'team', 'us-east', 'active', 6, 1, 'maya@harbor.example', '18 Nov 2025', NULL, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note, created_at) VALUES ('lumen', 'Lumen Clinic', 'Lumen Clinic Ltd', 'Pinned to Dublin. Seat agreement is open.', NULL, NULL, 'enterprise', 'eu-west', 'active', 18, 4, 'a.osei@lumen.example', '2 Jun 2025', 'Pinned to Dublin. Seat agreement is open.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note, created_at) VALUES ('fieldnote', 'Fieldnote Studio', 'Fieldnote Studio Ltd', 'Trial ends in 9 days.', NULL, NULL, 'personal', 'us-west', 'trial', 1, 1, 'ines@fieldnote.example', '15 Nov 2026', 'Trial ends in 9 days.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note, created_at) VALUES ('kepler', 'Kepler Labs', 'Kepler Labs Ltd', 'Suspended after the billing grace window.', NULL, NULL, 'team', 'ap-southeast', 'suspended', 5, 2, 'r.okada@kepler.example', '9 Jan 2026', 'Suspended after the billing grace window.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note, created_at) VALUES ('aster', 'Aster Postal', 'Aster Postal Ltd', NULL, NULL, NULL, 'business', 'eu-central', 'active', 11, 2, 'lars@aster.example', '27 Aug 2025', NULL, '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: accounts; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('alex', 'northwind', 'Alex Rivera', 'alex@northwind.studio', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Administrator', 'active', true, 'Today · 09:14', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('jordan', 'northwind', 'Jordan Lee', 'jordan@northwind.studio', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Editor', 'active', true, 'Yesterday', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('sam-o', 'northwind', 'Sam Okonkwo', 'sam.okonkwo@northwind.studio', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Viewer', 'active', false, '3 days ago', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('maya', 'harbor', 'Maya Chen', 'maya@harbor.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Owner', 'active', true, '12 min ago', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('chris', 'harbor', 'Chris Adeyemi', 'chris@harbor.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Administrator', 'active', true, 'Today · 08:02', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('priya', 'harbor', 'Priya Shah', 'priya@harbor.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Editor', 'active', false, 'Today · 07:41', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('noah', 'harbor', 'Noah Berg', 'noah@harbor.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Editor', 'locked', true, 'Today · 07:11', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('rita', 'harbor', 'Rita Nkosi', 'rita@harbor.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Viewer', 'invited', false, 'Invite sent', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('ama', 'lumen', 'Ama Osei', 'a.osei@lumen.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Owner', 'active', true, '34 min ago', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('helen', 'lumen', 'Helen Ward', 'h.ward@lumen.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Administrator', 'active', true, '1 hour ago', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('ines', 'fieldnote', 'Ines Navarro', 'ines@fieldnote.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Owner', 'active', true, 'Yesterday', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('ren', 'kepler', 'Ren Okada', 'r.okada@kepler.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Owner', 'active', true, '6 days ago', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('lars', 'aster', 'Lars Meier', 'lars@aster.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Owner', 'active', true, 'Today · 11:20', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('sofie', 'aster', 'Sofie Berg', 'sofie@aster.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', NULL, 'Administrator', 'active', true, 'Today · 10:02', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen, created_at) VALUES ('sam', 'northwind', 'Sam Fine', 'sam@northwind.example', 'scrypt:c08beb6c07e0264b8e88bfec3e9f1083:09d18c54f8f50848436a279c33d22071d9cb6466422bfef7fd656893c99ea0999b29b2f1b6459003d3f587097666333e6387b8b4650cbe1ad731d3613e95bec6', 'scrypt:50ac39ba33545ab8ad86cb1d5c0722a4:066387dfc00c6557ec8d582c8a87135d0da63006273115ff9cfec854966ebf2058f2284227b5330ef3b98f2baa5e4be53dbcfa111c26a51ae8193e3c41316063', 'Owner', 'active', true, 'Just now', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: audit_events; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.audit_events (id, when_label, actor, action, target, created_at) VALUES ('a1', '38 min ago', 'Service', 'Opened incident', 'Harbor & Co · unlock failures', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.audit_events (id, when_label, actor, action, target, created_at) VALUES ('a2', '2 hours ago', 'Service', 'Opened incident', 'Lumen Clinic · new devices', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.audit_events (id, when_label, actor, action, target, created_at) VALUES ('a3', 'Yesterday', 'Ines Navarro', 'Downloaded recovery kit', 'Fieldnote Studio', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.audit_events (id, when_label, actor, action, target, created_at) VALUES ('a4', '3 days ago', 'Platform', 'Changed plan', 'Aster Postal → Business', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.audit_events (id, when_label, actor, action, target, created_at) VALUES ('a5', '6 days ago', 'Platform', 'Suspended organization', 'Kepler Labs', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.audit_events (id, when_label, actor, action, target, created_at) VALUES ('a6', '6 days ago', 'Chris Adeyemi', 'Locked account', 'Noah Berg', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: background_jobs; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.background_jobs (id, name, region_id, status, detail, when_label) VALUES ('j-fra', 'Sync', 'eu-central', 'ok', 'Last pass wrote 1,104 ciphertext stores.', '4 min ago');
INSERT INTO public.background_jobs (id, name, region_id, status, detail, when_label) VALUES ('j-dub', 'Key wrap', 'eu-west', 'running', 'Wrapping new device keys. Values stay on the device.', 'Just now');
INSERT INTO public.background_jobs (id, name, region_id, status, detail, when_label) VALUES ('j-va', 'Index', 'us-east', 'ok', 'Search metadata refreshed. No secret fields.', '18 min ago');
INSERT INTO public.background_jobs (id, name, region_id, status, detail, when_label) VALUES ('j-sg', 'Backup', 'ap-southeast', 'failed', 'The Singapore pass timed out. Ciphertext already stored was not changed.', '1 hour ago');


--
-- Data for Name: data_requests; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.data_requests (id, org_id, kind, from_name, status, opened, detail) VALUES ('r-field', 'fieldnote', 'export', 'Ines Navarro', 'pending', 'Today · 11:05', 'A ciphertext export of the personal vault. The service cannot read it.');
INSERT INTO public.data_requests (id, org_id, kind, from_name, status, opened, detail) VALUES ('r-kepler', 'kepler', 'deletion', 'Ren Okada', 'pending', 'Yesterday', 'Delete the organization record after the ciphertext export window. Contents are not shown here.');
INSERT INTO public.data_requests (id, org_id, kind, from_name, status, opened, detail) VALUES ('r-aster', 'aster', 'export', 'Lars Meier', 'approved', '12 Nov 2026', 'Approved. The bundle is sealed for the owner.');


--
-- Data for Name: feature_flags; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.feature_flags (id, name, detail, enabled, updated_at) VALUES ('signups', 'New organizations', 'Allow a new organization to be created from Get started.', true, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.feature_flags (id, name, detail, enabled, updated_at) VALUES ('invites', 'Shared-vault invites', 'Allow owners to invite people into a shared vault.', true, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.feature_flags (id, name, detail, enabled, updated_at) VALUES ('recovery', 'Recovery kit download', 'Allow an owner to download a recovery kit on a new device.', true, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.feature_flags (id, name, detail, enabled, updated_at) VALUES ('stepup', 'Step-up on a new device', 'Require a second check before a vault unlocks on a device the account has not used.', true, '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: incidents; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.incidents (id, org_id, severity, title, status, opened, detail, created_at) VALUES ('i-harbor', 'harbor', 'critical', 'Unlock failures above the baseline', 'open', '38 min ago', '48 failed unlocks in an hour from one network. The log stores the count and the network, not the password.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.incidents (id, org_id, severity, title, status, opened, detail, created_at) VALUES ('i-lumen', 'lumen', 'high', 'Unfamiliar device cluster', 'open', '2 hours ago', 'Six new devices enrolled in twenty minutes. Owners were notified. No vault record was opened by the service.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.incidents (id, org_id, severity, title, status, opened, detail, created_at) VALUES ('i-field', 'fieldnote', 'medium', 'Recovery kit downloaded', 'acknowledged', 'Yesterday', 'The owner downloaded a recovery kit from a browser they had not used before.', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.incidents (id, org_id, severity, title, status, opened, detail, created_at) VALUES ('i-kepler', 'kepler', 'low', 'Billing past due', 'resolved', '6 days ago', 'The grace window closed. The organization was suspended. Ciphertext remains in Singapore.', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: invoices; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.invoices (id, org_id, number, amount, cents, status, issued) VALUES ('inv-nw', 'northwind', 'INV-1042', '$56.00', 5600, 'paid', '4 Nov 2026');
INSERT INTO public.invoices (id, org_id, number, amount, cents, status, issued) VALUES ('inv-harbor', 'harbor', 'INV-1048', '$48.00', 4800, 'failed', '18 Nov 2026');
INSERT INTO public.invoices (id, org_id, number, amount, cents, status, issued) VALUES ('inv-aster', 'aster', 'INV-1051', '$154.00', 15400, 'due', '20 Nov 2026');
INSERT INTO public.invoices (id, org_id, number, amount, cents, status, issued) VALUES ('inv-lumen', 'lumen', 'INV-0990', '$28,800.00', 2880000, 'paid', '2 Jun 2026');
INSERT INTO public.invoices (id, org_id, number, amount, cents, status, issued) VALUES ('inv-kepler', 'kepler', 'INV-0988', '$40.00', 4000, 'failed', '9 Nov 2026');


--
-- Data for Name: maintenance_state; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.maintenance_state (id, armed, window_label, message, updated_at) VALUES (1, false, 'Tue 02:00–02:30 UTC', 'Sign-in stays open. Sync pauses until the window ends.', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: operators; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.operators (id, name, email, password_hash, role, status, is_self, created_at) VALUES ('op-nia', 'Nia Cole', 'console@securevault.example', 'scrypt:be2cfc8e06b21f6b76256bf0adc772ed:a798b0ac01422efd53760f341a8a5b0c9ddd21f1480e4d13ffd96932793f317dd2f12424c4d1a39cb8ce2b2601a8d87f27657e7abfcceb63fcc892c765c1481b', 'Owner', 'active', true, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.operators (id, name, email, password_hash, role, status, is_self, created_at) VALUES ('op-evan', 'Evan Brooks', 'evan@securevault.example', 'scrypt:be2cfc8e06b21f6b76256bf0adc772ed:a798b0ac01422efd53760f341a8a5b0c9ddd21f1480e4d13ffd96932793f317dd2f12424c4d1a39cb8ce2b2601a8d87f27657e7abfcceb63fcc892c765c1481b', 'Billing', 'active', false, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.operators (id, name, email, password_hash, role, status, is_self, created_at) VALUES ('op-lina', 'Lina Costa', 'lina@securevault.example', 'scrypt:be2cfc8e06b21f6b76256bf0adc772ed:a798b0ac01422efd53760f341a8a5b0c9ddd21f1480e4d13ffd96932793f317dd2f12424c4d1a39cb8ce2b2601a8d87f27657e7abfcceb63fcc892c765c1481b', 'Support', 'disabled', false, '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: platform_notices; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.platform_notices (id, title, body, audience, status, created_at) VALUES ('n-maint', 'Sync pause on Tuesday', 'Sign-in stays open. Sync pauses 02:00–02:30 UTC.', 'Every organization', 'published', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.platform_notices (id, title, body, audience, status, created_at) VALUES ('n-step', 'Step-up on a new device', 'A vault on a new device will ask for a second check.', 'Business and Enterprise', 'draft', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: subscriptions; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.subscriptions (org_id, renewal, "interval", cancel_at_end, brand, last4, exp, email, storage, monthly) VALUES ('northwind', '4 Dec 2026', 'Monthly', false, 'Visa', '6467', '08/28', 'billing@northwind.studio', '840 MB ciphertext', 56);
INSERT INTO public.subscriptions (org_id, renewal, "interval", cancel_at_end, brand, last4, exp, email, storage, monthly) VALUES ('harbor', '18 Dec 2026', 'Monthly', false, 'Mastercard', '4444', '11/27', 'maya@harbor.example', '210 MB ciphertext', 48);
INSERT INTO public.subscriptions (org_id, renewal, "interval", cancel_at_end, brand, last4, exp, email, storage, monthly) VALUES ('lumen', '2 Dec 2026', 'Yearly', false, 'Visa', '1881', '04/29', 'finance@lumen.example', '6.4 GB ciphertext', 2400);
INSERT INTO public.subscriptions (org_id, renewal, "interval", cancel_at_end, brand, last4, exp, email, storage, monthly) VALUES ('fieldnote', '24 Nov 2026', 'Monthly', false, 'Visa', '0005', '01/28', 'ines@fieldnote.example', '40 MB ciphertext', 0);
INSERT INTO public.subscriptions (org_id, renewal, "interval", cancel_at_end, brand, last4, exp, email, storage, monthly) VALUES ('kepler', 'Paused', 'Monthly', true, 'Mastercard', '5100', '09/26', 'r.okada@kepler.example', '1.1 GB ciphertext', 0);
INSERT INTO public.subscriptions (org_id, renewal, "interval", cancel_at_end, brand, last4, exp, email, storage, monthly) VALUES ('aster', '27 Nov 2026', 'Monthly', false, 'Visa', '7373', '06/29', 'billing@aster.example', '2.2 GB ciphertext', 154);


--
-- Data for Name: support_tickets; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.support_tickets (id, org_id, from_name, subject, body, status, opened, reply) VALUES ('t-harbor', 'harbor', 'Maya Chen', 'Card was declined', 'The November invoice failed. The card on file should still be good.', 'open', 'Today · 08:40', NULL);
INSERT INTO public.support_tickets (id, org_id, from_name, subject, body, status, opened, reply) VALUES ('t-lumen', 'lumen', 'Ama Osei', 'New devices this morning', 'Six phones enrolled at once. We want to know if the service saw anything else.', 'waiting', '2 hours ago', 'Asked the owner to confirm the devices. No vault record was opened.');
INSERT INTO public.support_tickets (id, org_id, from_name, subject, body, status, opened, reply) VALUES ('t-field', 'fieldnote', 'Ines Navarro', 'What the trial keeps', 'If I stay on Personal, do the notes I already saved remain?', 'resolved', 'Yesterday', 'Yes. Personal keeps the vault. Shared invites close.');


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-console', 'sam', 'This browser · console', 'Lagos', 'Just now', true, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-alex', 'alex', 'Mac · Safari', 'Berlin', 'Today · 09:14', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-jordan', 'jordan', 'iPhone · SecureVault', 'Berlin', 'Yesterday', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-maya', 'maya', 'Windows · Chrome', 'Boston', '12 min ago', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-priya', 'priya', 'Pixel · Chrome', 'Boston', 'Today · 07:40', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-noah', 'noah', 'Linux · Firefox', 'Unknown network', 'Today · 07:11', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-ama', 'ama', 'Mac · SecureVault', 'Dublin', '34 min ago', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-helen', 'helen', 'iPad · Safari', 'Dublin', '1 hour ago', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-lars', 'lars', 'Mac · Chrome', 'Munich', 'Today · 11:20', false, false, NULL, '2026-12-23 12:57:16.243711+00', NULL);
INSERT INTO public.user_sessions (id, account_id, device, place, started_label, is_console, revoked, token_hash, created_at, expires_at) VALUES ('s-c8b8b209', 'sam', 'Linux · Browser', 'Web', 'Just now', false, false, NULL, '2026-12-23 12:57:16.5917+00', NULL);


--
-- Data for Name: vault_activity; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms, created_at) VALUES ('act-1', 'northwind', 'sam', 'workspace', 'Google Workspace', 'Password', 'Sam Fine', 'reveal', 1798029916457, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms, created_at) VALUES ('act-2', 'northwind', 'sam', 'github', 'GitHub', 'Password', 'Alex Rivera', 'copy', 1798027816457, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms, created_at) VALUES ('act-3', 'northwind', 'sam', NULL, 'Vault unlocked', 'Northwind Studio', 'Sam Fine', 'unlock', 1798024936457, '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms, created_at) VALUES ('c089918b-4a94-4074-b49f-cb8d8cd4ceb1', 'northwind', 'sam', NULL, 'Vault unlocked', 'Web session', 'Sam Fine', 'unlock', 1798030636600, '2026-12-23 12:57:16.600649+00');


--
-- Data for Name: vault_items; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('workspace', 'northwind', 'sam', 'personal', 'login', 'Google Workspace', 'sam@northwind.example', 'Today · 09:14', true, false, false, false, NULL, NULL, NULL, false, '[{"id": "user", "label": "Email", "value": "sam@northwind.example"}, {"id": "password", "label": "Password", "value": "Nw!Studio-Mail-19x", "secret": true}, {"id": "site", "label": "Website", "value": "workspace.google.com"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('github', 'northwind', 'sam', 'personal', 'login', 'GitHub', 'northwind-org', 'Yesterday', false, false, true, false, NULL, NULL, NULL, false, '[{"id": "user", "label": "Username", "value": "northwind-org"}, {"id": "password", "label": "Password", "value": "river-maple-harbor-42", "secret": true}, {"id": "site", "label": "Website", "value": "github.com"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('gitlab', 'northwind', 'sam', 'personal', 'login', 'GitLab', 'northwind-org', '3 days ago', false, false, true, false, NULL, NULL, NULL, false, '[{"id": "user", "label": "Username", "value": "northwind-org"}, {"id": "password", "label": "Password", "value": "river-maple-harbor-42", "secret": true}, {"id": "site", "label": "Website", "value": "gitlab.com"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('bank-portal', 'northwind', 'sam', 'personal', 'login', 'Company bank portal', 'finance@northwind.studio', 'Last week', false, true, false, false, NULL, NULL, NULL, false, '[{"id": "user", "label": "Username", "value": "finance@northwind.studio"}, {"id": "password", "label": "Password", "value": "summer2020", "secret": true}, {"id": "site", "label": "Website", "value": "online.harbortrust.example"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('office-wifi', 'northwind', 'sam', 'personal', 'wifi', 'Office Wi-Fi', 'Northwind-Studio', '12 Jan 2026', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "network", "label": "Network", "value": "Northwind-Studio"}, {"id": "password", "label": "Password", "value": "LekkiOffice-5G-26", "secret": true}, {"id": "security", "label": "Security", "value": "WPA3"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('incorporation', 'northwind', 'sam', 'personal', 'document', 'Certificate of incorporation', 'PDF · Company filings', 'Filed 4 Mar 2024', true, false, false, false, NULL, NULL, NULL, false, '[{"id": "file", "label": "File", "value": "certificate-of-incorporation.pdf"}, {"id": "ref", "mono": true, "label": "Registration reference", "value": "RC-1048291", "secret": true}, {"id": "where", "label": "Kept", "value": "Company filings"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('msa', 'northwind', 'sam', 'personal', 'document', 'Master service agreement', 'PDF · Client contracts', 'Signed 2 Nov 2026', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "file", "label": "File", "value": "msa-harbor-co.pdf"}, {"id": "party", "label": "Counterparty", "value": "Harbor & Co."}, {"id": "status", "label": "Status", "value": "Fully signed"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('insurance', 'northwind', 'sam', 'personal', 'document', 'Insurance certificate', 'PDF · Cover', 'Renews 1 Apr 2027', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "file", "label": "File", "value": "liability-certificate.pdf"}, {"id": "policy", "mono": true, "label": "Policy number", "value": "NW-PL-22910", "secret": true}, {"id": "cover", "label": "Cover", "value": "Professional liability"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('resolution', 'northwind', 'sam', 'personal', 'document', 'Board resolution', 'PDF · Governance', '18 Oct 2026', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "file", "label": "File", "value": "board-resolution-2026-10.pdf"}, {"id": "matter", "label": "Matter", "value": "Appointment of a bank signatory"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('registration', 'northwind', 'sam', 'personal', 'identity', 'Company registration', 'Corporate Affairs', 'Verified this year', true, false, false, false, NULL, NULL, 'company', false, '[{"id": "number", "mono": true, "label": "Registration number", "value": "RC-1048291", "secret": true}, {"id": "authority", "label": "Authority", "value": "Corporate Affairs Commission"}, {"id": "name", "label": "Registered name", "value": "Northwind Studio Ltd"}, {"id": "address", "label": "Registered office", "value": "14B Admiralty Way, Lekki, Lagos"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('tin', 'northwind', 'sam', 'personal', 'identity', 'Tax identification', 'Finance', 'Checked Jan 2026', false, false, false, false, NULL, NULL, 'tax', false, '[{"id": "number", "mono": true, "label": "Tax number", "value": "TIN-88392014", "secret": true}, {"id": "office", "label": "Office", "value": "Lagos Inland Revenue"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('director-id', 'northwind', 'sam', 'personal', 'identity', 'Director identity record', 'National ID', 'Expires 2031', false, false, false, false, NULL, NULL, 'national', false, '[{"id": "name", "label": "Name", "value": "Sam Fine"}, {"id": "number", "mono": true, "label": "Document number", "value": "28471930561", "secret": true}, {"id": "authority", "label": "Authority", "value": "National Identity Management"}, {"id": "kind", "label": "Document", "value": "National identity card"}, {"id": "expires", "label": "Expires", "value": "14 Aug 2031"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('passport', 'northwind', 'sam', 'personal', 'identity', 'Director passport', 'Travel document', 'Expires 02 Jun 2032', false, false, false, false, NULL, NULL, 'passport', false, '[{"id": "name", "label": "Name", "value": "Sam Fine"}, {"id": "number", "mono": true, "label": "Passport number", "value": "A18472931", "secret": true}, {"id": "authority", "label": "Authority", "value": "Nigeria Immigration Service"}, {"id": "expires", "label": "Expires", "value": "02 Jun 2032"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('operating', 'northwind', 'sam', 'personal', 'card', 'Operating account', 'Harbor Trust · 4418', 'Balance hidden', true, false, false, false, NULL, NULL, NULL, false, '[{"id": "bank", "label": "Bank", "value": "Harbor Trust"}, {"id": "number", "mono": true, "label": "Account number", "value": "2084418673", "secret": true}, {"id": "name", "label": "Account name", "value": "Northwind Studio Ltd"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('company-card', 'northwind', 'sam', 'personal', 'card', 'Company card', 'Visa Infinite · 6467', 'Expires 08/28', true, false, false, false, NULL, NULL, 'visa-infinite', false, '[{"id": "network", "label": "Network", "value": "Visa"}, {"id": "design", "label": "Design", "value": "Visa Infinite"}, {"id": "holder", "label": "Holder", "value": "Sam Fine"}, {"id": "expiry", "label": "Expires", "value": "08 / 28"}, {"id": "number", "mono": true, "label": "Card number", "value": "4532 1488 3434 6467", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('travel-card', 'northwind', 'sam', 'personal', 'card', 'Travel card', 'Mastercard World Elite · 9903', 'Expires 11/29', false, false, false, false, NULL, NULL, 'mc-world-elite', false, '[{"id": "network", "label": "Network", "value": "Mastercard"}, {"id": "design", "label": "Design", "value": "Mastercard World Elite"}, {"id": "holder", "label": "Holder", "value": "Sam Fine"}, {"id": "expiry", "label": "Expires", "value": "11 / 29"}, {"id": "number", "mono": true, "label": "Card number", "value": "5425 2334 3010 9903", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('supplier-card', 'northwind', 'sam', 'personal', 'card', 'Supplier card', 'American Express Platinum · 0126', 'Expires 04/30', false, false, false, false, NULL, NULL, 'amex-platinum', false, '[{"id": "network", "label": "Network", "value": "American Express"}, {"id": "design", "label": "Design", "value": "American Express Platinum"}, {"id": "holder", "label": "Holder", "value": "Sam Fine"}, {"id": "expiry", "label": "Expires", "value": "04 / 30"}, {"id": "number", "mono": true, "label": "Card number", "value": "3742 455554 00126", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('ops-debit', 'northwind', 'sam', 'personal', 'card', 'Operations debit', 'Verve · 4418', 'Expires 09/27', false, false, false, false, NULL, NULL, 'verve-classic', false, '[{"id": "network", "label": "Network", "value": "Verve"}, {"id": "design", "label": "Design", "value": "Verve Classic"}, {"id": "holder", "label": "Holder", "value": "Sam Fine"}, {"id": "expiry", "label": "Expires", "value": "09 / 27"}, {"id": "number", "mono": true, "label": "Card number", "value": "5061 1200 3344 4418", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('runbook', 'northwind', 'sam', 'personal', 'note', 'Vendor onboarding', 'Secure note', 'Edited Monday', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "body", "label": "Note", "value": "New vendors need a signed MSA, a tax form, and a bank letter before the first payment. Finance reviews the pack on Thursdays.", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('admin-codes', 'northwind', 'sam', 'personal', 'recovery', 'Workspace recovery codes', 'Backup codes', 'Generated at setup', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "codes", "mono": true, "label": "Codes", "value": "a1b2-c3d4\ne5f6-a7b8\n9c0d-e1f2\n3456-789a", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('alarm-note', 'northwind', 'sam', 'personal', 'note', 'After-hours alarm', 'Secure note', 'Edited last week', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "body", "label": "Note", "value": "The side door code changes on the first Monday. Tell facilities before a late client visit, and leave the spare with reception.", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('github-codes', 'northwind', 'sam', 'personal', 'recovery', 'GitHub recovery codes', 'Backup codes', 'Saved at setup', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "codes", "mono": true, "label": "Codes", "value": "k3m9-2pqa\nr8vd-11wx\n0h4c-zz7e\nb6n2-88ty\nq1we-44ui", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('db-dev', 'northwind', 'sam', 'developer', 'secret', 'DATABASE_URL', 'northwind · Development', 'Today · 11:02', false, false, false, false, 'Development', 'northwind', NULL, false, '[{"id": "value", "mono": true, "label": "Value", "value": "postgres://northwind:7kQ2mP9v@localhost:5432/northwind", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('db-prod', 'northwind', 'sam', 'developer', 'secret', 'DATABASE_URL', 'northwind · Production', '6 days ago', true, false, false, false, 'Production', 'northwind', NULL, false, '[{"id": "value", "mono": true, "label": "Value", "value": "postgres://northwind:pR8wL3nQ@db.northwind.internal:5432/northwind", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('stripe', 'northwind', 'sam', 'developer', 'secret', 'STRIPE_SECRET', 'northwind · Staging', '2 days ago', false, false, false, false, 'Staging', 'northwind', NULL, false, '[{"id": "value", "mono": true, "label": "Value", "value": "sk_live_nw_studio_7f3a9c2e", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('harbor-key', 'northwind', 'sam', 'developer', 'secret', 'SIGNING_KEY', 'harbor · Production', 'Yesterday', false, false, false, false, 'Production', 'harbor', NULL, false, '[{"id": "value", "mono": true, "label": "Value", "value": "harbor_sign_9c2e41b7d0aa", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('shared-portal', 'northwind', 'sam', 'shared', 'login', 'Client portal', 'clients@northwind.studio', 'Shared with the team', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "user", "label": "Username", "value": "clients@northwind.studio"}, {"id": "password", "label": "Password", "value": "Harbor-Client-Portal-26", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('shared-router', 'northwind', 'sam', 'shared', 'wifi', 'Office router', 'northwind-router', 'Shared with administrators', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "network", "label": "Host", "value": "192.0.2.1"}, {"id": "password", "label": "Password", "value": "Lekki-Router-Admin-26", "secret": true}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');
INSERT INTO public.vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields, encrypted_blob, created_at, updated_at) VALUES ('shared-msa', 'northwind', 'sam', 'shared', 'document', 'Standard contract template', 'PDF · Shared', 'Visible to editors', false, false, false, false, NULL, NULL, NULL, false, '[{"id": "file", "label": "File", "value": "northwind-msa-template.pdf"}, {"id": "use", "label": "Use", "value": "Starting point for new client agreements"}]', NULL, '2026-12-23 12:57:16.243711+00', '2026-12-23 12:57:16.243711+00');


--
-- Data for Name: vault_attachments; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: vault_handoffs; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: vault_settings; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.vault_settings (org_id, travel_enabled, travel_seal, updated_at) VALUES ('northwind', false, NULL, '2026-12-23 12:57:16.243711+00');


--
-- PostgreSQL database dump complete
--


