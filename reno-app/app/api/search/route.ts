import { NextResponse } from "next/server";
import { searchAll } from "@/lib/adapters";
import { badRequest } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 10;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  if (!q) return badRequest("Paramètre q requis.");
  const stores = url.searchParams.get("stores")?.split(",").filter(Boolean);
  return NextResponse.json(await searchAll(q.slice(0, 200), stores));
}
