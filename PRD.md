# BQ Notebook — PRD

## Problem Statement

A developer working extensively with BigQuery accumulates a large personal library of SQL queries across multiple datasets, campaigns, and projects. These queries live scattered across tabs, docs, and memory — making them hard to find, reuse, and track. There is no single searchable, tagged, annotated source of truth for personal query knowledge.

## Solution

A local web app (localhost:3000) for saving, searching, and reusing BigQuery SQL queries, backed by SQLite. The app provides full-text search as the primary navigation method, tagging and table annotation for organization, parameterized template filling for reuse, and append-only execution notes for lightweight changelogs. A separate snippets library stores reusable SQL fragments.

## User Stories

1. As a developer, I want to save a query with a title, SQL, description, and status, so that I can build a personal query library over time.
2. As a developer, I want to paste SQL into a form and have it saved immediately, so that capturing queries is low-friction.
3. As a developer, I want to search my query library by keyword, so that I can quickly find queries I've written before.
4. As a developer, I want full-text search across query titles, descriptions, and SQL content, so that I can find queries even when I only remember a fragment.
5. As a developer, I want search results ranked by relevance, so that the most useful matches appear first.
6. As a developer, I want to tag queries with arbitrary labels (e.g. `email-campaigns`, `cohorts`, `arc-raiders`), so that I can group related queries.
7. As a developer, I want to filter search results by tag, so that I can narrow results to a specific project or domain.
8. As a developer, I want to filter search results by status (`working`, `draft`, `deprecated`), so that I can focus on active queries or find old ones.
9. As a developer, I want table references auto-extracted from my SQL on save, so that I know which BQ tables a query touches without manual entry.
10. As a developer, I want to filter queries by which BigQuery table or dataset they reference, so that I can find all queries touching a specific table.
11. As a developer, I want to set a query's status to `draft`, `working`, or `deprecated`, so that I can track the lifecycle of my queries.
12. As a developer, I want the default status for new queries to be `draft`, so that I don't have to set it manually every time.
13. As a developer, I want to freely change a query's status at any time without restrictions, so that I have full control.
14. As a developer, I want deprecated queries to still appear in search results but visually de-emphasized, so that I know they exist but aren't current.
15. As a developer, I want to write queries with `{{ placeholder }}` template variables, so that I can create reusable parameterized queries.
16. As a developer, I want a form that shows one input per unique placeholder when I view a templated query, so that I can fill in values interactively.
17. As a developer, I want to see the resolved SQL after filling in placeholders, so that I can verify the output before copying.
18. As a developer, I want to copy any query's SQL to my clipboard with one click, so that I can quickly paste it into BigQuery.
19. As a developer, I want to copy the resolved (filled-in) SQL from a template, so that I can use parameterized queries without manual find-and-replace.
20. As a developer, I want syntax-highlighted SQL display, so that queries are easy to read.
21. As a developer, I want to append freeform execution notes to a query, so that I can record what ran, what broke, and what I discovered.
22. As a developer, I want notes displayed in chronological order, so that I can see the history of a query's usage.
23. As a developer, I want to delete a note if I added it by mistake, so that I can correct errors without editing.
24. As a developer, I want to store reusable SQL fragments as snippets, so that I can reuse common patterns (date filters, joins, CTEs) without duplicating them.
25. As a developer, I want snippets to be a separate searchable library from full queries, so that they don't clutter my query search results.
26. As a developer, I want to copy a snippet's SQL to clipboard, so that I can paste it into a query I'm writing.
27. As a developer, I want to edit a query's title, SQL, description, and tags after creation, so that I can keep my library up to date.
28. As a developer, I want the app to start with a single `bun dev` command, so that there's no friction in using it.
29. As a developer, I want my data stored in a plain SQLite file at `~/.bq-notebook/data.db`, so that it's durable, portable, and accessible to future CLI tools.

## Implementation Decisions

### Stack
- **TanStack Start** as the framework, running on **Bun**
- **TanStack Query** for client-side data fetching and caching
- **bun:sqlite** (Bun's built-in SQLite) for database access in server functions
- **TypeScript** throughout
- **Tailwind CSS** + **shadcn/ui** for styling and components
- **Shiki** for read-only SQL syntax highlighting
- Plain `<textarea>` for SQL input (no rich editor)

### Database
- SQLite file at `~/.bq-notebook/data.db`, created on first run
- WAL mode enabled for better read concurrency
- FTS5 virtual table indexing query title, description, and SQL for full-text search
- Schema:
  - `queries` (id, title, sql, description, status, created_at, updated_at)
  - `tags` (id, name)
  - `query_tags` (query_id, tag_id)
  - `tables` (id, dataset, table_name)
  - `query_tables` (query_id, table_id)
  - `notes` (id, query_id, body, created_at)
  - `snippets` (id, title, sql_fragment, description)
  - `queries_fts` (FTS5 virtual table mirroring queries)

### Architecture — Modules

**1. Database Layer** — Encapsulates all SQL behind typed function signatures. Manages schema initialization, connection, and all CRUD operations. Deep module: lots of functionality behind a simple interface.

**2. Table Extractor** — Regex-based parser extracting `project.dataset.table` and `dataset.table` references from SQL strings. Pure function, tested in isolation. Handles backtick-quoted identifiers, FROM/JOIN clauses. Does not attempt full SQL parsing.

**3. Template Engine** — Detects `{{ placeholder }}` variables in SQL, extracts unique placeholder names, resolves them with provided values. Pure function, tested in isolation.

**4a. Query API** — Server functions for create, update, get query. Triggers table extraction on save/update.

**4b. Search API** — Server function for FTS5 keyword search with optional tag, status, and table filters.

**4c. Tags API** — Server functions for creating tags, listing tags, attaching/detaching tags from queries.

**4d. Notes API** — Server functions for appending a note to a query, deleting a note, listing notes for a query.

**4e. Snippets API** — Server functions for create, update, delete, list snippets.

**5a. Search Page** (`/`) — Search bar, filter controls (tag, status, table dropdowns), ranked results list.

**5b. Query Detail Page** (`/query/:id`) — SQL display with Shiki, metadata, status selector, tag management, table annotations.

**5c. Template Fill UI** — Placeholder detection, input form per variable, resolved SQL preview with copy button.

**5d. Notes Panel** — Chronological note list on query detail page, append form, delete button per note.

**5e. Snippets Page** (`/snippets`) — Snippet list, create/edit form, syntax-highlighted SQL display.

**5f. Shared Components** — Syntax-highlighted SQL block, copy-to-clipboard button, tag pills, status badge.

### Key Decisions
- Table extraction runs on save, not on read
- Template placeholders have no persistence or presets — just a stateless fill form
- Notes are append-only with delete (no edit)
- Status transitions are unrestricted; default is `draft`
- Deprecated queries appear in search but are visually de-emphasized
- Snippets are fully separate from queries (no tags, no table extraction, no notes)
- Three routes: `/`, `/query/:id`, `/snippets`

## Testing Decisions

Good tests verify external behavior, not implementation details. Test inputs and outputs through public interfaces. Avoid testing internal state or mocking internals.

**All modules will be tested:**

- **Database Layer** — Test schema initialization, CRUD operations, FTS5 search correctness and ranking, filter combinations, edge cases (empty DB, duplicate tags, etc.)
- **Table Extractor** — Test against a variety of SQL patterns: simple FROM, JOINs, backtick-quoted identifiers, CTEs, subqueries, multi-dataset queries, edge cases (no tables, comments containing table-like strings)
- **Template Engine** — Test placeholder extraction (unique, duplicates, none), template filling (all filled, partial, empty values, nested braces)
- **Query API** — Test create/update triggers table extraction, returns expected shapes
- **Search API** — Test keyword search ranking, filter combinations, empty results
- **Tags API** — Test create, list, attach/detach, orphan cleanup
- **Notes API** — Test append, delete, ordering, delete non-existent
- **Snippets API** — Test CRUD operations
- **UI Components** — Test shared components render correctly, copy-to-clipboard works, template fill form generates correct resolved SQL
- **UI Pages** — Test search page renders results, query detail page displays all sections, snippets page lists and creates

Testing framework: Vitest (works well with Bun and TanStack).

## Out of Scope

- **CLI tool** (`bq-nb`) — deferred to v1.5
- **Bulk import** from existing query files or collections
- **Claude/AI integration** — query explanation, bug finding, generation from description
- **Semantic search** over query library
- **MCP server wrapper**
- **Multi-user support** — this is a single-developer local tool
- **Template placeholder presets or saved fills**
- **Rich SQL editor** (CodeMirror or similar) — plain textarea for input is sufficient
- **Query versioning or diff tracking**
- **Authentication or access control**

## Further Notes

- The DB is stored at `~/.bq-notebook/data.db` specifically to support the future v1.5 CLI tool reading the same file. WAL mode ensures concurrent reads won't conflict.
- The table extractor regex should cover the most common BQ patterns (`FROM dataset.table`, `` FROM `project.dataset.table` ``, JOIN clauses) but does not need to handle every edge case. It can be improved incrementally.
- shadcn/ui components are copy-pasted into the project (not an npm dependency), so they can be freely modified.
- The FTS5 virtual table needs triggers or application-level sync to stay in sync with the `queries` table on insert/update/delete.
