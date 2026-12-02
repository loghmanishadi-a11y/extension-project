import { NextResponse } from "next/server";
import { badRequest, parseItemInput } from "@/lib/http";
import { createItem, listItems } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await listItems());
}

export async function POST(req: Request) {
  const input = parseItemInput(await req.json().catch(() => null));
  if (typeof input === "string") return badRequest(input);
  return NextResponse.json(await createItem(input), { status: 201 });
}
