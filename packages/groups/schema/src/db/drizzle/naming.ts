export function areaToPascal(area: string): string {
  return area
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

export function sqlNameToPascal(sqlTableName: string): string {
  return sqlTableName
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

export function dialectImportPrefix(dialect: "pgsql" | "mysql" | "sqlite"): string {
  switch (dialect) {
    case "pgsql":
      return "pg";
    case "mysql":
      return "mysql";
    case "sqlite":
      return "sqlite";
  }
}

export function dialectLabel(dialect: "pgsql" | "mysql" | "sqlite"): string {
  switch (dialect) {
    case "pgsql":
      return "Pgsql";
    case "mysql":
      return "Mysql";
    case "sqlite":
      return "Sqlite";
  }
}