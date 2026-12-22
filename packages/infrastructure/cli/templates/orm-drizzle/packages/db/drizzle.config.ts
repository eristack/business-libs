import { eristackTestSqliteConfig } from "@eristack/drizzle/kit-helpers";

export default eristackTestSqliteConfig("./src/schema.ts", "./drizzle/sqlite");
