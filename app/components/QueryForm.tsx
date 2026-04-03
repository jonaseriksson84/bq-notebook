import { useState } from "react";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sql.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        sql: sql.trim(),
        description: description.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="title" style={{ display: "block", marginBottom: 4 }}>
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{ width: "100%", padding: 8, boxSizing: "border-box" }}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="sql" style={{ display: "block", marginBottom: 4 }}>
          SQL
        </label>
        <textarea
          id="sql"
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          required
          rows={10}
          style={{
            width: "100%",
            padding: 8,
            fontFamily: "monospace",
            boxSizing: "border-box",
          }}
        />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="description" style={{ display: "block", marginBottom: 4 }}>
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          style={{ width: "100%", padding: 8, boxSizing: "border-box" }}
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        style={{ padding: "8px 24px", cursor: "pointer" }}
      >
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
