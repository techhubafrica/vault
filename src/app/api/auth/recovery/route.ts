import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { setMemberCookie, verifySecret } from "@/lib/server/auth";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const body = (await request.json()) as { email?: string; recovery?: string; mode?: "drill" | "unlock" };
    const email = (body.email ?? "").trim().toLowerCase();
    const cleanKey = (body.recovery ?? "").replace(/[^A-Z0-9]/gi, "").toUpperCase();
    const mode = body.mode === "unlock" ? "unlock" : "drill";

    if (!email || !cleanKey) {
      return NextResponse.json({ error: "Enter your email and recovery key." }, { status: 400 });
    }

    const { rows } = await query<{
      id: string;
      org_id: string;
      name: string;
      email: string;
      recovery_key_hash: string | null;
      status: string;
    }>(
      `SELECT id, org_id, name, email, recovery_key_hash, status
       FROM accounts WHERE LOWER(email) = $1 LIMIT 1`,
      [email],
    );

    const account = rows[0];
    if (!account || !verifySecret(cleanKey, account.recovery_key_hash)) {
      return NextResponse.json({ error: "That recovery key could not unlock this vault." }, { status: 401 });
    }
    if (account.status === "locked") {
      return NextResponse.json({ error: "This account is locked." }, { status: 403 });
    }

    if (mode === "unlock") {
      await setMemberCookie(
        { accountId: account.id, orgId: account.org_id, email: account.email, name: account.name },
        true,
      );
      await query(
        `INSERT INTO vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms)
         VALUES ($1, $2, $3, NULL, 'Recovery unlock', 'Recovery key verified', $4, 'unlock', $5)`,
        [crypto.randomUUID(), account.org_id, account.id, account.name, Date.now()],
      );
    }

    return NextResponse.json({
      ok: true,
      mode,
      session: mode === "unlock" ? { name: account.name, email: account.email, orgId: account.org_id, accountId: account.id } : null,
    });
  } catch (err) {
    console.error("Recovery error:", err);
    return NextResponse.json({ error: "Recovery check failed." }, { status: 500 });
  }
}
