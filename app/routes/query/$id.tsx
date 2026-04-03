import { createFileRoute } from "@tanstack/react-router";
import { getQueryFn } from "../../server/queries";
import { highlightSqlFn } from "../../server/highlight";
import { useState } from "react";

export const Route = createFileRoute("/query/$id")({
  loader: async ({ params }) => {
    const query = await getQueryFn({ data: { id: Number(params.id) } });
    const highlightedSql = await highlightSqlFn({ data: { code: query.sql } });
    return { query, highlightedSql };
  },
  component: QueryDetailPage,
});

function QueryDetailPage() {
  const { query, highlightedSql } = Route.useLoaderData();

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <a href="/" style={{ textDecoration: "none" }}>
        &larr; Back to search
      </a>
      <h1>{query.title}</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, color: "#666" }}>
        <span>Status: {query.status}</span>
        <span>&middot;</span>
        <span>Created: {query.created_at}</span>
        <span>&middot;</span>
        <span>Updated: {query.updated_at}</span>
      </div>
      {query.description && (
        <p style={{ color: "#444" }}>{query.description}</p>
      )}
      <SqlBlock sql={query.sql} highlightedHtml={highlightedSql} />
    </div>
  );
}

function SqlBlock({
  sql,
  highlightedHtml,
}: {
  sql: string;
  highlightedHtml: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={handleCopy}
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          padding: "4px 12px",
          cursor: "pointer",
          zIndex: 1,
        }}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
      <div
        dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        style={{ borderRadius: 8, overflow: "auto", fontSize: 14 }}
      />
    </div>
  );
}
