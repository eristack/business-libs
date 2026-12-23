type ExampleRequest = {
  path: string;
  headers?: Record<string, string>;
  body?: unknown;
};

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}

/** A curl a visitor can paste. Secrets stay as `$TOKEN` and `$API_KEY`. */
export function curlOf(
  method: string,
  request: ExampleRequest,
  options: { hostHeader?: string } = {},
): string {
  const lines = [`curl -sS -X ${method} ${shellQuote(`http://127.0.0.1:3001${request.path}`)}`];
  if (options.hostHeader) lines.push(`  -H ${shellQuote(`Host: ${options.hostHeader}`)}`);
  const headers = request.headers ?? {};
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.toLowerCase();
    if (lower === "host") continue;
    let shown = value;
    if (lower === "authorization" && value.toLowerCase().startsWith("bearer ")) {
      shown = value.includes("operator") ? "Bearer $OPERATOR_TOKEN" : "Bearer $TOKEN";
    }
    if (lower === "x-api-key") shown = "$API_KEY";
    lines.push(`  -H ${shellQuote(`${name}: ${shown}`)}`);
  }
  if (request.body !== undefined) {
    const body = typeof request.body === "string" ? request.body : JSON.stringify(request.body);
    lines.push(`  -d ${shellQuote(body)}`);
  }
  return lines.join(" \\\n");
}
