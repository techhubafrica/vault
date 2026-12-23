import { NextResponse } from "next/server";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseReady();
    const { rows } = await query<{ now: string; tables: string; items: string; accounts: string }>(
      `SELECT
        NOW()::text AS now,
        (SELECT COUNT(*)::text FROM information_schema.tables WHERE table_schema = 'public') AS tables,
        (SELECT COUNT(*)::text FROM vault_items) AS items,
        (SELECT COUNT(*)::text FROM accounts) AS accounts`,
    );
    return NextResponse.json({
      ok: true,
      database: "postgresql",
      time: rows[0]?.now,
      tables: Number(rows[0]?.tables ?? 0),
      items: Number(rows[0]?.items ?? 0),
      accounts: Number(rows[0]?.accounts ?? 0),
    });
  } catch (err) {
    console.error("Health check failed:", err);
    return NextResponse.json({ ok: false, error: "Database unavailable" }, { status: 500 });
  }
}
