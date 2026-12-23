import { NextResponse } from "next/server";
import type { VaultItem } from "@/components/vault/data";
import { getMemberSession } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const session = await getMemberSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const item = (await request.json()) as VaultItem;
    if (!item?.id || !item?.title || !item?.kind || !item?.vault) {
      return NextResponse.json({ error: "Invalid vault item payload." }, { status: 400 });
    }

    await query(
      `INSERT INTO vault_items (id, org_id, account_id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE, $12, $13, $14, FALSE, $15::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title,
         subtitle = EXCLUDED.subtitle,
         updated_label = EXCLUDED.updated_label,
         favorite = EXCLUDED.favorite,
         env = EXCLUDED.env,
         project = EXCLUDED.project,
         design = EXCLUDED.design,
         fields = EXCLUDED.fields,
         updated_at = NOW()`,
      [
        item.id,
        session.orgId,
        session.accountId,
        item.vault,
        item.kind,
        item.title,
        item.subtitle ?? "",
        item.updated ?? "Just now",
        Boolean(item.favorite),
        Boolean(item.weak),
        Boolean(item.reused),
        item.env ?? null,
        item.project ?? null,
        item.design ?? null,
        JSON.stringify(item.fields ?? []),
      ],
    );

    return NextResponse.json({ ok: true, id: item.id });
  } catch (err) {
    console.error("Create vault item error:", err);
    return NextResponse.json({ error: "Could not save vault item." }, { status: 500 });
  }
}
