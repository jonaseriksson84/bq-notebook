import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { createQueryFn, searchQueriesFn } from "../server/queries";
import { QueryForm } from "../components/QueryForm";
import type { Query } from "../db/queries";

export const Route = createFileRoute("/")({
  loader: async () => {
    return searchQueriesFn({ data: { keyword: "" } });
  },
  component: Home,
});

function Home() {
  const initialQueries = Route.useLoaderData();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<Query[]>(initialQueries);
  const [showCreate, setShowCreate] = useState(false);

  const handleSearch = async (searchKeyword: string) => {
    setKeyword(searchKeyword);
    const found = await searchQueriesFn({ data: { keyword: searchKeyword } });
    setResults(found);
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>BQ Notebook</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          style={{ padding: "8px 24px", cursor: "pointer" }}
        >
          {showCreate ? "Cancel" : "New Query"}
        </button>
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

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Search queries..."
          value={keyword}
          onChange={(e) => handleSearch(e.target.value)}
          style={{
            width: "100%",
            padding: 12,
            fontSize: 16,
            boxSizing: "border-box",
            borderRadius: 8,
            border: "1px solid #ccc",
          }}
        />
      </div>

      {results.length === 0 ? (
        <p style={{ color: "#888", textAlign: "center", padding: 40 }}>
          {keyword ? "No queries found." : "No queries yet. Create your first query!"}
        </p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {results.map((q) => (
            <li
              key={q.id}
              style={{
                padding: 12,
                borderBottom: "1px solid #eee",
              }}
            >
              <Link
                to="/query/$id"
                params={{ id: String(q.id) }}
                style={{ textDecoration: "none", color: "inherit" }}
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
