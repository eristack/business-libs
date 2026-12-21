import { char as mysqlChar } from "drizzle-orm/mysql-core";
import { uuid } from "drizzle-orm/pg-core";
import { text } from "drizzle-orm/sqlite-core";

export type DrizzleDialect = "pgsql" | "mysql" | "sqlite";

export function entityIdColumn(dialect: "pgsql", name: string): ReturnType<typeof uuid>;
export function entityIdColumn(dialect: "mysql", name: string): ReturnType<typeof mysqlChar>;
export function entityIdColumn(dialect: "sqlite", name: string): ReturnType<typeof text>;
export function entityIdColumn(dialect: DrizzleDialect, name: string) {
  switch (dialect) {
    case "pgsql":
      return uuid(name);
    case "mysql":
      return mysqlChar(name, { length: 36 });
    case "sqlite":
      return text(name);
    default: {
      const _e: never = dialect;
      throw new Error(`Unsupported dialect: ${String(_e)}`);
    }
  }
}