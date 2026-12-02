import { NextResponse } from "next/server";
import { badRequest, notFound, parseId, withErrors } from "@/lib/http";
import { addSelection, getItem, listSelections } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_req: Request, { params }: Ctx) => {
  const id = parseId((await params).id);
  if (!id) return notFound();
  return NextResponse.json(await listSelections(id));
});

export const POST = withErrors(async (req: Request, { params }: Ctx) => {
  const id = parseId((await params).id);
  if (!id || !(await getItem(id))) return notFound();
  const p = await req.json().catch(() => null);
  if (!p?.store || !p?.productId || !p?.title || !p?.url || !p?.storeName) {
    return badRequest("Produit invalide.");
  }
  try {
    new URL(p.url);
  } catch {
    return badRequest("URL de produit invalide.");
  }
  return NextResponse.json(await addSelection(id, p), { status: 201 });
});
