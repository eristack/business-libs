import type { DataGridSchema } from "@eristack/runtime/data-grid";

export const documentGridSchema = {
  fields: [
    { name: "number", type: "string", filterable: true, sortable: true, searchable: true },
    {
      name: "status",
      type: "enum",
      filterable: true,
      sortable: true,
      enumValues: ["cancelled", "draft", "published", "submitted"],
    },
    { name: "currency", type: "string", filterable: true, sortable: true },
    { name: "version", type: "number", filterable: true, sortable: true },
  ],
  defaultSorts: [{ field: "number", dir: "desc" }],
  defaultPageSize: 20,
  maxPageSize: 100,
} satisfies DataGridSchema;

export type DocumentListRow = {
  id: string;
  number: string;
  status: string;
  currency: string;
  version: number;
};

export type DocumentLine = {
  currency: string;
  quantity: string;
  unitPrice: string;
  subtotal?: string;
  total?: string;
};

export type DocumentDetail = {
  id: string;
  number: string;
  status: string;
  currency: string;
  version: number;
  lines: DocumentLine[];
};
