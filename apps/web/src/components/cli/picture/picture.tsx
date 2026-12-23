"use client";

import { useCli } from "../cli-context";

export function Picture() {
  const { picks } = useCli();
  return <p className="p-6 text-sm text-muted">Picture {picks.http}</p>;
}
