import { createFileRoute, useRouter } from "@tanstack/react-router";
import { listSnippetsFn, createSnippetFn, updateSnippetFn, deleteSnippetFn } from "../server/snippets";
import { highlightSqlBatchFn } from "../server/highlight";
import { useState } from "react";
import type { Snippet } from "../db/snippets";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent } from "../components/ui/card";

export const Route = createFileRoute("/snippets")({
  loader: async () => {
    const snippets = await listSnippetsFn();
    const highlighted = snippets.length > 0
      ? await highlightSqlBatchFn({ data: { codes: snippets.map((s) => s.sql_fragment) } })
      : [];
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
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Snippets</h1>
        <div className="flex gap-2 items-center">
          <a href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            &larr; Back to search
          </a>
          {!showForm && editingId === null && (
            <Button onClick={() => setShowForm(true)}>New Snippet</Button>
          )}
        </div>
      </div>

      {showForm && (
        <SnippetForm
          onSubmit={async (values) => {
            try {
              await createSnippetFn({ data: values });
              setShowForm(false);
              router.invalidate();
            } catch (err) {
              console.error(err);
              alert("Failed to create snippet. Please try again.");
            }
          }}
          onCancel={() => setShowForm(false)}
          submitLabel="Create Snippet"
        />
      )}

      {snippets.length === 0 && !showForm && (
        <p className="text-muted-foreground italic text-center py-10">No snippets yet.</p>
      )}

      <div className="space-y-4">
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
    <Card className="mb-6">
      <CardContent className="pt-6 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">SQL Fragment</label>
          <Textarea
            value={sqlFragment}
            onChange={(e) => setSqlFragment(e.target.value)}
            rows={4}
            className="font-mono"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSubmit} disabled={!title.trim() || !sqlFragment.trim() || submitting}>
            {submitting ? "Saving..." : submitLabel}
          </Button>
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
        </div>
      </CardContent>
    </Card>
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
          try {
            await updateSnippetFn({ data: { id: snippet.id, ...values } });
            onUpdated();
          } catch (err) {
            console.error(err);
            alert("Failed to update snippet. Please try again.");
          }
        }}
        onCancel={onCancelEdit}
        submitLabel="Update Snippet"
      />
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-semibold">{snippet.title}</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onEdit}>Edit</Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={async () => {
                try {
                  await deleteSnippetFn({ data: { id: snippet.id } });
                  onDeleted();
                } catch (err) {
                  console.error(err);
                  alert("Failed to delete snippet. Please try again.");
                }
              }}
            >
              Delete
            </Button>
          </div>
        </div>
        {snippet.description && (
          <p className="text-sm text-muted-foreground mb-3">{snippet.description}</p>
        )}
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
            className="p-4 rounded-lg overflow-auto text-sm bg-code-bg"
          />
        </div>
      </CardContent>
    </Card>
  );
}
