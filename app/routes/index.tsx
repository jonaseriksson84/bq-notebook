import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useRef, useCallback } from "react";
import { createQueryFn, searchQueriesFn } from "../server/queries";
import { listTagsFn } from "../server/tags";
import { listAllTablesFn } from "../server/tables";
import type { TableRecord } from "../db/tables";
import { QueryForm } from "../components/QueryForm";
import { QUERY_STATUSES, PAGE_SIZE } from "../db/queries";
import type { Query, QueryStatus } from "../db/queries";
import type { Tag } from "../db/tags";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";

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
  const [page, setPage] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const executeSearch = useCallback(async (kw: string, tagId?: number, status?: QueryStatus, tableId?: number, pg = 0) => {
    const found = await searchQueriesFn({
      data: { keyword: kw, tagId, status, tableId, page: pg },
    });
    setResults(found);
    setPage(pg);
  }, []);

  const handleSearch = (kw: string, tagId?: number, status?: QueryStatus, tableId?: number) => {
    setKeyword(kw);
    setSelectedTagId(tagId);
    setSelectedStatus(status);
    setSelectedTableId(tableId);
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      executeSearch(kw, tagId, status, tableId, 0);
    }, 250);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">BQ Notebook</h1>
        <div className="flex gap-2 items-center">
          <a href="/snippets" className="text-sm text-muted-foreground hover:text-foreground transition-colors px-3 py-2">
            Snippets
          </a>
          <Button
            variant={showCreate ? "outline" : "default"}
            onClick={() => setShowCreate(!showCreate)}
          >
            {showCreate ? "Cancel" : "New Query"}
          </Button>
        </div>
      </div>

      {showCreate && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold mb-4">Save a Query</h2>
            <QueryForm
              submitLabel="Save Query"
              onSubmit={async (values) => {
                try {
                  const query = await createQueryFn({ data: values });
                  navigate({ to: "/query/$id", params: { id: String(query.id) } });
                } catch (err) {
                  console.error(err);
                  alert("Failed to save query. Please try again.");
                }
              }}
            />
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-2 mb-6">
        <Input
          type="text"
          placeholder="Search queries..."
          value={keyword}
          onChange={(e) => handleSearch(e.target.value, selectedTagId, selectedStatus, selectedTableId)}
          className="flex-1"
        />
        <div className="flex gap-2">
          {tags.length > 0 && (
            <select
              aria-label="Filter by tag"
              value={selectedTagId ?? ""}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined;
                handleSearch(keyword, val, selectedStatus, selectedTableId);
              }}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">All tags</option>
              {tags.map((t: Tag) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          )}
          <select
            aria-label="Filter by status"
            value={selectedStatus ?? ""}
            onChange={(e) => {
              const val = (e.target.value || undefined) as QueryStatus | undefined;
              handleSearch(keyword, selectedTagId, val, selectedTableId);
            }}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All statuses</option>
            {QUERY_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {tables.length > 0 && (
            <select
              aria-label="Filter by table"
              value={selectedTableId ?? ""}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined;
                handleSearch(keyword, selectedTagId, selectedStatus, val);
              }}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">All tables</option>
              {tables.map((t: TableRecord) => (
                <option key={t.id} value={t.id}>{t.dataset}.{t.table_name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <p className="text-muted-foreground text-center py-10">
          {keyword || selectedTagId !== undefined || selectedStatus !== undefined || selectedTableId !== undefined
            ? "No queries found."
            : "No queries yet. Create your first query!"}
        </p>
      ) : (
        <div className="space-y-1">
          {results.map((q) => (
            <Link
              key={q.id}
              to="/query/$id"
              params={{ id: String(q.id) }}
              className={`block rounded-lg px-4 py-3 hover:bg-accent transition-colors ${q.status === "deprecated" ? "opacity-50" : ""}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={`font-medium ${q.status === "deprecated" ? "line-through" : ""}`}>
                  {q.title}
                </span>
                <Badge variant={q.status as "draft" | "working" | "deprecated"}>
                  {q.status}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground">
                Updated {q.updated_at}
              </div>
              {q.description && (
                <div className="text-sm text-muted-foreground mt-1 truncate">
                  {q.description}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      {(page > 0 || results.length === PAGE_SIZE) && (
        <div className="flex justify-center gap-4 mt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => executeSearch(keyword, selectedTagId, selectedStatus, selectedTableId, page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground self-center">
            Page {page + 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={results.length < PAGE_SIZE}
            onClick={() => executeSearch(keyword, selectedTagId, selectedStatus, selectedTableId, page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
