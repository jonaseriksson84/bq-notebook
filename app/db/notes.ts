import type Database from "better-sqlite3";
import { getDb } from "./index";

export interface Note {
  id: number;
  query_id: number;
  body: string;
  created_at: string;
}

export function appendNote(
  queryId: number,
  body: string,
  db: Database.Database = getDb()
): Note {
  return db.prepare(
    "INSERT INTO notes (query_id, body) VALUES (?, ?) RETURNING *"
  ).get(queryId, body) as Note;
}

export function deleteNote(
  id: number,
  db: Database.Database = getDb()
): void {
  db.prepare("DELETE FROM notes WHERE id = ?").run(id);
}

export function listNotesForQuery(
  queryId: number,
  db: Database.Database = getDb()
): Note[] {
  return db.prepare(
    "SELECT * FROM notes WHERE query_id = ? ORDER BY created_at ASC, id ASC"
  ).all(queryId) as Note[];
}
