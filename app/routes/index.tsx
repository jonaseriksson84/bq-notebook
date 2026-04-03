import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { createQueryFn } from "../server/queries";
import { QueryForm } from "../components/QueryForm";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 20 }}>
      <h1>BQ Notebook</h1>
      <p>Your personal BigQuery query library.</p>
      <h2>Save a Query</h2>
      <QueryForm
        submitLabel="Save Query"
        onSubmit={async (values) => {
          const query = await createQueryFn({ data: values });
          navigate({ to: "/query/$id", params: { id: String(query.id) } });
        }}
      />
    </div>
  );
}
