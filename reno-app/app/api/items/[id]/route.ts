import { NextResponse } from "next/server";
import { badRequest, notFound, parseId, parseItemInput, withErrors } from "@/lib/http";
import { deleteItem, getItem, updateItem } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const id = parseId((await params).id);
  const item = id && (await getItem(id));
  return item ? NextResponse.json(item) : notFound();
});

export const PUT = withErrors(async (req: Request, { params }: Ctx) => {
  const id = parseId((await params).id);
  if (!id) return notFound();
  const input = parseItemInput(await req.json().catch(() => null));
  if (typeof input === "string") return badRequest(input);
  const item = await updateItem(id, input);
  return item ? NextResponse.json(item) : notFound();
});

export const DELETE = withErrors(async (_req: Request, { params }: Ctx) => {
  const id = parseId((await params).id);
  if (!id || !(await deleteItem(id))) return notFound();
  return new NextResponse(null, { status: 204 });
});
