"use client";

import { useEffect, useState } from "react";
import type { Health } from "./format";

/** Warns up front when the API can't reach its database (e.g. no DATABASE_URL on Vercel). */
export function DbBanner() {
  const [health, setHealth] = useState<Health>();

  useEffect(() => {
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => undefined);
  }, []);

  if (!health || health.db.ok) return null;
  return (
    <div className="banner" role="alert">
      <strong>La base de données n'est pas disponible : les éléments ne peuvent pas être enregistrés.</strong>
      <p>{health.db.error}</p>
      <p className="small">
        Diagnostic : <a href="/api/health">/api/health</a>
      </p>
    </div>
  );
}
