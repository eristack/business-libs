import { decimal } from "drizzle-orm/mysql-core";
import { numeric } from "drizzle-orm/pg-core";
import { text } from "drizzle-orm/sqlite-core";

type D = "pgsql" | "mysql" | "sqlite";

export function moneyAmountColumn(dialect: D, logicalName: string) {
  const prop = logicalName === "unitCost" ? "unitCostAmount" : `${logicalName}Amount`;
  const sql = logicalName === "unitCost" ? "unit_cost_amount" : `${logicalName}_amount`;
  switch (dialect) {
    case "pgsql":
      return { [prop]: numeric(sql, { mode: "string" }) };
    case "mysql":
      return {
        [prop]: decimal(sql, { precision: 28, scale: 8, mode: "string" }),
      };
    case "sqlite":
      return { [prop]: text(sql) };
  }
}