import { createFileRoute, useRouter } from "@tanstack/react-router";
import { listSnippetsFn, createSnippetFn, updateSnippetFn, deleteSnippetFn } from "../server/snippets";
import { highlightSqlFn } from "../server/highlight";
import { useState } from "react";
import type { Snippet } from "../db/snippets";

export const Route = createFileRoute("/snippets")({
  loader: async () => {
    const snippets = await listSnippetsFn();
    const highlighted = await Promise.all(
      snippets.map((s) => highlightSqlFn({ data: { code: s.sql_fragment } }))
    );
    return { snippets, highlighted };
  },
  component: SnippetsPage,
});

function SnippetsPage() {
  const { snippets, highlighted } = Route.useLoaderData();
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Snippets</h1>
        <a href="/" style={{ textDecoration: "none" }}>&larr; Back to search</a>
      </div>

      {!showForm && editingId === null && (
        <button
          onClick={() => setShowForm(true)}
          style={{ padding: "8px 16px", cursor: "pointer", marginBottom: 16 }}
        >
          New Snippet
        </button>
      )}

      {showForm && (
        <SnippetForm
          onSubmit={async (values) => {
            await createSnippetFn({ data: values });
            setShowForm(false);
            router.invalidate();
          }}
          onCancel={() => setShowForm(false)}
          submitLabel="Create Snippet"
        />
      )}

      {snippets.length === 0 && !showForm && (
        <p style={{ color: "#888", fontStyle: "italic" }}>No snippets yet.</p>
      )}

      {snippets.map((snippet, i) => (
        <SnippetCard
          key={snippet.id}
          snippet={snippet}
          highlightedHtml={highlighted[i]}
          isEditing={editingId === snippet.id}
          onEdit={() => setEditingId(snippet.id)}
          onCancelEdit={() => setEditingId(null)}
          onUpdated={() => { setEditingId(null); router.invalidate(); }}
          onDeleted={() => router.invalidate()}
        />
      ))}
    </div>
  );
}

function SnippetForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initialValues?: { title: string; sql_fragment: string; description: string };
  onSubmit: (values: { title: string; sql_fragment: string; description: string }) => Promise<void>;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [sqlFragment, setSqlFragment] = useState(initialValues?.sql_fragment ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !sqlFragment.trim()) return;
    setSubmitting(true);
    await onSubmit({ title: title.trim(), sql_fragment: sqlFragment.trim(), description: description.trim() });
    setSubmitting(false);
  };

  return (
    <div style={{ marginBottom: 24, padding: 16, border: "1px solid #e0e0e0", borderRadius: 8, background: "#f8f9fa" }}>
      <div style={{ marginBottom: 8 }}>
        <label style={{ display: "block", fontWeight: "bold", marginBottom: 4 }}>Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4, boxSizing: "border-box" }}
        />
      </div>
      <div style={{ marginBottom: 8 }}>
        <label style={{ display: "block", fontWeight: "bold", marginBottom: 4 }}>SQL Fragment</label>
        <textarea
          value={sqlFragment}
          onChange={(e) => setSqlFragment(e.target.value)}
          rows={4}
          style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4, fontFamily: "monospace", boxSizing: "border-box" }}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ display: "block", fontWeight: "bold", marginBottom: 4 }}>Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 4, boxSizing: "border-box" }}
        />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={handleSubmit}
          disabled={!title.trim() || !sqlFragment.trim() || submitting}
          style={{ padding: "8px 16px", cursor: title.trim() && sqlFragment.trim() && !submitting ? "pointer" : "default" }}
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <button onClick={onCancel} style={{ padding: "8px 16px", cursor: "pointer" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function SnippetCard({
  snippet,
  highlightedHtml,
  isEditing,
  onEdit,
  onCancelEdit,
  onUpdated,
  onDeleted,
}: {
  snippet: Snippet;
  highlightedHtml: string;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(snippet.sql_fragment);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isEditing) {
    return (
      <SnippetForm
        initialValues={{ title: snippet.title, sql_fragment: snippet.sql_fragment, description: snippet.description }}
        onSubmit={async (values) => {
          await updateSnippetFn({ data: { id: snippet.id, ...values } });
          onUpdated();
        }}
        onCancel={onCancelEdit}
        submitLabel="Update Snippet"
      />
    );
  }

  return (
    <div style={{ marginBottom: 16, padding: 16, border: "1px solid #e0e0e0", borderRadius: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <h3 style={{ margin: 0 }}>{snippet.title}</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onEdit} style={{ padding: "4px 12px", cursor: "pointer" }}>Edit</button>
          <button
            onClick={async () => {
              await deleteSnippetFn({ data: { id: snippet.id } });
              onDeleted();
            }}
            style={{ padding: "4px 12px", cursor: "pointer", color: "#c00" }}
          >
            Delete
          </button>
        </div>
      </div>
      {snippet.description && (
        <p style={{ color: "#444", margin: "8px 0" }}>{snippet.description}</p>
      )}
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
    </div>
  );
}
