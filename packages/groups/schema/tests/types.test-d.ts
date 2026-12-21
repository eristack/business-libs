import { expectTypeOf } from "vitest";
import { defineTable, id, int, text, timestamp } from "../src/db/index.js";
import type { InferInsert, InferRow } from "../src/db/infer.js";

const sample = defineTable({
  name: "widgets",
  columns: {
    id: id().primaryKey(),
    label: text(),
    count: int().default(0),
    note: text().nullable(),
    deletedAt: timestamp({ mode: "iso" }).nullable(),
  },
});

type Row = InferRow<typeof sample>;
type Insert = InferInsert<typeof sample>;

expectTypeOf<Row>().toEqualTypeOf<{
  id: string;
  label: string;
  count: number;
  note: string | null;
  deletedAt: string | null;
}>();

expectTypeOf<Insert>().toMatchTypeOf<{
  label: string;
  id?: string;
  count?: number;
  note?: string | null;
  deletedAt?: string | null;
}>();
expectTypeOf<Insert>().toMatchTypeOf<{
  label: string;
  count?: number;
}>();