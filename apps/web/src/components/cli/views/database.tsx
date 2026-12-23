"use client";

import { useApp } from "../cli-context";

export function Database() {
  const app = useApp();
  return <p className="p-6 text-sm text-muted">Database {Object.keys(app.files).length}</p>;
}
