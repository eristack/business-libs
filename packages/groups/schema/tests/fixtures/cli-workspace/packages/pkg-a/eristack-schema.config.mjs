export default {
  outputs: [
    {
      definition: "./tables.schema.ts",
      drizzle: {
        out: "./generated.ts",
        dialects: ["sqlite"],
        idColumn: { module: "../../../../stubs/entity-id-drizzle.ts", name: "entityIdColumn" },
      },
    },
  ],
};