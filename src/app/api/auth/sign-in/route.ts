import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { setMemberCookie, verifySecret } from "@/lib/server/auth";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const body = (await request.json()) as { email?: string; password?: string; remember?: boolean };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const remember = Boolean(body.remember);

    if (!email || !password) {
      return NextResponse.json({ error: "Enter your email and master password." }, { status: 400 });
    }

    const { rows } = await query<{
      id: string;
      org_id: string;
      name: string;
      email: string;
      password_hash: string | null;
      status: string;
      org_status: string;
    }>(
      `SELECT a.id, a.org_id, a.name, a.email, a.password_hash, a.status, o.status AS org_status
       FROM accounts a
       JOIN organizations o ON o.id = a.org_id
       WHERE LOWER(a.email) = $1
       LIMIT 1`,
      [email],
    );

    const account = rows[0];
    if (!account || !verifySecret(password, account.password_hash)) {
      return NextResponse.json({ error: "That email and master password don't match an active vault account." }, { status: 401 });
    }
    if (account.status === "locked") {
      return NextResponse.json({ error: "This account is currently locked by an administrator." }, { status: 403 });
    }
    if (account.org_status === "suspended") {
      return NextResponse.json({ error: "This organization is currently suspended." }, { status: 403 });
    }

    const sessionId = `s-${crypto.randomUUID().slice(0, 8)}`;
    const ua = request.headers.get("user-agent") ?? "Browser";
    const device = ua.includes("Mobile") ? "Mobile · Browser" : ua.includes("Mac") ? "Mac · Browser" : ua.includes("Windows") ? "Windows · Browser" : "Linux · Browser";

    await query(
      `INSERT INTO user_sessions (id, account_id, device, place, started_label, is_console, revoked)
       VALUES ($1, $2, $3, 'Web', 'Just now', FALSE, FALSE)`,
      [sessionId, account.id, device],
    );
    await query(`UPDATE accounts SET last_seen = 'Just now' WHERE id = $1`, [account.id]);
    await query(
      `INSERT INTO vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms)
       VALUES ($1, $2, $3, NULL, 'Vault unlocked', 'Web session', $4, 'unlock', $5)`,
      [crypto.randomUUID(), account.org_id, account.id, account.name, Date.now()],
    );

    await setMemberCookie(
      { accountId: account.id, orgId: account.org_id, email: account.email, name: account.name },
      remember,
    );

    return NextResponse.json({
      session: { name: account.name, email: account.email, orgId: account.org_id, accountId: account.id },
    });
  } catch (err) {
    console.error("Sign-in error:", err);
    return NextResponse.json({ error: "Could not complete sign-in." }, { status: 500 });
  }
}
