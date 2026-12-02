import { NextResponse } from "next/server";
import { adapters } from "@/lib/adapters";
import { dbStatus } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await dbStatus();
  return NextResponse.json(
    { ok: db.ok, db, enabledStores: adapters.map((a) => a.id) },
    { status: db.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
