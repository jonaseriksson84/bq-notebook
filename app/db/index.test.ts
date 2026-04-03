import { describe, it, expect, afterEach } from "vitest";
import { openDb } from "./index";
import { unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type Database from "better-sqlite3";

function createTestDb(): { db: Database.Database; path: string } {
  const path = join(tmpdir(), `bq-notebook-test-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
  const db = openDb(path);
  return { db, path };
}

function cleanup(db: Database.Database, path: string) {
  db.close();
  try { unlinkSync(path); } catch {}
  try { unlinkSync(path + "-wal"); } catch {}
  try { unlinkSync(path + "-shm"); } catch {}
}

describe("Database initialization", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => {
    if (db) cleanup(db, dbPath);
  });

  it("creates all expected tables", () => {
    ({ db, path: dbPath } = createTestDb());

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    const tableNames = tables.map((t) => t.name);

    expect(tableNames).toContain("queries");
    expect(tableNames).toContain("tags");
    expect(tableNames).toContain("query_tags");
    expect(tableNames).toContain("tables");
    expect(tableNames).toContain("query_tables");
    expect(tableNames).toContain("notes");
    expect(tableNames).toContain("snippets");
    expect(tableNames).toContain("queries_fts");
  });

  it("enables WAL mode", () => {
    ({ db, path: dbPath } = createTestDb());

    const result = db.pragma("journal_mode", { simple: true });
    expect(result).toBe("wal");
  });

  it("is idempotent (safe to run multiple times)", () => {
    ({ db, path: dbPath } = createTestDb());
    db.close();

    // Open same DB again — should not throw
    db = openDb(dbPath);

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    expect(tables.map((t) => t.name)).toContain("queries");
  });

  it("creates the DB directory if it does not exist", () => {
    const path = join(tmpdir(), `bq-nb-nested-${Date.now()}`, "sub", "data.db");
    db = openDb(path);
    dbPath = path;

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    expect(tables.map((t) => t.name)).toContain("queries");
  });

  it("has FTS5 triggers for insert, update, and delete", () => {
    ({ db, path: dbPath } = createTestDb());

    const triggers = db
      .prepare("SELECT name FROM sqlite_master WHERE type='trigger' ORDER BY name")
      .all() as { name: string }[];
    const triggerNames = triggers.map((t) => t.name);

    expect(triggerNames).toContain("queries_ai");
    expect(triggerNames).toContain("queries_ad");
    expect(triggerNames).toContain("queries_au");
  });

  it("queries table has correct columns", () => {
    ({ db, path: dbPath } = createTestDb());

    const columns = db.pragma("table_info(queries)") as { name: string }[];
    const colNames = columns.map((c) => c.name);

    expect(colNames).toEqual(
      expect.arrayContaining(["id", "title", "sql", "description", "status", "created_at", "updated_at"])
    );
  });

  it("FTS5 sync works on insert", () => {
    ({ db, path: dbPath } = createTestDb());

    db.prepare("INSERT INTO queries (title, sql, description) VALUES (?, ?, ?)").run(
      "test query", "SELECT 1", "a test"
    );

    const results = db
      .prepare("SELECT * FROM queries_fts WHERE queries_fts MATCH ?")
      .all("test") as { title: string }[];

    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("test query");
  });

  it("FTS5 sync works on update", () => {
    ({ db, path: dbPath } = createTestDb());

    db.prepare("INSERT INTO queries (title, sql, description) VALUES (?, ?, ?)").run(
      "original title", "SELECT 1", "desc"
    );
    db.prepare("UPDATE queries SET title = ? WHERE id = 1").run("updated title");

    const oldResults = db
      .prepare("SELECT * FROM queries_fts WHERE queries_fts MATCH ?")
      .all("original") as any[];
    expect(oldResults).toHaveLength(0);

    const newResults = db
      .prepare("SELECT * FROM queries_fts WHERE queries_fts MATCH ?")
      .all("updated") as any[];
    expect(newResults).toHaveLength(1);
  });

  it("FTS5 sync works on delete", () => {
    ({ db, path: dbPath } = createTestDb());

    db.prepare("INSERT INTO queries (title, sql, description) VALUES (?, ?, ?)").run(
      "deleteme", "SELECT 1", "desc"
    );
    db.prepare("DELETE FROM queries WHERE id = 1").run();

    const results = db
      .prepare("SELECT * FROM queries_fts WHERE queries_fts MATCH ?")
      .all("deleteme") as any[];
    expect(results).toHaveLength(0);
  });
});
