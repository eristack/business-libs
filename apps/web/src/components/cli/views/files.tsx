"use client";

import { useApp } from "../cli-context";

export function Files() {
  const app = useApp();
  return <p className="p-6 text-sm text-muted">Files {Object.keys(app.files).length}</p>;
}
