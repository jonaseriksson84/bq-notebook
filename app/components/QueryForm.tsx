import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export interface QueryFormValues {
  title: string;
  sql: string;
  description: string;
}

interface QueryFormProps {
  initialValues?: QueryFormValues;
  onSubmit: (values: QueryFormValues) => Promise<void>;
  submitLabel: string;
}

export function QueryForm({ initialValues, onSubmit, submitLabel }: QueryFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [sql, setSql] = useState(initialValues?.sql ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sql.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({
        title: title.trim(),
        sql: sql.trim(),
        description: description.trim(),
      });
    } catch (err) {
      console.error(err);
      setError("Failed to save. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="title" className="text-sm font-medium">Title</label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="sql" className="text-sm font-medium">SQL</label>
        <Textarea
          id="sql"
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          required
          rows={10}
          className="font-mono"
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="description" className="text-sm font-medium">Description</label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
