import { NextResponse } from "next/server";
import type { ItemInput } from "./repo";

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound() {
  return NextResponse.json({ error: "Introuvable" }, { status: 404 });
}

export function parseId(raw: string): number | undefined {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

export function parseItemInput(body: any): ItemInput | string {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return "Le nom est requis.";
  const quantity = body.quantity === undefined || body.quantity === "" ? 1 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) return "La quantité doit être un entier positif.";
  return {
    name: name.slice(0, 200),
    searchQuery: typeof body.searchQuery === "string" ? body.searchQuery.trim().slice(0, 200) : null,
    quantity,
    notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : null,
  };
}
