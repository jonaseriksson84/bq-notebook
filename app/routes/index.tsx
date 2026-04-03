import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <div>
      <h1>BQ Notebook</h1>
      <p>Your personal BigQuery query library.</p>
    </div>
  );
}
