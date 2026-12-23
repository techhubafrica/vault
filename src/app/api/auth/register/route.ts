import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/server/db";
import { hashSecret, setMemberCookie } from "@/lib/server/auth";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const body = (await request.json()) as { name?: string; email?: string; password?: string; recovery?: string };
    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const recovery = (body.recovery ?? "").replace(/[^A-Z0-9]/gi, "").toUpperCase();

    if (name.length < 2 || !email.includes("@") || password.length < 12 || recovery.length < 16) {
      return NextResponse.json({ error: "Complete all required fields." }, { status: 400 });
    }

    const result = await withTransaction(async (client) => {
      const existing = await client.query("SELECT id FROM accounts WHERE LOWER(email) = $1", [email]);
      if (existing.rows.length > 0) {
        return { conflict: true as const };
      }

      const orgId = `org-${crypto.randomUUID().slice(0, 8)}`;
      const accountId = `acc-${crypto.randomUUID().slice(0, 8)}`;
      const passwordHash = hashSecret(password);
      const recoveryHash = hashSecret(recovery);
      const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

      await client.query(
        `INSERT INTO organizations (id, name, legal_name, detail, city, plan_id, region_id, status, seats, vaults, owner, created_label, note)
         VALUES ($1, $2, $3, 'Personal encrypted vault', 'Lagos', 'personal', 'eu-central', 'active', 1, 1, $4, $5, 'Created via Get Started')`,
        [orgId, `${name}'s Vault`, `${name}'s Vault`, email, today],
      );

      await client.query(
        `INSERT INTO accounts (id, org_id, name, email, password_hash, recovery_key_hash, role, status, mfa, last_seen)
         VALUES ($1, $2, $3, $4, $5, $6, 'Owner', 'active', FALSE, 'Just now')`,
        [accountId, orgId, name, email, passwordHash, recoveryHash],
      );

      await client.query(
        `INSERT INTO subscriptions (org_id, renewal, interval, cancel_at_end, brand, last4, exp, email, storage, monthly)
         VALUES ($1, 'Personal Plan', 'Monthly', FALSE, 'None', '0000', '--/--', $2, '1 MB ciphertext', 0)`,
        [orgId, email],
      );

      await client.query(`INSERT INTO vault_settings (org_id, travel_enabled) VALUES ($1, FALSE)`, [orgId]);

      await client.query(
        `INSERT INTO vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, created_by_user, fields)
         VALUES ($1, $2, $3, 'personal', 'note', 'Welcome to SecureVault', 'Getting started note', 'Just now', TRUE, TRUE, $4::jsonb)`,
        [
          `item-${crypto.randomUUID().slice(0, 8)}`,
          orgId,
          accountId,
          JSON.stringify([
            { id: "note", label: "Note", value: "Your vault is active and backed by PostgreSQL. Keep your recovery key in a safe offline place." },
          ]),
        ],
      );

      await client.query(
        `INSERT INTO user_sessions (id, account_id, device, place, started_label, is_console, revoked)
         VALUES ($1, $2, 'Web · Browser', 'Web', 'Just now', FALSE, FALSE)`,
        [`s-${crypto.randomUUID().slice(0, 8)}`, accountId],
      );

      await client.query(
        `INSERT INTO vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms)
         VALUES ($1, $2, $3, NULL, 'Vault created', 'Recovery key sealed', $4, 'unlock', $5)`,
        [crypto.randomUUID(), orgId, accountId, name, Date.now()],
      );

      await client.query(
        `INSERT INTO audit_events (id, when_label, actor, action, target)
         VALUES ($1, 'Just now', $2, 'Created organization', $3)`,
        [`audit-${Date.now()}`, name, `${name}'s Vault`],
      );

      return { conflict: false as const, accountId, orgId };
    });

    if (result.conflict) {
      return NextResponse.json({ error: "An account with that email already exists. Try signing in instead." }, { status: 409 });
    }

    await setMemberCookie({ accountId: result.accountId, orgId: result.orgId, email, name }, true);

    return NextResponse.json({
      session: { name, email, orgId: result.orgId, accountId: result.accountId },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Could not create your vault account." }, { status: 500 });
  }
}
