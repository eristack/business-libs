import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SearchableSelectWithDebouncedSearch } from "../../src/form-ui/pacer.js";

describe("form-ui/pacer", () => {
  it("renders SearchableSelectWithDebouncedSearch", () => {
    const html = renderToStaticMarkup(
      <SearchableSelectWithDebouncedSearch
        value={null}
        onValueChange={() => undefined}
        onSearchChange={() => undefined}
        debounceMs={300}
        options={[{ value: "a", label: "Alpha" }]}
      />,
    );
    expect(html).toContain('data-component="searchable-select"');
  });

  it("exports useDebouncedSearch", async () => {
    const mod = await import("../../src/form-ui/pacer.js");
    expect(typeof mod.useDebouncedSearch).toBe("function");
  });
});