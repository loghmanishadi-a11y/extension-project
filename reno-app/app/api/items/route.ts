import { NextResponse } from "next/server";
import { badRequest, parseItemInput, withErrors } from "@/lib/http";
import { createItem, listItems } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const GET = withErrors(async () => NextResponse.json(await listItems()));

export const POST = withErrors(async (req: Request) => {
  const input = parseItemInput(await req.json().catch(() => null));
  if (typeof input === "string") return badRequest(input);
  return NextResponse.json(await createItem(input), { status: 201 });
});
