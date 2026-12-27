-- Additive billing schema for the existing saluve-assinaturas D1 database.
-- This migration is intentionally not applied by this repository change.

CREATE TABLE IF NOT EXISTS plans (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_cents INTEGER,
  duration_months INTEGER,
  max_users INTEGER,
  max_professionals INTEGER,
  max_patients INTEGER,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS plan_prices (
  plan_id TEXT NOT NULL REFERENCES plans(code),
  duration_months INTEGER NOT NULL CHECK (duration_months IN (3, 6)),
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  currency TEXT NOT NULL DEFAULT 'BRL' CHECK (currency = 'BRL'),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  updated_at INTEGER NOT NULL,
  updated_by TEXT,
  PRIMARY KEY (plan_id, duration_months)
);

CREATE TABLE IF NOT EXISTS billing_registrations (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  tax_id TEXT,
  contract_type TEXT NOT NULL CHECK (contract_type IN ('individual', 'organization', 'municipal')),
  organization TEXT NOT NULL DEFAULT '',
  plan_id TEXT NOT NULL REFERENCES plans(code),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS municipal_proposal_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  requested_terms_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'offered', 'closed')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS municipal_proposal_requests_status
  ON municipal_proposal_requests(status, created_at DESC);

CREATE TABLE IF NOT EXISTS billing_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);

INSERT OR IGNORE INTO billing_settings (key, value, updated_at)
VALUES ('grace_period_days', '0', unixepoch() * 1000);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL REFERENCES plans(code),
  mp_preapproval_id TEXT UNIQUE,
  external_reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN (
    'pending', 'active', 'payment_pending', 'overdue', 'cancelled',
    'expired', 'refunded', 'suspended', 'trial'
  )),
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'BRL',
  duration_months INTEGER NOT NULL CHECK (duration_months IN (3, 6)),
  starts_at INTEGER,
  ends_at INTEGER,
  next_payment_at INTEGER,
  consented_at INTEGER,
  consent_text TEXT,
  checkout_url TEXT,
  cancelled_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS subscriptions_user_latest
  ON subscriptions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS subscriptions_status_ends
  ON subscriptions(status, ends_at);
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_open_per_user
  ON subscriptions(user_id)
  WHERE status IN ('pending', 'payment_pending', 'active', 'overdue');

CREATE TABLE IF NOT EXISTS subscription_changes (
  id TEXT PRIMARY KEY,
  subscription_id TEXT NOT NULL REFERENCES subscriptions(id),
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL REFERENCES plans(code),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  duration_months INTEGER NOT NULL CHECK (duration_months IN (3, 6)),
  consented_at INTEGER NOT NULL,
  consent_text TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL REFERENCES subscriptions(id),
  mp_payment_id TEXT NOT NULL UNIQUE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'approved', 'pending', 'rejected', 'refunded', 'chargeback'
  )),
  paid_at INTEGER,
  created_at INTEGER NOT NULL,
  external_reference TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS payments_user_history
  ON payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_subscription_history
  ON payments(subscription_id, created_at DESC);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  event_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  processed_at INTEGER,
  status TEXT NOT NULL CHECK (status IN ('received', 'processed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  error_code TEXT
);

CREATE TABLE IF NOT EXISTS trial_enrollments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  normalized_email TEXT NOT NULL UNIQUE,
  plan_id TEXT NOT NULL REFERENCES plans(code),
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL CHECK (ends_at > starts_at),
  status TEXT NOT NULL CHECK (status IN ('trial', 'expired', 'converted', 'cancelled')),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS municipal_proposals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  terms_json TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  currency TEXT NOT NULL DEFAULT 'BRL' CHECK (currency = 'BRL'),
  duration_months INTEGER NOT NULL CHECK (duration_months IN (3, 6, 12)),
  status TEXT NOT NULL CHECK (status IN ('draft', 'offered', 'accepted', 'expired', 'cancelled')),
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER
);

CREATE TABLE IF NOT EXISTS billing_audit (
  id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_rate_limits (
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  requested_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS billing_rate_limits_window
  ON billing_rate_limits(user_id, action, requested_at);

-- Existing rows are never overwritten; reconcile an existing catalog from a
-- verified backup before authorizing application of this seed in production.
INSERT OR IGNORE INTO plans
  (code, name, price_cents, duration_months, max_users, max_professionals, max_patients, active)
VALUES
  ('individual', 'Individual', 29700, 3, 1, 1, 50, 1),
  ('professional', 'Profissional', 59700, 3, 10, 5, 150, 1),
  ('clinic', 'Clínica', 99700, 3, 25, 15, 500, 1),
  ('municipal', 'Municipal', NULL, NULL, NULL, NULL, NULL, 1);

INSERT OR IGNORE INTO plan_prices
  (plan_id, duration_months, price_cents, currency, active, updated_at)
VALUES
  ('individual', 3, 29700, 'BRL', 1, unixepoch() * 1000),
  ('professional', 3, 59700, 'BRL', 1, unixepoch() * 1000),
  ('clinic', 3, 99700, 'BRL', 1, unixepoch() * 1000),
  ('clinic', 6, 169700, 'BRL', 1, unixepoch() * 1000);
