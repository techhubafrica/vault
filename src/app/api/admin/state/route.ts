import { NextResponse } from "next/server";
import type { AdminState } from "@/components/admin/data";
import { getOperatorSession } from "@/lib/server/auth";
import { query, withTransaction } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseReady();
    const operator = await getOperatorSession();
    if (!operator) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [
      orgs,
      accounts,
      sessions,
      incidents,
      audit,
      regions,
      flags,
      maintenance,
      subscriptions,
      invoices,
      tickets,
      operators,
      jobs,
      notices,
      requests,
    ] = await Promise.all([
      query<{
        id: string;
        name: string;
        plan_id: string;
        region_id: string;
        status: AdminState["orgs"][number]["status"];
        seats: number;
        vaults: number;
        owner: string;
        created_label: string;
        note: string | null;
      }>(`SELECT id, name, plan_id, region_id, status, seats, vaults, owner, created_label, note FROM organizations ORDER BY created_at ASC, id ASC`),
      query<{
        id: string;
        name: string;
        email: string;
        org_id: string;
        role: AdminState["accounts"][number]["role"];
        status: AdminState["accounts"][number]["status"];
        mfa: boolean;
        last_seen: string;
      }>(`SELECT id, name, email, org_id, role, status, mfa, last_seen FROM accounts ORDER BY created_at ASC, id ASC`),
      query<{
        id: string;
        account_id: string;
        device: string;
        place: string;
        started_label: string;
        is_console: boolean;
        revoked: boolean;
      }>(`SELECT id, account_id, device, place, started_label, is_console, revoked FROM user_sessions ORDER BY created_at DESC, id ASC`),
      query<{
        id: string;
        severity: AdminState["incidents"][number]["severity"];
        title: string;
        org_id: string;
        status: AdminState["incidents"][number]["status"];
        opened: string;
        detail: string;
      }>(`SELECT id, severity, title, org_id, status, opened, detail FROM incidents ORDER BY created_at DESC, id ASC`),
      query<{ id: string; when_label: string; actor: string; action: string; target: string }>(
        `SELECT id, when_label, actor, action, target FROM audit_events ORDER BY created_at DESC LIMIT 40`,
      ),
      query<{
        id: string;
        name: string;
        city: string;
        status: AdminState["regions"][number]["status"];
        stores: string;
        latency: string;
      }>(`SELECT id, name, city, status, stores, latency FROM regions ORDER BY id ASC`),
      query<{ id: string; name: string; detail: string; enabled: boolean }>(
        `SELECT id, name, detail, enabled FROM feature_flags ORDER BY id ASC`,
      ),
      query<{ armed: boolean; window_label: string; message: string }>(
        `SELECT armed, window_label, message FROM maintenance_state WHERE id = 1 LIMIT 1`,
      ),
      query<{
        org_id: string;
        renewal: string;
        interval: "Monthly" | "Yearly";
        cancel_at_end: boolean;
        brand: string;
        last4: string;
        exp: string;
        email: string;
        storage: string;
        monthly: number;
      }>(`SELECT org_id, renewal, interval, cancel_at_end, brand, last4, exp, email, storage, monthly FROM subscriptions`),
      query<{
        id: string;
        org_id: string;
        number: string;
        amount: string;
        cents: number;
        status: AdminState["invoices"][number]["status"];
        issued: string;
      }>(`SELECT id, org_id, number, amount, cents, status, issued FROM invoices ORDER BY number DESC`),
      query<{
        id: string;
        org_id: string;
        from_name: string;
        subject: string;
        body: string;
        status: AdminState["tickets"][number]["status"];
        opened: string;
        reply: string | null;
      }>(`SELECT id, org_id, from_name, subject, body, status, opened, reply FROM support_tickets`),
      query<{
        id: string;
        name: string;
        email: string;
        role: AdminState["operators"][number]["role"];
        status: "active" | "disabled";
        is_self: boolean;
      }>(`SELECT id, name, email, role, status, is_self FROM operators ORDER BY created_at ASC, id ASC`),
      query<{
        id: string;
        name: string;
        region_id: string;
        status: AdminState["jobs"][number]["status"];
        detail: string;
        when_label: string;
      }>(`SELECT id, name, region_id, status, detail, when_label FROM background_jobs`),
      query<{
        id: string;
        title: string;
        body: string;
        audience: string;
        status: "draft" | "published";
      }>(`SELECT id, title, body, audience, status FROM platform_notices ORDER BY created_at DESC`),
      query<{
        id: string;
        org_id: string;
        kind: "export" | "deletion";
        from_name: string;
        status: "pending" | "approved" | "declined";
        opened: string;
        detail: string;
      }>(`SELECT id, org_id, kind, from_name, status, opened, detail FROM data_requests`),
    ]);

    const m = maintenance.rows[0];
    const state: AdminState = {
      orgs: orgs.rows.map((o) => ({
        id: o.id,
        name: o.name,
        planId: o.plan_id,
        regionId: o.region_id,
        status: o.status,
        seats: o.seats,
        vaults: o.vaults,
        owner: o.owner,
        created: o.created_label,
        ...(o.note ? { note: o.note } : {}),
      })),
      accounts: accounts.rows.map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        orgId: a.org_id,
        role: a.role,
        status: a.status,
        mfa: a.mfa,
        lastSeen: a.last_seen,
      })),
      sessions: sessions.rows.map((s) => ({
        id: s.id,
        accountId: s.account_id,
        device: s.device,
        place: s.place,
        started: s.started_label,
        ...(s.is_console ? { console: true } : {}),
        revoked: s.revoked,
      })),
      incidents: incidents.rows.map((i) => ({
        id: i.id,
        severity: i.severity,
        title: i.title,
        orgId: i.org_id,
        status: i.status,
        opened: i.opened,
        detail: i.detail,
      })),
      audit: audit.rows.map((a) => ({
        id: a.id,
        when: a.when_label,
        actor: a.actor,
        action: a.action,
        target: a.target,
      })),
      regions: regions.rows,
      flags: flags.rows,
      maintenance: m
        ? { armed: m.armed, window: m.window_label, message: m.message }
        : { armed: false, window: "Tue 02:00–02:30 UTC", message: "Sign-in stays open. Sync pauses until the window ends." },
      subscriptions: subscriptions.rows.map((s) => ({
        orgId: s.org_id,
        renewal: s.renewal,
        interval: s.interval,
        cancelAtEnd: s.cancel_at_end,
        brand: s.brand,
        last4: s.last4,
        exp: s.exp,
        email: s.email,
        storage: s.storage,
        monthly: s.monthly,
      })),
      invoices: invoices.rows.map((i) => ({
        id: i.id,
        orgId: i.org_id,
        number: i.number,
        amount: i.amount,
        cents: i.cents,
        status: i.status,
        issued: i.issued,
      })),
      tickets: tickets.rows.map((t) => ({
        id: t.id,
        orgId: t.org_id,
        from: t.from_name,
        subject: t.subject,
        body: t.body,
        status: t.status,
        opened: t.opened,
        ...(t.reply ? { reply: t.reply } : {}),
      })),
      operators: operators.rows.map((op) => ({
        id: op.id,
        name: op.name,
        email: op.email,
        role: op.role,
        status: op.status,
        ...(op.is_self ? { self: true } : {}),
      })),
      jobs: jobs.rows.map((j) => ({
        id: j.id,
        name: j.name,
        regionId: j.region_id,
        status: j.status,
        detail: j.detail,
        when: j.when_label,
      })),
      notices: notices.rows,
      requests: requests.rows.map((r) => ({
        id: r.id,
        orgId: r.org_id,
        kind: r.kind,
        from: r.from_name,
        status: r.status,
        opened: r.opened,
        detail: r.detail,
      })),
    };

    return NextResponse.json({ state });
  } catch (err) {
    console.error("Admin state load error:", err);
    return NextResponse.json({ error: "Could not load console state." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await ensureDatabaseReady();
    const operator = await getOperatorSession();
    if (!operator) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const state = (await request.json()) as AdminState;

    await withTransaction(async (client) => {
      for (const r of state.regions ?? []) {
        await client.query(`UPDATE regions SET status = $1, updated_at = NOW() WHERE id = $2`, [r.status, r.id]);
      }
      for (const o of state.orgs ?? []) {
        await client.query(
          `UPDATE organizations SET plan_id = $1, region_id = $2, status = $3, seats = $4, vaults = $5, note = $6 WHERE id = $7`,
          [o.planId, o.regionId, o.status, o.seats, o.vaults, o.note ?? null, o.id],
        );
      }
      for (const a of state.accounts ?? []) {
        await client.query(`UPDATE accounts SET status = $1, role = $2, mfa = $3 WHERE id = $4`, [a.status, a.role, a.mfa, a.id]);
      }
      for (const s of state.sessions ?? []) {
        await client.query(`UPDATE user_sessions SET revoked = $1 WHERE id = $2`, [s.revoked, s.id]);
      }
      for (const inc of state.incidents ?? []) {
        await client.query(`UPDATE incidents SET status = $1 WHERE id = $2`, [inc.status, inc.id]);
      }
      for (const fl of state.flags ?? []) {
        await client.query(`UPDATE feature_flags SET enabled = $1, updated_at = NOW() WHERE id = $2`, [fl.enabled, fl.id]);
      }
      if (state.maintenance) {
        await client.query(
          `UPDATE maintenance_state SET armed = $1, window_label = $2, message = $3, updated_at = NOW() WHERE id = 1`,
          [state.maintenance.armed, state.maintenance.window, state.maintenance.message],
        );
      }
      for (const sub of state.subscriptions ?? []) {
        await client.query(
          `UPDATE subscriptions SET renewal = $1, interval = $2, cancel_at_end = $3, monthly = $4 WHERE org_id = $5`,
          [sub.renewal, sub.interval, sub.cancelAtEnd, sub.monthly, sub.orgId],
        );
      }
      for (const inv of state.invoices ?? []) {
        await client.query(`UPDATE invoices SET status = $1 WHERE id = $2`, [inv.status, inv.id]);
      }
      for (const tk of state.tickets ?? []) {
        await client.query(`UPDATE support_tickets SET status = $1, reply = $2 WHERE id = $3`, [tk.status, tk.reply ?? null, tk.id]);
      }
      for (const op of state.operators ?? []) {
        await client.query(
          `INSERT INTO operators (id, name, email, role, status, is_self)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, status = EXCLUDED.status`,
          [op.id, op.name, op.email, op.role, op.status, Boolean(op.self)],
        );
      }
      for (const job of state.jobs ?? []) {
        await client.query(`UPDATE background_jobs SET status = $1, detail = $2, when_label = $3 WHERE id = $4`, [
          job.status,
          job.detail,
          job.when,
          job.id,
        ]);
      }
      for (const n of state.notices ?? []) {
        await client.query(
          `INSERT INTO platform_notices (id, title, body, audience, status)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, title = EXCLUDED.title, body = EXCLUDED.body`,
          [n.id, n.title, n.body, n.audience, n.status],
        );
      }
      for (const req of state.requests ?? []) {
        await client.query(`UPDATE data_requests SET status = $1 WHERE id = $2`, [req.status, req.id]);
      }
      for (const ev of (state.audit ?? []).slice(0, 15)) {
        await client.query(
          `INSERT INTO audit_events (id, when_label, actor, action, target)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING`,
          [ev.id, ev.when, ev.actor, ev.action, ev.target],
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin state save error:", err);
    return NextResponse.json({ error: "Could not save console state." }, { status: 500 });
  }
}
