import { eristackProdPostgresConfig } from "@eristack/drizzle/kit-helpers";

export default eristackProdPostgresConfig("./src/schema.ts", "./drizzle/pg");
