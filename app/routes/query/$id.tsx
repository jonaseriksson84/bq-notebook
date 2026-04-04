import { createFileRoute, useRouter } from "@tanstack/react-router";
import { getQueryFn, updateQueryFn, updateQueryStatusFn } from "../../server/queries";
import { highlightSqlFn } from "../../server/highlight";
import {
  listTagsFn,
  getTagsForQueryFn,
  attachTagFn,
  detachTagFn,
  createTagFn,
} from "../../server/tags";
import { getTablesForQueryFn } from "../../server/tables";
import { listNotesForQueryFn, appendNoteFn, deleteNoteFn } from "../../server/notes";
import type { Note } from "../../db/notes";
import type { TableRecord } from "../../db/tables";
import { QueryForm } from "../../components/QueryForm";
import { useState } from "react";
import type { Tag } from "../../db/tags";
import { extractPlaceholders, fillTemplate } from "../../db/templateEngine";

export const Route = createFileRoute("/query/$id")({
  loader: async ({ params }) => {
    const query = await getQueryFn({ data: { id: Number(params.id) } });
    const [highlightedSql, queryTags, allTags, queryTables, notes] = await Promise.all([
      highlightSqlFn({ data: { code: query.sql } }),
      getTagsForQueryFn({ data: { queryId: query.id } }),
      listTagsFn(),
      getTablesForQueryFn({ data: { queryId: query.id } }),
      listNotesForQueryFn({ data: { queryId: query.id } }),
    ]);
    return { query, highlightedSql, queryTags, allTags, queryTables, notes };
  },
  component: QueryDetailPage,
});

function QueryDetailPage() {
  const { query, highlightedSql, queryTags, allTags, queryTables, notes } = Route.useLoaderData();
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <a href="/" style={{ textDecoration: "none" }}>
        &larr; Back to search
      </a>
      <h1>{query.title}</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, color: "#666", alignItems: "center" }}>
        <span>Status:</span>
        <select
          value={query.status}
          onChange={async (e) => {
            await updateQueryStatusFn({
              data: { id: query.id, status: e.target.value as "draft" | "working" | "deprecated" },
            });
            router.invalidate();
          }}
          style={{ padding: 4, borderRadius: 4, border: "1px solid #ccc" }}
        >
          <option value="draft">draft</option>
          <option value="working">working</option>
          <option value="deprecated">deprecated</option>
        </select>
        <span>&middot;</span>
        <span>Created: {query.created_at}</span>
        <span>&middot;</span>
        <span>Updated: {query.updated_at}</span>
      </div>
      {query.description && (
        <p style={{ color: "#444" }}>{query.description}</p>
      )}

      <TagSection
        queryId={query.id}
        queryTags={queryTags}
        allTags={allTags}
        onChanged={() => router.invalidate()}
      />

      {queryTables.length > 0 && (
        <TablesSection tables={queryTables} />
      )}

      <SqlBlock sql={query.sql} highlightedHtml={highlightedSql} />

      <TemplateFillSection sql={query.sql} />

      <NotesPanel queryId={query.id} notes={notes} onChanged={() => router.invalidate()} />

      <div style={{ marginTop: 24 }}>
        {editing ? (
          <>
            <h2>Edit Query</h2>
            <QueryForm
              initialValues={{
                title: query.title,
                sql: query.sql,
                description: query.description,
              }}
              submitLabel="Update Query"
              onSubmit={async (values) => {
                await updateQueryFn({ data: { id: query.id, ...values } });
                setEditing(false);
                router.invalidate();
              }}
            />
            <button
              onClick={() => setEditing(false)}
              style={{ marginTop: 8, padding: "8px 24px", cursor: "pointer" }}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            onClick={() => setEditing(true)}
            style={{ padding: "8px 24px", cursor: "pointer" }}
          >
            Edit
          </button>
        )}
      </div>
    </div>
  );
}

function TagSection({
  queryId,
  queryTags,
  allTags,
  onChanged,
}: {
  queryId: number;
  queryTags: Tag[];
  allTags: Tag[];
  onChanged: () => void;
}) {
  const [newTagName, setNewTagName] = useState("");
  const attachedIds = new Set(queryTags.map((t) => t.id));
  const availableTags = allTags.filter((t) => !attachedIds.has(t.id));

  const handleCreateAndAttach = async () => {
    if (!newTagName.trim()) return;
    const tag = await createTagFn({ data: { name: newTagName.trim() } });
    await attachTagFn({ data: { queryId, tagId: tag.id } });
    setNewTagName("");
    onChanged();
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {queryTags.map((tag) => (
          <span
            key={tag.id}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 10px",
              background: "#e0e7ff",
              borderRadius: 12,
              fontSize: 13,
            }}
          >
            {tag.name}
            <button
              onClick={async () => {
                await detachTagFn({ data: { queryId, tagId: tag.id } });
                onChanged();
              }}
              style={{
                border: "none",
                background: "none",
                cursor: "pointer",
                padding: 0,
                fontSize: 14,
                color: "#666",
              }}
            >
              x
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {availableTags.length > 0 && (
          <select
            onChange={async (e) => {
              const tagId = Number(e.target.value);
              if (tagId) {
                await attachTagFn({ data: { queryId, tagId } });
                onChanged();
              }
            }}
            defaultValue=""
            style={{ padding: 4 }}
          >
            <option value="" disabled>
              Add existing tag...
            </option>
            {availableTags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        <input
          type="text"
          placeholder="New tag..."
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleCreateAndAttach())}
          style={{ padding: 4, width: 120 }}
        />
        <button onClick={handleCreateAndAttach} style={{ padding: "4px 8px", cursor: "pointer" }}>
          +
        </button>
      </div>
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

function NotesPanel({
  queryId,
  notes,
  onChanged,
}: {
  queryId: number;
  notes: Note[];
  onChanged: () => void;
}) {
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAppend = async () => {
    if (!body.trim() || submitting) return;
    setSubmitting(true);
    await appendNoteFn({ data: { queryId, body: body.trim() } });
    setBody("");
    setSubmitting(false);
    onChanged();
  };

  return (
    <div style={{ marginTop: 24 }}>
      <h3>Notes</h3>
      {notes.length === 0 && (
        <p style={{ color: "#888", fontStyle: "italic" }}>No notes yet.</p>
      )}
      {notes.map((note) => (
        <div
          key={note.id}
          style={{
            padding: "8px 12px",
            marginBottom: 8,
            background: "#fefce8",
            border: "1px solid #fde68a",
            borderRadius: 6,
            fontSize: 14,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span style={{ whiteSpace: "pre-wrap", flex: 1 }}>{note.body}</span>
            <button
              onClick={async () => {
                await deleteNoteFn({ data: { id: note.id } });
                onChanged();
              }}
              style={{
                border: "none",
                background: "none",
                cursor: "pointer",
                color: "#999",
                fontSize: 16,
                padding: "0 4px",
                marginLeft: 8,
                flexShrink: 0,
              }}
            >
              x
            </button>
          </div>
          <div style={{ color: "#888", fontSize: 12, marginTop: 4 }}>{note.created_at}</div>
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a note..."
          rows={2}
          style={{ flex: 1, padding: 8, border: "1px solid #ccc", borderRadius: 4, resize: "vertical" }}
        />
        <button
          onClick={handleAppend}
          disabled={!body.trim() || submitting}
          style={{
            padding: "8px 16px",
            cursor: body.trim() && !submitting ? "pointer" : "default",
            alignSelf: "flex-end",
          }}
        >
          {submitting ? "Adding..." : "Add Note"}
        </button>
      </div>
    </div>
  );
}

function TemplateFillSection({ sql }: { sql: string }) {
  const placeholders = extractPlaceholders(sql);
  const [values, setValues] = useState<Record<string, string>>({});

  if (placeholders.length === 0) return null;

  const resolvedSql = fillTemplate(sql, values);
  const allFilled = placeholders.every((p) => values[p]?.trim());

  return (
    <div style={{ marginTop: 24, padding: 16, background: "#f8f9fa", borderRadius: 8, border: "1px solid #e0e0e0" }}>
      <h3 style={{ marginTop: 0 }}>Template Parameters</h3>
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 12px", alignItems: "center", marginBottom: 16 }}>
        {placeholders.map((name) => (
          <label key={name} style={{ display: "contents" }}>
            <code style={{ fontSize: 13 }}>{`{{ ${name} }}`}</code>
            <input
              type="text"
              value={values[name] || ""}
              onChange={(e) => setValues((prev) => ({ ...prev, [name]: e.target.value }))}
              placeholder={name}
              style={{ padding: "4px 8px", border: "1px solid #ccc", borderRadius: 4 }}
            />
          </label>
        ))}
      </div>
      <h4 style={{ marginBottom: 8 }}>Resolved SQL</h4>
      <ResolvedSqlBlock sql={resolvedSql} copyEnabled={allFilled} />
    </div>
  );
}

function ResolvedSqlBlock({ sql, copyEnabled }: { sql: string; copyEnabled: boolean }) {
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
        disabled={!copyEnabled}
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          padding: "4px 12px",
          cursor: copyEnabled ? "pointer" : "default",
          opacity: copyEnabled ? 1 : 0.5,
          zIndex: 1,
        }}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
      <pre
        style={{
          background: "#1e1e2e",
          color: "#cdd6f4",
          padding: 16,
          borderRadius: 8,
          overflow: "auto",
          fontSize: 14,
          margin: 0,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {sql}
      </pre>
    </div>
  );
}

function TablesSection({ tables }: { tables: TableRecord[] }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <strong>Tables referenced:</strong>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
        {tables.map((t) => (
          <span
            key={t.id}
            style={{
              display: "inline-block",
              padding: "2px 10px",
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: 12,
              fontSize: 13,
            }}
          >
            {t.dataset}.{t.table_name}
          </span>
        ))}
      </div>
    </div>
  );
}
