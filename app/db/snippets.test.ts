import { describe, it, expect, afterEach } from "vitest";
import { openDb } from "./index";
import { createSnippet, updateSnippet, deleteSnippet, listSnippets } from "./snippets";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { unlinkSync } from "node:fs";
import type Database from "better-sqlite3";

function createTestDb() {
  const path = join(tmpdir(), `bq-notebook-test-${Date.now()}-${Math.random()}.db`);
  const db = openDb(path);
  return { db, path };
}

function cleanup(db: Database.Database, path: string) {
  db.close();
  try { unlinkSync(path); } catch {}
  try { unlinkSync(path + "-wal"); } catch {}
  try { unlinkSync(path + "-shm"); } catch {}
}

describe("snippets CRUD", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => cleanup(db, dbPath));

  it("creates a snippet", () => {
    ({ db, path: dbPath } = createTestDb());
    const snippet = createSnippet({ title: "Date filter", sql_fragment: "WHERE date >= CURRENT_DATE()", description: "Common date filter" }, db);
    expect(snippet.id).toBeDefined();
    expect(snippet.title).toBe("Date filter");
    expect(snippet.sql_fragment).toBe("WHERE date >= CURRENT_DATE()");
    expect(snippet.description).toBe("Common date filter");
  });

  it("lists snippets in reverse insertion order", () => {
    ({ db, path: dbPath } = createTestDb());
    createSnippet({ title: "First", sql_fragment: "SELECT 1", description: "" }, db);
    createSnippet({ title: "Second", sql_fragment: "SELECT 2", description: "" }, db);
    const snippets = listSnippets(db);
    expect(snippets).toHaveLength(2);
    expect(snippets[0].title).toBe("Second");
    expect(snippets[1].title).toBe("First");
  });

  it("updates a snippet", () => {
    ({ db, path: dbPath } = createTestDb());
    const snippet = createSnippet({ title: "Old", sql_fragment: "SELECT 1", description: "" }, db);
    const updated = updateSnippet({ id: snippet.id, title: "New", sql_fragment: "SELECT 2", description: "Updated" }, db);
    expect(updated.title).toBe("New");
    expect(updated.sql_fragment).toBe("SELECT 2");
    expect(updated.description).toBe("Updated");
  });

  it("throws when updating non-existent snippet", () => {
    ({ db, path: dbPath } = createTestDb());
    expect(() => updateSnippet({ id: 9999, title: "X", sql_fragment: "Y", description: "" }, db)).toThrow("Snippet 9999 not found");
  });

  it("deletes a snippet", () => {
    ({ db, path: dbPath } = createTestDb());
    const snippet = createSnippet({ title: "To delete", sql_fragment: "SELECT 1", description: "" }, db);
    deleteSnippet(snippet.id, db);
    expect(listSnippets(db)).toHaveLength(0);
  });

  it("returns empty array when no snippets", () => {
    ({ db, path: dbPath } = createTestDb());
    expect(listSnippets(db)).toEqual([]);
  });
});
