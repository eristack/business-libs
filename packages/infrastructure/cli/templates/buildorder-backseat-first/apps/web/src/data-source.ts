export type DataSource = "backseat" | "api";

/** One switch for Horizon A (Backseat) vs Horizon B (real API). Components stay unchanged. */
export function dataSource(): DataSource {
  const value = import.meta.env.VITE_DATA_SOURCE?.trim();
  if (value === "api" || value === "backseat") return value;
  return "backseat";
}
