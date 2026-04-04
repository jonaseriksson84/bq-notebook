import type Database from "better-sqlite3";
import { getDb } from "./index";
import { extractTables } from "./tableExtractor";

export interface TableRecord {
  id: number;
  dataset: string;
  table_name: string;
}

export function syncTablesForQuery(
  queryId: number,
  sql: string,
  db: Database.Database = getDb()
): void {
  const refs = extractTables(sql);

  // Clear existing links
  db.prepare("DELETE FROM query_tables WHERE query_id = ?").run(queryId);

  if (refs.length === 0) return;

  const upsertTable = db.prepare(
    "INSERT INTO tables (dataset, table_name) VALUES (?, ?) ON CONFLICT(dataset, table_name) DO UPDATE SET dataset = dataset RETURNING id"
  );
  const linkTable = db.prepare(
    "INSERT OR IGNORE INTO query_tables (query_id, table_id) VALUES (?, ?)"
  );

  for (const ref of refs) {
    const row = upsertTable.get(ref.dataset, ref.tableName) as { id: number };
    linkTable.run(queryId, row.id);
  }
}

export function getTablesForQuery(
  queryId: number,
  db: Database.Database = getDb()
): TableRecord[] {
  return db
    .prepare(
      `SELECT t.* FROM tables t
       JOIN query_tables qt ON t.id = qt.table_id
       WHERE qt.query_id = ?
       ORDER BY t.dataset, t.table_name`
    )
    .all(queryId) as TableRecord[];
}

export function listAllTables(
  db: Database.Database = getDb()
): TableRecord[] {
  return db
    .prepare("SELECT * FROM tables ORDER BY dataset, table_name")
    .all() as TableRecord[];
}
