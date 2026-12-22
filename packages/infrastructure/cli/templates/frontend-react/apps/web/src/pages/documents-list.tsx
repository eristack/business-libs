import { createDataGridClient } from "@eristack/runtime/data-grid/client";
import { fromSearch, toSearch, type DataGridSearch } from "@eristack/runtime/data-grid";
import { useDataGridList } from "@eristack/runtime/data-grid/react";
import { Can } from "@eristack/ui/policy-ui";
import {
  ListPageLayout,
  ListToolbar,
  QueryStateBanner,
} from "@eristack/ui/list-shell";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect } from "react";
import { authorizedFetch } from "../api.js";
import { t, type AppLocale } from "../i18n.js";
import { documentGridSchema, type DocumentListRow } from "../schema.js";

const client = createDataGridClient<DocumentListRow>({
  baseUrl: () => window.location.origin,
  path: "/documents",
  schema: documentGridSchema,
  fetch: (input, init) => authorizedFetch(String(input), init),
});

export function DocumentsListPage({ locale }: { locale: AppLocale }) {
  const search = useSearch({ from: "/documents" });
  const navigate = useNavigate();
  const list = useDataGridList<DocumentListRow>({
    schema: documentGridSchema,
    client,
    initialQuery: fromSearch(search, documentGridSchema),
    scope: ["documents"],
  });

  useEffect(() => {
    void navigate({
      to: "/documents",
      search: toSearch(list.query) as DataGridSearch,
      replace: true,
    });
  }, [list.queryString, list.query, navigate]);

  return (
    <ListPageLayout
      toolbar={
        <ListToolbar
          leading={<h1>{t(locale, "document.list")}</h1>}
          trailing={
            <Can permission="documents.write" allowed>
              <Link to="/documents/new">{t(locale, "document.create")}</Link>
            </Can>
          }
        >
          <input
            aria-label="Search"
            value={list.draftSearch}
            onChange={(event) => list.setDraftSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") list.commitSearch();
            }}
          />
        </ListToolbar>
      }
      banner={
        <QueryStateBanner
          isLoading={list.isLoading}
          isError={list.isError}
          isEmpty={!list.isLoading && list.items.length === 0}
          errorMessage={list.error?.message}
        />
      }
    >
      <table>
        <thead>
          <tr>
            <th>Number</th>
            <th>{t(locale, "document.status")}</th>
            <th>{t(locale, "document.currency")}</th>
          </tr>
        </thead>
        <tbody>
          {list.items.map((row) => (
            <tr key={row.id}>
              <td>
                <Link to="/documents/$id" params={{ id: row.id }}>
                  {row.number}
                </Link>
              </td>
              <td>{row.status}</td>
              <td>{row.currency}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ListPageLayout>
  );
}
