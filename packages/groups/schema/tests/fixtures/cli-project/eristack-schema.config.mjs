export default {
  outputs: [
    {
      definition: "./src/schema/widgets.schema.ts",
      drizzle: {
        out: "./src/generated/drizzle/tables.generated.ts",
        dialects: ["pgsql", "sqlite"],
        idColumn: {
          module: "../../stubs/entity-id-drizzle.js",
          name: "entityIdColumn",
        },
        moneyAmountColumn: {
          module: "../../stubs/money-drizzle.js",
          name: "moneyAmountColumn",
        },
      },
      prisma: {
        out: "./prisma/widgets.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { catalog: "CliWidgetsCatalog" },
      },
    },
  ],
};