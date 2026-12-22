import { describe, expect, it } from "vitest";
import { fromSearch } from "../../src/data-grid/index.js";
import {
  bootGridQueryFromRouteSearch,
  gridSearchAlreadySynced,
  registerRouteSearchKey,
  serializeCommittedGridSearch,
  validateRegisterRouteSearch,
} from "../../src/data-grid/react/register-route-search.js";

const schema = {
  fields: [
    {
      name: "name",
      type: "string" as const,
      filterable: true,
      sortable: true,
      searchable: true,
    },
    { name: "status", type: "enum" as const, filterable: true, sortable: true },
  ],
  defaultPageSize: 20,
};

describe("register validateSearch", () => {
  it("leaves an empty register URL unchanged so open does not rewrite location", () => {
    expect(validateRegisterRouteSearch({}, schema)).toEqual({});
    expect(registerRouteSearchKey({}, schema)).toBe("{}");
    expect(validateRegisterRouteSearch({ tab: "open" }, schema)).toEqual({
      tab: "open",
    });
  });

  it("normalizes grid keys once the URL already carries list state", () => {
    const next = validateRegisterRouteSearch({ q: "acme", page: "2" }, schema);
    expect(next.q).toBe("acme");
    expect(next.page).toBe(2);
  });

  it("does not treat empty search as already rewritten to defaults", () => {
    const empty = validateRegisterRouteSearch({}, schema);
    const defaults = serializeCommittedGridSearch(fromSearch({}, schema));
    expect(empty).toEqual({});
    expect(defaults.page).toBe(1);
    expect(gridSearchAlreadySynced({}, defaults)).toBe(false);
  });
});

describe("bootGridQueryFromRouteSearch", () => {
  it("uses defaultQuery when the URL has no grid keys", () => {
    const boot = bootGridQueryFromRouteSearch({
      routeSearch: {},
      schema,
      defaultQuery: { mode: "search", q: "seed" },
    });
    expect(boot).toEqual({ mode: "search", q: "seed" });
  });

  it("prefers URL state once grid keys are present", () => {
    const boot = bootGridQueryFromRouteSearch({
      routeSearch: { q: "from-url", mode: "search" },
      schema,
      defaultQuery: { mode: "search", q: "seed" },
    });
    expect(boot).toMatchObject({ mode: "search", search: "from-url" });
  });
});
