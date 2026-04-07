# BQ Notebook

A local web app for developers who accumulate BigQuery SQL queries across tabs, docs, and memory. Save, search, tag, and reuse your queries from a single organized library.

## Features

- **Full-text search** across query titles, descriptions, and SQL content
- **Tags and status tracking** — label queries as `draft`, `working`, or `deprecated`
- **Table references** — SQL is parsed on save to track which BigQuery tables each query touches
- **Template parameters** — define `{{ placeholder }}` variables in SQL, fill them interactively, and copy the resolved query
- **Execution notes** — append timestamped notes to any query (lightweight changelog)
- **Snippets library** — a separate store for reusable SQL fragments (CTEs, date filters, etc.)
- **Syntax highlighting** throughout, dark/light theme toggle

## Stack

- [TanStack Start](https://tanstack.com/start) — full-stack React framework
- [TanStack Router](https://tanstack.com/router) — file-based routing
- [SQLite](https://www.sqlite.org/) via `better-sqlite3` — local database with FTS5 full-text search
- [Shiki](https://shiki.style/) — SQL syntax highlighting
- [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) — UI components

## Getting Started

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`. The database is created automatically at `~/.bq-notebook/data.db` on first launch.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Preview production build |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run test` | Run tests |

## Project Structure

```
app/
├── components/       # Shared UI components
├── db/               # Database layer — pure functions, unit tested
├── server/           # TanStack Start server functions (RPC endpoints)
├── routes/           # File-based routes
│   ├── index.tsx     # Search and query list
│   ├── query/$id.tsx # Query detail, notes, tags, templates
│   └── snippets.tsx  # Snippets library
└── styles.css
```

## Template Parameters

Wrap any identifier in double curly braces to make it a template parameter:

```sql
SELECT *
FROM `{{ project }}.{{ dataset }}.events`
WHERE DATE(timestamp) = {{ date }}
```

On the query detail page, a form appears to fill each placeholder. The resolved SQL can be copied with one click.
