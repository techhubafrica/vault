import { NextResponse } from "next/server";
import { clearOperatorCookie, getOperatorSession, setOperatorCookie, verifySecret } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureDatabaseReady } from "@/lib/server/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getOperatorSession();
  return NextResponse.json({ session });
}

export async function POST(request: Request) {
  try {
    await ensureDatabaseReady();
    const body = (await request.json()) as { email?: string; password?: string; remember?: boolean };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const remember = Boolean(body.remember);

    if (!email || !password) {
      return NextResponse.json({ error: "Enter the operator email and passphrase." }, { status: 400 });
    }

    const { rows } = await query<{
      id: string;
      name: string;
      email: string;
      password_hash: string | null;
      role: string;
      status: string;
    }>(`SELECT id, name, email, password_hash, role, status FROM operators WHERE LOWER(email) = $1 LIMIT 1`, [email]);

    const op = rows[0];
    if (!op || !verifySecret(password, op.password_hash)) {
      return NextResponse.json({ error: "That email and passphrase don't match an active operator." }, { status: 401 });
    }
    if (op.status !== "active") {
      return NextResponse.json({ error: "This operator account is disabled." }, { status: 403 });
    }

    await setOperatorCookie({ operatorId: op.id, email: op.email, name: op.name, role: op.role }, remember);
    return NextResponse.json({ session: { name: op.name, email: op.email, role: op.role } });
  } catch (err) {
    console.error("Operator sign-in error:", err);
    return NextResponse.json({ error: "Operator sign-in failed." }, { status: 500 });
  }
}

export async function DELETE() {
  await clearOperatorCookie();
  return NextResponse.json({ ok: true });
}
