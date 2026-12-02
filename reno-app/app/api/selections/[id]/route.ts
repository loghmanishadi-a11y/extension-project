import { NextResponse } from "next/server";
import { notFound, parseId } from "@/lib/http";
import { deleteSelection } from "@/lib/repo";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id || !(await deleteSelection(id))) return notFound();
  return new NextResponse(null, { status: 204 });
}
