import type Database from "better-sqlite3";
import { getDb } from "./index";

export interface Snippet {
  id: number;
  title: string;
  sql_fragment: string;
  description: string;
}

export interface CreateSnippetInput {
  title: string;
  sql_fragment: string;
  description: string;
}

export interface UpdateSnippetInput {
  id: number;
  title: string;
  sql_fragment: string;
  description: string;
}

export function createSnippet(
  input: CreateSnippetInput,
  db: Database.Database = getDb()
): Snippet {
  return db.prepare(
    "INSERT INTO snippets (title, sql_fragment, description) VALUES (?, ?, ?) RETURNING *"
  ).get(input.title, input.sql_fragment, input.description) as Snippet;
}

export function updateSnippet(
  input: UpdateSnippetInput,
  db: Database.Database = getDb()
): Snippet {
  const result = db.prepare(
    "UPDATE snippets SET title = ?, sql_fragment = ?, description = ? WHERE id = ? RETURNING *"
  ).get(input.title, input.sql_fragment, input.description, input.id) as Snippet | undefined;
  if (!result) throw new Error(`Snippet ${input.id} not found`);
  return result;
}

export function deleteSnippet(
  id: number,
  db: Database.Database = getDb()
): void {
  db.prepare("DELETE FROM snippets WHERE id = ?").run(id);
}

export function listSnippets(
  db: Database.Database = getDb()
): Snippet[] {
  return db.prepare("SELECT * FROM snippets ORDER BY id DESC").all() as Snippet[];
}
