import { describe, expect, it } from "vitest";
import {
  dataGridSortsToSorting,
  pageToPagination,
  paginationToPage,
  sortingToDataGridSorts,
} from "../../src/data-grid/react-table/mappers.js";

describe("data-grid react-table mappers", () => {
  describe("sorting round-trip", () => {
    it("maps empty sorting", () => {
      expect(sortingToDataGridSorts([])).toEqual([]);
      expect(dataGridSortsToSorting([])).toEqual([]);
    });

    it("maps single sort", () => {
      const sorting = [{ id: "name", desc: false }];
      const sorts = sortingToDataGridSorts(sorting);
      expect(sorts).toEqual([{ field: "name", dir: "asc" }]);
      expect(dataGridSortsToSorting(sorts)).toEqual(sorting);
    });

    it("maps multi-sort", () => {
      const sorting = [
        { id: "status", desc: true },
        { id: "createdAt", desc: false },
      ];
      const sorts = sortingToDataGridSorts(sorting);
      expect(sorts).toEqual([
        { field: "status", dir: "desc" },
        { field: "createdAt", dir: "asc" },
      ]);
      expect(dataGridSortsToSorting(sorts)).toEqual(sorting);
    });

    it("round-trips from data-grid sorts", () => {
      const original = [
        { field: "amount", dir: "desc" as const },
        { field: "name", dir: "asc" as const },
      ];
      expect(
        sortingToDataGridSorts(dataGridSortsToSorting(original)),
      ).toEqual(original);
    });
  });

  describe("pagination round-trip (offset)", () => {
    const current = { mode: "offset" as const, page: 3, pageSize: 25 };

    it("maps page to pagination (1-based → 0-based index)", () => {
      expect(pageToPagination(current)).toEqual({
        pageIndex: 2,
        pageSize: 25,
      });
    });

    it("maps pagination to page", () => {
      expect(
        paginationToPage({ pageIndex: 0, pageSize: 10 }, current),
      ).toEqual({ mode: "offset", page: 1, pageSize: 10 });
    });

    it("round-trips offset page", () => {
      const pagination = pageToPagination(current);
      expect(paginationToPage(pagination, current)).toEqual(current);
    });
  });

  describe("pagination (cursor)", () => {
    const current = {
      mode: "cursor" as const,
      cursor: "abc",
      limit: 50,
    };

    it("maps cursor page to pagination", () => {
      expect(pageToPagination(current)).toEqual({
        pageIndex: 0,
        pageSize: 50,
      });
    });

    it("maps pagination to cursor page (preserves cursor)", () => {
      expect(
        paginationToPage({ pageIndex: 0, pageSize: 20 }, current),
      ).toEqual({ mode: "cursor", cursor: "abc", limit: 20 });
    });
  });
});