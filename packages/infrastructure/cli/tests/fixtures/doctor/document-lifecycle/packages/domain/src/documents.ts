export function publish(status: string) {
  if (status === "draft") return "published";
  return status;
}
