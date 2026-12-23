"use client";

import { useApp } from "../cli-context";

export function Screens() {
  const app = useApp();
  return <p className="p-6 text-sm text-muted">Screens {Object.keys(app.files).length}</p>;
}
