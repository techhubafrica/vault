import { NextResponse } from "next/server";
import { getMemberSession } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await ensureDatabaseReady();
    const session = await getMemberSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const body = (await request.json()) as { favorite?: boolean; deleted?: boolean };

    if (typeof body.favorite === "boolean") {
      await query(
        `UPDATE vault_items SET favorite = $1, updated_at = NOW() WHERE id = $2 AND org_id = $3`,
        [body.favorite, id, session.orgId],
      );
    }
    if (typeof body.deleted === "boolean") {
      await query(
        `UPDATE vault_items SET deleted = $1, updated_label = 'Just now', updated_at = NOW() WHERE id = $2 AND org_id = $3`,
        [body.deleted, id, session.orgId],
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update vault item error:", err);
    return NextResponse.json({ error: "Could not update vault item." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await ensureDatabaseReady();
    const session = await getMemberSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    await query(`DELETE FROM vault_items WHERE id = $1 AND org_id = $2`, [id, session.orgId]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete vault item error:", err);
    return NextResponse.json({ error: "Could not delete vault item." }, { status: 500 });
  }
}
