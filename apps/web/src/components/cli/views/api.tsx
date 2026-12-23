"use client";

import { useApp } from "../cli-context";

export function Api() {
  const app = useApp();
  return <p className="p-6 text-sm text-muted">Api {Object.keys(app.files).length}</p>;
}
