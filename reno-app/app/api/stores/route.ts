import { NextResponse } from "next/server";
import { adapters } from "@/lib/adapters";

export function GET() {
  return NextResponse.json(
    adapters.map((a) => ({ id: a.id, name: a.name, homepage: a.homepage, providesRatings: a.providesRatings })),
  );
}
