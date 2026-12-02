import { NextResponse } from "next/server";
import { notFound, parseId, withErrors } from "@/lib/http";
import { deleteSelection } from "@/lib/repo";

export const DELETE = withErrors(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const id = parseId((await params).id);
  if (!id || !(await deleteSelection(id))) return notFound();
  return new NextResponse(null, { status: 204 });
});
