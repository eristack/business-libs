---
title: Definition errors
description: SchemaDefinitionError codes thrown at table definition time
---

# Schema definition errors

All errors use `SchemaDefinitionError` with `code`, `message`, and `path`.

| Code | Cause | Fix |
|------|-------|-----|
| `DUPLICATE_PROPERTY_NAME` | Duplicate name in `primaryKey` | List each column once |
| `DUPLICATE_SQL_NAME` | Two properties map to the same SQL column | Rename property or `.column()` |
| `NON_SNAKE_CASE_SQL_NAME` | SQL name not `snake_case` | Use lowercase with underscores |
| `EMPTY_TABLE` | No columns | Add at least one column |
| `UNKNOWN_COLUMN` | `primaryKey` / index references missing property | Match property keys in `columns` |
| `BOTH_PRIMARY_KEY_MODES` | `.primaryKey()` on columns **and** `primaryKey: []` | Pick one style |
| `NULLABLE_PRIMARY_KEY` | PK column is `.nullable()` | Make PK required |
| `NO_PRIMARY_KEY` | No PK declared | Add `.primaryKey()` or `primaryKey` |
| `NO_PRIMARY_KEY_CONFLICT` | `noPrimaryKey` with `.primaryKey()` / `primaryKey` | Use only `noPrimaryKey` + `prismaIdentifier` |
| `NO_PRIMARY_KEY_NEEDS_PRISMA_IDENTIFIER` | `noPrimaryKey: true` without `prismaIdentifier` | Set non-empty `prismaIdentifier` |
| `PRISMA_IDENTIFIER_REQUIRES_NO_PRIMARY_KEY` | `prismaIdentifier` without `noPrimaryKey` | Add `noPrimaryKey: true` or remove identifier |
| `MYSQL_INDEXED_TEXT_NEEDS_MAXLENGTH` | Unbounded `text` in PK/unique/index | `text({ maxLength })` (MySQL) |
| `DEFAULT_VALUE_TYPE_MISMATCH` | Default not valid for kind/mode | Match types in `model.md` |
| `MAX_LENGTH_ON_NON_TEXT` | `maxLength` on non-text | Remove or use `text()` |
| `DUPLICATE_INDEX_NAME` | Two indexes resolve to same name | Rename index template |
| `INVALID_TEMPLATE_PLACEHOLDER` | `{foo}` other than `{prefix}` / `{table}` | Fix template |
| `BOTH_TABLE_SET_NAMING_MODES` | Both `prefix` and `tableNameParam` | Use one naming mode |
| `MISSING_TABLE_SET_NAMING_MODE` | Neither naming mode on a set | Add `prefix` or `tableNameParam` |