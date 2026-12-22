export default {
  outputs: [
    {
      definition: "./src/schema/platform.schema.ts",
      drizzle: { out: "./src/generated/drizzle/platform.generated.ts", dialects: ["pgsql", "sqlite"] },
      prisma: {
        out: "./prisma/platform.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { users: "User" },
      },
    },
    {
      definition: "./src/schema/erp.schema.ts",
      drizzle: { out: "./src/generated/drizzle/erp.generated.ts", dialects: ["pgsql", "sqlite"] },
      prisma: {
        out: "./prisma/erp.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { ports: "Port", partners: "Partner", jobs: "Job", jobLines: "JobLine", jobLineNotes: "JobLineNote", jobLegs: "JobLeg" },
      },
    },
  ],
};
