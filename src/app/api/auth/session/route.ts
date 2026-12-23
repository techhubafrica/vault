import { NextResponse } from "next/server";
import { clearMemberCookie, getMemberSession } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getMemberSession();
  return NextResponse.json({ session });
}

export async function DELETE() {
  await clearMemberCookie();
  return NextResponse.json({ ok: true });
}
