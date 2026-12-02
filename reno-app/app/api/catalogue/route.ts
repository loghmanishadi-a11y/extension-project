import { NextResponse } from "next/server";
import { withErrors } from "@/lib/http";
import { listItems, listSelections } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const GET = withErrors(async () => {
  const [items, selections] = await Promise.all([listItems(), listSelections()]);
  return NextResponse.json(
    items.map((item) => ({ ...item, selections: selections.filter((s) => s.itemId === item.id) })),
  );
});
