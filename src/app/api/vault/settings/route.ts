import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getMemberSession } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function PATCH(request: Request) {
  try {
    await ensureDatabaseReady();
    const session = await getMemberSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await request.json()) as {
      travel?: boolean;
      handoffCreate?: { id?: string; itemId: string; title: string; to: string; window: string };
      handoffRevokeId?: string;
    };

    if (typeof body.travel === "boolean") {
      await query(
        `INSERT INTO vault_settings (org_id, travel_enabled, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (org_id) DO UPDATE SET travel_enabled = EXCLUDED.travel_enabled, updated_at = NOW()`,
        [session.orgId, body.travel],
      );
    }

    if (body.handoffCreate) {
      const h = body.handoffCreate;
      await query(
        `INSERT INTO vault_handoffs (id, org_id, item_id, title, recipient, window_label, revoked)
         VALUES ($1, $2, $3, $4, $5, $6, FALSE)
         ON CONFLICT (id) DO NOTHING`,
        [h.id || crypto.randomUUID(), session.orgId, h.itemId, h.title, h.to, h.window],
      );
    }

    if (body.handoffRevokeId) {
      await query(
        `UPDATE vault_handoffs SET revoked = TRUE WHERE id = $1 AND org_id = $2`,
        [body.handoffRevokeId, session.orgId],
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Vault settings error:", err);
    return NextResponse.json({ error: "Could not save vault settings." }, { status: 500 });
  }
}
