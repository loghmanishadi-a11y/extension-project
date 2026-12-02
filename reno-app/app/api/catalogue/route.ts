import { NextResponse } from "next/server";
import { listItems, listSelections } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  const [items, selections] = await Promise.all([listItems(), listSelections()]);
  return NextResponse.json(
    items.map((item) => ({ ...item, selections: selections.filter((s) => s.itemId === item.id) })),
  );
}
