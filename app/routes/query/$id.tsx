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
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent } from "../../components/ui/card";
import { Textarea } from "../../components/ui/textarea";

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
    <div className="max-w-3xl mx-auto px-4 py-6">
      <a href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
        &larr; Back to search
      </a>
      <h1 className="text-2xl font-bold mt-4 mb-2">{query.title}</h1>
      <div className="flex items-center gap-3 mb-4 text-sm text-muted-foreground">
        <select
          value={query.status}
          onChange={async (e) => {
            try {
              await updateQueryStatusFn({
                data: { id: query.id, status: e.target.value as "draft" | "working" | "deprecated" },
              });
              router.invalidate();
            } catch (err) {
              console.error(err);
              alert("Failed to update status. Please try again.");
            }
          }}
          className="h-8 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="draft">draft</option>
          <option value="working">working</option>
          <option value="deprecated">deprecated</option>
        </select>
        <span>&middot;</span>
        <span>Created {query.created_at}</span>
        <span>&middot;</span>
        <span>Updated {query.updated_at}</span>
      </div>
      {query.description && (
        <p className="text-muted-foreground mb-4">{query.description}</p>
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

      <div className="mt-6">
        {editing ? (
          <Card>
            <CardContent className="pt-6">
              <h2 className="text-lg font-semibold mb-4">Edit Query</h2>
              <QueryForm
                initialValues={{
                  title: query.title,
                  sql: query.sql,
                  description: query.description,
                }}
                submitLabel="Update Query"
                onSubmit={async (values) => {
                  try {
                    await updateQueryFn({ data: { id: query.id, ...values } });
                    setEditing(false);
                    router.invalidate();
                  } catch (err) {
                    console.error(err);
                    alert("Failed to update query. Please try again.");
                  }
                }}
              />
              <Button variant="outline" className="mt-2" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Button variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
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
    try {
      const tag = await createTagFn({ data: { name: newTagName.trim() } });
      await attachTagFn({ data: { queryId, tagId: tag.id } });
      setNewTagName("");
      onChanged();
    } catch (err) {
      console.error(err);
      alert("Failed to create tag. Please try again.");
    }
  };

  return (
    <div className="mb-4">
      <div className="flex gap-1.5 flex-wrap mb-2">
        {queryTags.map((tag) => (
          <Badge key={tag.id} variant="tag" className="gap-1 pr-1.5">
            {tag.name}
            <button
              onClick={async () => {
                try {
                  await detachTagFn({ data: { queryId, tagId: tag.id } });
                  onChanged();
                } catch (err) {
                  console.error(err);
                  alert("Failed to remove tag. Please try again.");
                }
              }}
              className="ml-1 hover:text-foreground transition-colors"
            >
              &times;
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex gap-2">
        {availableTags.length > 0 && (
          <select
            onChange={async (e) => {
              const tagId = Number(e.target.value);
              if (tagId) {
                try {
                  await attachTagFn({ data: { queryId, tagId } });
                  onChanged();
                } catch (err) {
                  console.error(err);
                  alert("Failed to attach tag. Please try again.");
                }
              }
            }}
            defaultValue=""
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="" disabled>Add existing tag...</option>
            {availableTags.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        )}
        <Input
          type="text"
          placeholder="New tag..."
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleCreateAndAttach())}
          className="w-32 h-9"
        />
        <Button variant="outline" size="sm" onClick={handleCreateAndAttach}>+</Button>
      </div>
    </div>
  );
}

function SqlBlock({ sql, highlightedHtml }: { sql: string; highlightedHtml: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative">
      <Button
        variant="secondary"
        size="sm"
        className="absolute top-2 right-2 z-10"
        onClick={handleCopy}
      >
        {copied ? "Copied!" : "Copy"}
      </Button>
      <div
        dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        className="p-4 rounded-lg overflow-auto text-sm bg-[#1e1e2e]"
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
    try {
      await appendNoteFn({ data: { queryId, body: body.trim() } });
      setBody("");
      onChanged();
    } catch (err) {
      console.error(err);
      alert("Failed to add note. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-6">
      <h3 className="text-lg font-semibold mb-3">Notes</h3>
      {notes.length === 0 && (
        <p className="text-sm text-muted-foreground italic">No notes yet.</p>
      )}
      <div className="space-y-2">
        {notes.map((note) => (
          <div key={note.id} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
            <div className="flex justify-between items-start">
              <span className="whitespace-pre-wrap flex-1">{note.body}</span>
              <button
                onClick={async () => {
                  try {
                    await deleteNoteFn({ data: { id: note.id } });
                    onChanged();
                  } catch (err) {
                    console.error(err);
                    alert("Failed to delete note. Please try again.");
                  }
                }}
                className="ml-2 text-muted-foreground hover:text-foreground shrink-0"
              >
                &times;
              </button>
            </div>
            <div className="text-xs text-muted-foreground mt-1">{note.created_at}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-2 mt-3">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a note..."
          rows={2}
          className="flex-1"
        />
        <Button
          onClick={handleAppend}
          disabled={!body.trim() || submitting}
          className="self-end"
        >
          {submitting ? "Adding..." : "Add Note"}
        </Button>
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
    <Card className="mt-6">
      <CardContent className="pt-6">
        <h3 className="text-lg font-semibold mb-4">Template Parameters</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Values are injected directly into SQL. Do not use untrusted input.
        </p>
        <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 items-center mb-4">
          {placeholders.map((name) => (
            <label key={name} className="contents">
              <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{`{{ ${name} }}`}</code>
              <Input
                type="text"
                value={values[name] || ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [name]: e.target.value }))}
                placeholder={name}
                className="h-9"
              />
            </label>
          ))}
        </div>
        <h4 className="text-sm font-medium mb-2">Resolved SQL</h4>
        <ResolvedSqlBlock sql={resolvedSql} copyEnabled={allFilled} />
      </CardContent>
    </Card>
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
    <div className="relative">
      <Button
        variant="secondary"
        size="sm"
        className="absolute top-2 right-2 z-10"
        onClick={handleCopy}
        disabled={!copyEnabled}
      >
        {copied ? "Copied!" : "Copy"}
      </Button>
      <pre className="bg-[#1e1e2e] text-[#cdd6f4] p-4 rounded-lg overflow-auto text-sm whitespace-pre-wrap break-words">
        {sql}
      </pre>
    </div>
  );
}

function TablesSection({ tables }: { tables: TableRecord[] }) {
  return (
    <div className="mb-4">
      <span className="text-sm font-medium">Tables referenced:</span>
      <div className="flex gap-1.5 flex-wrap mt-1.5">
        {tables.map((t) => (
          <Badge key={t.id} variant="table">
            {t.dataset}.{t.table_name}
          </Badge>
        ))}
      </div>
    </div>
  );
}
