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
| `INVALID_REFERENCE` | Reference not `"table.column"` / `"area.table.column"` | Fix the target string |
| `INVALID_REFERENTIAL_ACTION` | `onDelete` / `onUpdate` not one of the five actions | Use `no action`, `cascade`, `set null`, `restrict`, `set default` |
| `UNKNOWN_REFERENCE_TABLE` | Target table or table set not found | Use a table-set key; list the other set in the same config |
| `UNKNOWN_REFERENCE_COLUMN` | Target column not on the target table | Use a property name |
| `REFERENCE_COLUMN_COUNT_MISMATCH` | Different number of local and referenced columns | Match the counts |
| `REFERENCE_TYPE_MISMATCH` | Local and target column kind (or timestamp mode) differ | Make the types equal |
| `REFERENCE_TARGET_NOT_UNIQUE` | Target columns are not the PK, a unique column or a unique index | Reference a key, or add a unique index |
| `SET_NULL_ON_NON_NULLABLE` | `"set null"` on a column that is not nullable | `.nullable()` or another action |
| `DUPLICATE_CONSTRAINT_NAME` | Two foreign keys (or a foreign key and an index) share a name | Rename one |
| `CROSS_SET_REFERENCE_UNSUPPORTED` | Cross-set reference where a set is not `fixedNames`, or a `tableNameParam` set references another table | Use `fixedNames: true` on both sets |
| `CIRCULAR_SET_REFERENCE` | Two table sets reference each other | Merge them into one set |
| `INVALID_INDEX_ENTRY` | Index entry without a column or expression, or an empty index | Give each entry a column or `{ expression }` |
| `MYSQL_PARTIAL_INDEX_UNSUPPORTED` | `where` index generated for the `mysql` dialect | Drop `mysql` from `dialects` or the `where` |
| `MYSQL_EXPRESSION_INDEX_UNSUPPORTED` | Expression index generated for the `mysql` dialect | Drop `mysql` from `dialects` or the expression |
| `COLUMN_GROUP_DUPLICATE_COLUMN` | `instant()` / `wall()` expands to a property or SQL name already used in the table | Rename the logical field, the colliding column, or `timezoneColumn` |
