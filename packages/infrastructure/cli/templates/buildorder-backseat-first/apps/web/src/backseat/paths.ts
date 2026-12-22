export function isBackseatApiPath(pathname: string): boolean {
  return (
    pathname === "/health" ||
    pathname === "/health/live" ||
    pathname === "/health/ready" ||
    pathname.startsWith("/auth/") ||
    pathname === "/auth" ||
    pathname === "/documents" ||
    pathname.startsWith("/documents/") ||
    pathname === "/document-lines" ||
    pathname.startsWith("/document-lines/")
  );
}
