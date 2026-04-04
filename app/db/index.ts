import Database from "better-sqlite3";
import { mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";

const DEFAULT_DB_PATH = `${process.env.HOME}/.bq-notebook/data.db`;

let _db: Database.Database | null = null;

export function getDb(dbPath: string = DEFAULT_DB_PATH): Database.Database {
  if (_db) return _db;
  _db = openDb(dbPath);
  return _db;
}

export function openDb(dbPath: string): Database.Database {
  const dir = dirname(dbPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  initSchema(db);
  return db;
}

export function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS queries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      sql TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS query_tags (
      query_id INTEGER NOT NULL REFERENCES queries(id) ON DELETE CASCADE,
      tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (query_id, tag_id)
    );

    CREATE TABLE IF NOT EXISTS tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dataset TEXT NOT NULL,
      table_name TEXT NOT NULL,
      UNIQUE(dataset, table_name)
    );

    CREATE TABLE IF NOT EXISTS query_tables (
      query_id INTEGER NOT NULL REFERENCES queries(id) ON DELETE CASCADE,
      table_id INTEGER NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
      PRIMARY KEY (query_id, table_id)
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query_id INTEGER NOT NULL REFERENCES queries(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS snippets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      sql_fragment TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS queries_fts USING fts5(
      title,
      description,
      sql,
      content='queries',
      content_rowid='id'
    );

    -- Indexes for common queries
    CREATE INDEX IF NOT EXISTS idx_queries_status ON queries(status);
    CREATE INDEX IF NOT EXISTS idx_query_tags_tag_id ON query_tags(tag_id);
    CREATE INDEX IF NOT EXISTS idx_query_tables_table_id ON query_tables(table_id);
    CREATE INDEX IF NOT EXISTS idx_notes_query_id ON notes(query_id);

    -- Triggers to keep FTS5 in sync
    CREATE TRIGGER IF NOT EXISTS queries_ai AFTER INSERT ON queries BEGIN
      INSERT INTO queries_fts(rowid, title, description, sql)
      VALUES (new.id, new.title, new.description, new.sql);
    END;

    CREATE TRIGGER IF NOT EXISTS queries_ad AFTER DELETE ON queries BEGIN
      INSERT INTO queries_fts(queries_fts, rowid, title, description, sql)
      VALUES ('delete', old.id, old.title, old.description, old.sql);
    END;

    CREATE TRIGGER IF NOT EXISTS queries_au AFTER UPDATE ON queries BEGIN
      INSERT INTO queries_fts(queries_fts, rowid, title, description, sql)
      VALUES ('delete', old.id, old.title, old.description, old.sql);
      INSERT INTO queries_fts(rowid, title, description, sql)
      VALUES (new.id, new.title, new.description, new.sql);
    END;
  `);
}

export function resetDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
