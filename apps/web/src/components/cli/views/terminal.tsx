"use client";

import { useApp } from "../cli-context";

export function Terminal() {
  const app = useApp();
  return <p className="p-6 text-sm text-muted">Terminal {Object.keys(app.files).length}</p>;
}
