import fs from "node:fs";
import path from "node:path";
import { PLANS, seedAdmin } from "@/components/admin/data";
import { ORG, SAMPLE } from "@/components/vault/data";
import { TEST_LOGIN } from "@/lib/demo-session";
import { OPERATOR_LOGIN } from "@/lib/operator-session";
import { hashSecret } from "./auth";
import { withTransaction } from "./db";

let seededPromise: Promise<void> | null = null;

export async function ensureDatabaseReady(): Promise<void> {
  if (!seededPromise) {
    seededPromise = runBootstrap().catch((err) => {
      seededPromise = null;
      throw err;
    });
  }
  return seededPromise;
}

async function runBootstrap(): Promise<void> {
  await withTransaction(async (client) => {
    const schemaPath = path.join(process.cwd(), "db", "schema.sql");
    if (fs.existsSync(schemaPath)) {
      const ddl = fs.readFileSync(schemaPath, "utf8");
      await client.query(ddl);
    }

    const { rows } = await client.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM plans");
    if (Number(rows[0]?.count ?? 0) > 0) return;

    const admin = seedAdmin();

    for (const p of PLANS) {
      await client.query(
        `INSERT INTO plans (id, name, price, seat_cap, summary, points)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.name, p.price, p.seatCap, p.summary, JSON.stringify(p.points)],
      );
    }

    for (const r of admin.regions) {
      await client.query(
        `INSERT INTO regions (id, name, city, status, stores, latency)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [r.id, r.name, r.city, r.status, r.stores, r.latency],
      );
    }

    for (const o of admin.orgs) {
      const isNorthwind = o.id === "northwind";
      await client.query(
        `INSERT INTO organizations (id, name, legal_name, detail, city, address, plan_id, region_id, status, seats, vaults, owner, created_label, note)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (id) DO NOTHING`,
        [
          o.id,
          o.name,
          isNorthwind ? ORG.legal : `${o.name} Ltd`,
          isNorthwind ? ORG.detail : o.note ?? null,
          isNorthwind ? ORG.city : null,
          isNorthwind ? ORG.address : null,
          o.planId,
          o.regionId,
          o.status,
          o.seats,
          o.vaults,
          o.owner,
          o.created,
          o.note ?? null,
        ],
      );
    }

    const defaultPasswordHash = hashSecret(TEST_LOGIN.password);
    const defaultRecoveryHash = hashSecret(TEST_LOGIN.recovery.replace(/[^A-Z0-9]/gi, "").toUpperCase());

    for (const a of admin.accounts) {
      const isPrimary = a.email.toLowerCase() === TEST_LOGIN.email.toLowerCase();
      await client.query(
        `INSERT INTO accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [
          a.id,
          a.orgId,
          a.name,
          a.email,
          defaultPasswordHash,
          isPrimary ? defaultRecoveryHash : null,
          a.role,
          a.status,
          a.mfa,
          a.lastSeen,
        ],
      );
    }

    const operatorPasswordHash = hashSecret(OPERATOR_LOGIN.password);
    for (const op of admin.operators) {
      await client.query(
        `INSERT INTO operators (id, name, email, password_hash, role, status, is_self)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [op.id, op.name, op.email, operatorPasswordHash, op.role, op.status, Boolean(op.self)],
      );
    }

    for (const s of admin.sessions) {
      await client.query(
        `INSERT INTO user_sessions (id, account_id, device, place, started_label, is_console, revoked)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [s.id, s.accountId, s.device, s.place, s.started, Boolean(s.console), s.revoked],
      );
    }

    for (const item of SAMPLE) {
      await client.query(
        `INSERT INTO vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        [
          item.id,
          "northwind",
          "sam",
          item.vault,
          item.kind,
          item.title,
          item.subtitle,
          item.updated ?? "Today",
          Boolean(item.favorite),
          Boolean(item.weak),
          Boolean(item.reused),
          Boolean(item.created),
          item.env ?? null,
          item.project ?? null,
          item.design ?? null,
          Boolean(item.deleted),
          JSON.stringify(item.fields),
        ],
      );
    }

    await client.query(
      `INSERT INTO vault_settings (org_id, travel_enabled, travel_seal)
       VALUES ('northwind', FALSE, NULL)
       ON CONFLICT (org_id) DO NOTHING`,
    );

    const now = Date.now();
    const initialActivity = [
      { id: "act-1", itemId: "workspace", title: "Google Workspace", label: "Password", who: "Sam Fine", kind: "reveal", at: now - 12 * 60_000 },
      { id: "act-2", itemId: "github", title: "GitHub", label: "Password", who: "Alex Rivera", kind: "copy", at: now - 47 * 60_000 },
      { id: "act-3", itemId: null, title: "Vault unlocked", label: "Northwind Studio", who: "Sam Fine", kind: "unlock", at: now - 95 * 60_000 },
    ];
    for (const act of initialActivity) {
      await client.query(
        `INSERT INTO vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms)
         VALUES ($1, 'northwind', 'sam', $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [act.id, act.itemId, act.title, act.label, act.who, act.kind, act.at],
      );
    }

    for (const inc of admin.incidents) {
      await client.query(
        `INSERT INTO incidents (id, org_id, severity, title, status, opened, detail)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [inc.id, inc.orgId, inc.severity, inc.title, inc.status, inc.opened, inc.detail],
      );
    }

    for (const ev of admin.audit) {
      await client.query(
        `INSERT INTO audit_events (id, when_label, actor, action, target)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [ev.id, ev.when, ev.actor, ev.action, ev.target],
      );
    }

    for (const fl of admin.flags) {
      await client.query(
        `INSERT INTO feature_flags (id, name, detail, enabled)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [fl.id, fl.name, fl.detail, fl.enabled],
      );
    }

    await client.query(
      `INSERT INTO maintenance_state (id, armed, window_label, message)
       VALUES (1, $1, $2, $3)
       ON CONFLICT (id) DO NOTHING`,
      [admin.maintenance.armed, admin.maintenance.window, admin.maintenance.message],
    );

    for (const sub of admin.subscriptions) {
      await client.query(
        `INSERT INTO subscriptions (org_id, renewal, interval, cancel_at_end, brand, last4, exp, email, storage, monthly)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (org_id) DO NOTHING`,
        [sub.orgId, sub.renewal, sub.interval, sub.cancelAtEnd, sub.brand, sub.last4, sub.exp, sub.email, sub.storage, sub.monthly],
      );
    }

    for (const inv of admin.invoices) {
      await client.query(
        `INSERT INTO invoices (id, org_id, number, amount, cents, status, issued)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [inv.id, inv.orgId, inv.number, inv.amount, inv.cents, inv.status, inv.issued],
      );
    }

    for (const tk of admin.tickets) {
      await client.query(
        `INSERT INTO support_tickets (id, org_id, from_name, subject, body, status, opened, reply)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [tk.id, tk.orgId, tk.from, tk.subject, tk.body, tk.status, tk.opened, tk.reply ?? null],
      );
    }

    for (const job of admin.jobs) {
      await client.query(
        `INSERT INTO background_jobs (id, name, region_id, status, detail, when_label)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [job.id, job.name, job.regionId, job.status, job.detail, job.when],
      );
    }

    for (const n of admin.notices) {
      await client.query(
        `INSERT INTO platform_notices (id, title, body, audience, status)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [n.id, n.title, n.body, n.audience, n.status],
      );
    }

    for (const req of admin.requests) {
      await client.query(
        `INSERT INTO data_requests (id, org_id, kind, from_name, status, opened, detail)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [req.id, req.orgId, req.kind, req.from, req.status, req.opened, req.detail],
      );
    }
  });
}
