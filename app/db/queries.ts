import type Database from "better-sqlite3";
import { getDb } from "./index";
import { syncTablesForQuery } from "./tables";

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
  const query = stmt.get(input.title, input.sql, input.description ?? "") as Query;
  syncTablesForQuery(query.id, query.sql, db);
  return query;
}

export interface UpdateQueryInput {
  id: number;
  title: string;
  sql: string;
  description?: string;
}

export function updateQuery(
  input: UpdateQueryInput,
  db: Database.Database = getDb()
): Query {
  const stmt = db.prepare(
    `UPDATE queries SET title = ?, sql = ?, description = ?, updated_at = datetime('now') WHERE id = ? RETURNING *`
  );
  const result = stmt.get(input.title, input.sql, input.description ?? "", input.id) as Query | undefined;
  if (!result) {
    throw new Error(`Query ${input.id} not found`);
  }
  syncTablesForQuery(result.id, result.sql, db);
  return result;
}

export const QUERY_STATUSES = ["draft", "working", "deprecated"] as const;
export type QueryStatus = (typeof QUERY_STATUSES)[number];

export function updateQueryStatus(
  id: number,
  status: QueryStatus,
  db: Database.Database = getDb()
): Query {
  const stmt = db.prepare(
    `UPDATE queries SET status = ?, updated_at = datetime('now') WHERE id = ? RETURNING *`
  );
  const result = stmt.get(status, id) as Query | undefined;
  if (!result) {
    throw new Error(`Query ${id} not found`);
  }
  return result;
}

export const PAGE_SIZE = 50;

export interface SearchFilters {
  keyword?: string;
  tagId?: number;
  status?: QueryStatus;
  tableId?: number;
  page?: number;
}

export function searchQueries(
  filters: SearchFilters | string,
  db: Database.Database = getDb()
): Query[] {
  // Support simple string for backward compat
  const { keyword = "", tagId, status, tableId, page = 0 } =
    typeof filters === "string" ? { keyword: filters } : filters;

  const conditions: string[] = [];
  const params: (string | number)[] = [];
  let baseQuery: string;

  if (keyword.trim()) {
    baseQuery = `SELECT DISTINCT q.* FROM queries q
      JOIN queries_fts fts ON q.id = fts.rowid`;
    conditions.push("queries_fts MATCH ?");
    params.push(keyword);
  } else {
    baseQuery = "SELECT DISTINCT q.* FROM queries q";
  }

  if (tagId !== undefined) {
    baseQuery += " JOIN query_tags qt ON q.id = qt.query_id";
    conditions.push("qt.tag_id = ?");
    params.push(tagId);
  }

  if (tableId !== undefined) {
    baseQuery += " JOIN query_tables qtbl ON q.id = qtbl.query_id";
    conditions.push("qtbl.table_id = ?");
    params.push(tableId);
  }

  if (status !== undefined) {
    conditions.push("q.status = ?");
    params.push(status);
  }

  const where = conditions.length > 0 ? " WHERE " + conditions.join(" AND ") : "";
  const orderBy = keyword.trim() ? " ORDER BY rank" : " ORDER BY q.updated_at DESC";
  const limit = ` LIMIT ? OFFSET ?`;
  params.push(PAGE_SIZE, page * PAGE_SIZE);

  return db.prepare(baseQuery + where + orderBy + limit).all(...params) as Query[];
}

export function getQueryById(
  id: number,
  db: Database.Database = getDb()
): Query | undefined {
  const stmt = db.prepare("SELECT * FROM queries WHERE id = ?");
  return stmt.get(id) as Query | undefined;
}
