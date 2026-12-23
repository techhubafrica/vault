import { NextResponse } from "next/server";
import type { VaultField, VaultItem } from "@/components/vault/data";
import { getMemberSession } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export const dynamic = "force-dynamic";

type DbVaultItemRow = {
  id: string;
  vault_type: VaultItem["vault"];
  kind: VaultItem["kind"];
  title: string;
  subtitle: string;
  updated_label: string;
  favorite: boolean;
  weak: boolean;
  reused: boolean;
  created_by_user: boolean;
  env: VaultItem["env"] | null;
  project: string | null;
  design: string | null;
  deleted: boolean;
  fields: VaultField[];
};

function mapItem(row: DbVaultItemRow): VaultItem {
  return {
    id: row.id,
    vault: row.vault_type,
    kind: row.kind,
    title: row.title,
    subtitle: row.subtitle,
    updated: row.updated_label,
    favorite: row.favorite,
    weak: row.weak,
    reused: row.reused,
    created: row.created_by_user,
    ...(row.env ? { env: row.env } : {}),
    ...(row.project ? { project: row.project } : {}),
    ...(row.design ? { design: row.design } : {}),
    deleted: row.deleted,
    fields: Array.isArray(row.fields) ? row.fields : [],
  };
}

export async function GET() {
  try {
    await ensureDatabaseReady();
    const session = await getMemberSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [itemsRes, activityRes, settingsRes, handoffsRes] = await Promise.all([
      query<DbVaultItemRow>(
        `SELECT id, vault_type, kind, title, subtitle, updated_label, favorite, weak, reused, created_by_user, env, project, design, deleted, fields
         FROM vault_items
         WHERE org_id = $1
         ORDER BY created_at DESC, id ASC`,
        [session.orgId],
      ),
      query<{
        id: string;
        item_id: string | null;
        title: string;
        label: string;
        who: string;
        kind: string;
        at_ms: string;
      }>(
        `SELECT id, item_id, title, label, who, kind, at_ms::text
         FROM vault_activity
         WHERE org_id = $1
         ORDER BY at_ms DESC
         LIMIT 40`,
        [session.orgId],
      ),
      query<{ travel_enabled: boolean }>(
        `SELECT travel_enabled FROM vault_settings WHERE org_id = $1 LIMIT 1`,
        [session.orgId],
      ),
      query<{ id: string; item_id: string; title: string; recipient: string; window_label: string; revoked: boolean }>(
        `SELECT id, item_id, title, recipient, window_label, revoked
         FROM vault_handoffs
         WHERE org_id = $1
         ORDER BY created_at DESC
         LIMIT 30`,
        [session.orgId],
      ),
    ]);

    const mapped = itemsRes.rows.map(mapItem);
    const items = mapped.filter((i) => !i.deleted);
    const trash = mapped.filter((i) => i.deleted);
    const activity = activityRes.rows.map((r) => ({
      id: r.id,
      ...(r.item_id ? { itemId: r.item_id } : {}),
      title: r.title,
      label: r.label,
      who: r.who,
      kind: r.kind,
      at: Number(r.at_ms),
    }));
    const handoffs = handoffsRes.rows.map((h) => ({
      id: h.id,
      itemId: h.item_id,
      title: h.title,
      to: h.recipient,
      window: h.window_label,
      revoked: h.revoked,
    }));

    return NextResponse.json({
      items,
      trash,
      travel: Boolean(settingsRes.rows[0]?.travel_enabled),
      activity,
      handoffs,
    });
  } catch (err) {
    console.error("Vault state error:", err);
    return NextResponse.json({ error: "Failed to load vault state." }, { status: 500 });
  }
}
