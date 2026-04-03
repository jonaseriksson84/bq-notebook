import type Database from "better-sqlite3";
import { getDb } from "./index";

export interface Query {
  id: number;
  title: string;
  sql: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CreateQueryInput {
  title: string;
  sql: string;
  description?: string;
}

export function createQuery(
  input: CreateQueryInput,
  db: Database.Database = getDb()
): Query {
  const stmt = db.prepare(
    `INSERT INTO queries (title, sql, description) VALUES (?, ?, ?) RETURNING *`
  );
  return stmt.get(input.title, input.sql, input.description ?? "") as Query;
}

export function getQueryById(
  id: number,
  db: Database.Database = getDb()
): Query | undefined {
  const stmt = db.prepare("SELECT * FROM queries WHERE id = ?");
  return stmt.get(id) as Query | undefined;
}
