import { NextResponse } from "next/server";
import { DbError } from "./db";
import type { ItemInput } from "./repo";

/** Turns thrown errors into JSON `{ error, code }` so the UI can show a real message instead of a bare 500. */
export function withErrors<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof DbError) {
        return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
      }
      console.error(err);
      return NextResponse.json(
        { error: `Erreur serveur : ${(err as Error).message}`, code: "INTERNAL_ERROR" },
        { status: 500 },
      );
    }
  };
}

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
