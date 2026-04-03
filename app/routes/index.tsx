import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { createQueryFn } from "../server/queries";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <h1>BQ Notebook</h1>
      <p>Your personal BigQuery query library.</p>
      <CreateQueryForm />
    </div>
  );
}

function CreateQueryForm() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [sql, setSql] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sql.trim()) return;
    setSubmitting(true);
    try {
      const query = await createQueryFn({
        data: { title: title.trim(), sql: sql.trim(), description: description.trim() },
      });
      navigate({ to: "/query/$id", params: { id: String(query.id) } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Save a Query</h2>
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
        <label
          htmlFor="description"
          style={{ display: "block", marginBottom: 4 }}
        >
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
        {submitting ? "Saving..." : "Save Query"}
      </button>
    </form>
  );
}
