import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getMemberSession } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const session = await getMemberSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await request.json()) as {
      id?: string;
      itemId?: string;
      title?: string;
      label?: string;
      who?: string;
      kind?: string;
      at?: number;
    };

    const id = body.id || crypto.randomUUID();
    const at = typeof body.at === "number" ? body.at : Date.now();
    await query(
      `INSERT INTO vault_activity (id, org_id, account_id, item_id, title, label, who, kind, at_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [
        id,
        session.orgId,
        session.accountId,
        body.itemId ?? null,
        body.title ?? "Record",
        body.label ?? "",
        body.who ?? session.name,
        body.kind ?? "reveal",
        at,
      ],
    );

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("Vault activity error:", err);
    return NextResponse.json({ error: "Could not record activity." }, { status: 500 });
  }
}
