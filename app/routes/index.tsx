import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { createQueryFn, searchQueriesFn } from "../server/queries";
import { listTagsFn } from "../server/tags";
import { listAllTablesFn } from "../server/tables";
import type { TableRecord } from "../db/tables";
import { QueryForm } from "../components/QueryForm";
import type { Query, QueryStatus } from "../db/queries";
import type { Tag } from "../db/tags";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [queries, tags, tables] = await Promise.all([
      searchQueriesFn({ data: { keyword: "" } }),
      listTagsFn(),
      listAllTablesFn(),
    ]);
    return { queries, tags, tables };
  },
  component: Home,
});

function Home() {
  const { queries: initialQueries, tags, tables } = Route.useLoaderData();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [selectedTagId, setSelectedTagId] = useState<number | undefined>();
  const [selectedStatus, setSelectedStatus] = useState<QueryStatus | undefined>();
  const [selectedTableId, setSelectedTableId] = useState<number | undefined>();
  const [results, setResults] = useState<Query[]>(initialQueries);
  const [showCreate, setShowCreate] = useState(false);

  const handleSearch = async (kw: string, tagId?: number, status?: QueryStatus, tableId?: number) => {
    setKeyword(kw);
    setSelectedTagId(tagId);
    setSelectedStatus(status);
    setSelectedTableId(tableId);
    const found = await searchQueriesFn({
      data: { keyword: kw, tagId, status, tableId },
    });
    setResults(found);
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>BQ Notebook</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <a href="/snippets" style={{ padding: "8px 16px", textDecoration: "none" }}>Snippets</a>
          <button
            onClick={() => setShowCreate(!showCreate)}
          style={{ padding: "8px 24px", cursor: "pointer" }}
        >
            {showCreate ? "Cancel" : "New Query"}
          </button>
        </div>
      </div>

      {showCreate && (
        <div style={{ marginBottom: 24, padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
          <h2>Save a Query</h2>
          <QueryForm
            submitLabel="Save Query"
            onSubmit={async (values) => {
              const query = await createQueryFn({ data: values });
              navigate({ to: "/query/$id", params: { id: String(query.id) } });
            }}
          />
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Search queries..."
          value={keyword}
          onChange={(e) => handleSearch(e.target.value, selectedTagId, selectedStatus, selectedTableId)}
          style={{
            flex: 1,
            padding: 12,
            fontSize: 16,
            boxSizing: "border-box",
            borderRadius: 8,
            border: "1px solid #ccc",
          }}
        />
        {tags.length > 0 && (
          <select
            value={selectedTagId ?? ""}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : undefined;
              handleSearch(keyword, val, selectedStatus, selectedTableId);
            }}
            style={{ padding: 8, borderRadius: 8, border: "1px solid #ccc" }}
          >
            <option value="">All tags</option>
            {tags.map((t: Tag) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        <select
          value={selectedStatus ?? ""}
          onChange={(e) => {
            const val = (e.target.value || undefined) as QueryStatus | undefined;
            handleSearch(keyword, selectedTagId, val, selectedTableId);
          }}
          style={{ padding: 8, borderRadius: 8, border: "1px solid #ccc" }}
        >
          <option value="">All statuses</option>
          <option value="draft">draft</option>
          <option value="working">working</option>
          <option value="deprecated">deprecated</option>
        </select>
        {tables.length > 0 && (
          <select
            value={selectedTableId ?? ""}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : undefined;
              handleSearch(keyword, selectedTagId, selectedStatus, val);
            }}
            style={{ padding: 8, borderRadius: 8, border: "1px solid #ccc" }}
          >
            <option value="">All tables</option>
            {tables.map((t: TableRecord) => (
              <option key={t.id} value={t.id}>
                {t.dataset}.{t.table_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {results.length === 0 ? (
        <p style={{ color: "#888", textAlign: "center", padding: 40 }}>
          {keyword || selectedTagId !== undefined || selectedStatus !== undefined || selectedTableId !== undefined
            ? "No queries found."
            : "No queries yet. Create your first query!"}
        </p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {results.map((q) => (
            <li
              key={q.id}
              style={{
                padding: 12,
                borderBottom: "1px solid #eee",
                opacity: q.status === "deprecated" ? 0.5 : 1,
              }}
            >
              <Link
                to="/query/$id"
                params={{ id: String(q.id) }}
                style={{
                  textDecoration: q.status === "deprecated" ? "line-through" : "none",
                  color: "inherit",
                }}
              >
                <div style={{ fontWeight: "bold", marginBottom: 4 }}>{q.title}</div>
                <div style={{ fontSize: 13, color: "#666" }}>
                  {q.status} &middot; {q.updated_at}
                </div>
                {q.description && (
                  <div style={{ fontSize: 13, color: "#888", marginTop: 4 }}>
                    {q.description}
                  </div>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
