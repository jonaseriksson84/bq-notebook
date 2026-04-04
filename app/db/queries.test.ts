import { describe, it, expect, afterEach } from "vitest";
import { openDb } from "./index";
import { createQuery, getQueryById, updateQuery, updateQueryStatus, searchQueries } from "./queries";
import type { QueryStatus } from "./queries";
import { createTag, attachTag } from "./tags";
import { getTablesForQuery } from "./tables";
import { unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type Database from "better-sqlite3";

function createTestDb(): { db: Database.Database; path: string } {
  const path = join(
    tmpdir(),
    `bq-notebook-test-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
  );
  const db = openDb(path);
  return { db, path };
}

function cleanup(db: Database.Database, path: string) {
  db.close();
  try { unlinkSync(path); } catch {}
  try { unlinkSync(path + "-wal"); } catch {}
  try { unlinkSync(path + "-shm"); } catch {}
}

describe("queries CRUD", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => {
    if (db) cleanup(db, dbPath);
  });

  it("creates a query with title, sql, and description", () => {
    ({ db, path: dbPath } = createTestDb());

    const query = createQuery(
      { title: "My Query", sql: "SELECT 1", description: "A test query" },
      db
    );

    expect(query.id).toBe(1);
    expect(query.title).toBe("My Query");
    expect(query.sql).toBe("SELECT 1");
    expect(query.description).toBe("A test query");
  });

  it("defaults status to draft", () => {
    ({ db, path: dbPath } = createTestDb());

    const query = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    expect(query.status).toBe("draft");
  });

  it("defaults description to empty string", () => {
    ({ db, path: dbPath } = createTestDb());

    const query = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    expect(query.description).toBe("");
  });

  it("sets created_at and updated_at timestamps", () => {
    ({ db, path: dbPath } = createTestDb());

    const query = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    expect(query.created_at).toBeTruthy();
    expect(query.updated_at).toBeTruthy();
    expect(query.created_at).toBe(query.updated_at);
  });

  it("retrieves a query by ID", () => {
    ({ db, path: dbPath } = createTestDb());

    const created = createQuery(
      { title: "Find Me", sql: "SELECT 42", description: "findable" },
      db
    );
    const found = getQueryById(created.id, db);

    expect(found).toBeDefined();
    expect(found!.title).toBe("Find Me");
    expect(found!.sql).toBe("SELECT 42");
  });

  it("returns undefined for non-existent ID", () => {
    ({ db, path: dbPath } = createTestDb());

    const found = getQueryById(999, db);
    expect(found).toBeUndefined();
  });

  it("creates multiple queries with auto-incrementing IDs", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Q1", sql: "SELECT 1" }, db);
    const q2 = createQuery({ title: "Q2", sql: "SELECT 2" }, db);

    expect(q1.id).toBe(1);
    expect(q2.id).toBe(2);
  });

  it("updates a query's title, sql, and description", () => {
    ({ db, path: dbPath } = createTestDb());

    const created = createQuery(
      { title: "Original", sql: "SELECT 1", description: "old desc" },
      db
    );
    const updated = updateQuery(
      { id: created.id, title: "Updated", sql: "SELECT 2", description: "new desc" },
      db
    );

    expect(updated.title).toBe("Updated");
    expect(updated.sql).toBe("SELECT 2");
    expect(updated.description).toBe("new desc");
  });

  it("refreshes updated_at on update", () => {
    ({ db, path: dbPath } = createTestDb());

    const created = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    // Force a different timestamp by manually setting created_at in the past
    db.prepare("UPDATE queries SET created_at = '2020-01-01 00:00:00' WHERE id = ?").run(created.id);

    const updated = updateQuery(
      { id: created.id, title: "Q2", sql: "SELECT 2" },
      db
    );

    expect(updated.updated_at).not.toBe("2020-01-01 00:00:00");
  });

  it("throws when updating non-existent query", () => {
    ({ db, path: dbPath } = createTestDb());

    expect(() =>
      updateQuery({ id: 999, title: "X", sql: "SELECT 1" }, db)
    ).toThrow("Query 999 not found");
  });
});

describe("updateQueryStatus", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => {
    if (db) cleanup(db, dbPath);
  });

  it("changes status from draft to working", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    expect(q.status).toBe("draft");

    const updated = updateQueryStatus(q.id, "working", db);
    expect(updated.status).toBe("working");
  });

  it("changes status to deprecated", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    const updated = updateQueryStatus(q.id, "deprecated", db);
    expect(updated.status).toBe("deprecated");
  });

  it("allows free transitions between any statuses", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    updateQueryStatus(q.id, "working", db);
    updateQueryStatus(q.id, "deprecated", db);
    const final = updateQueryStatus(q.id, "draft", db);
    expect(final.status).toBe("draft");
  });

  it("refreshes updated_at on status change", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery({ title: "Q", sql: "SELECT 1" }, db);
    db.prepare("UPDATE queries SET updated_at = '2020-01-01 00:00:00' WHERE id = ?").run(q.id);

    const updated = updateQueryStatus(q.id, "working", db);
    expect(updated.updated_at).not.toBe("2020-01-01 00:00:00");
  });

  it("throws when updating status of non-existent query", () => {
    ({ db, path: dbPath } = createTestDb());

    expect(() => updateQueryStatus(999, "working", db)).toThrow("Query 999 not found");
  });
});

describe("search queries", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => {
    if (db) cleanup(db, dbPath);
  });

  it("returns all queries when keyword is empty", () => {
    ({ db, path: dbPath } = createTestDb());

    createQuery({ title: "Q1", sql: "SELECT 1" }, db);
    createQuery({ title: "Q2", sql: "SELECT 2" }, db);

    const results = searchQueries("", db);
    expect(results).toHaveLength(2);
  });

  it("returns matching queries by title", () => {
    ({ db, path: dbPath } = createTestDb());

    createQuery({ title: "Revenue report", sql: "SELECT 1" }, db);
    createQuery({ title: "User cohorts", sql: "SELECT 2" }, db);

    const results = searchQueries("revenue", db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Revenue report");
  });

  it("returns matching queries by SQL content", () => {
    ({ db, path: dbPath } = createTestDb());

    createQuery({ title: "Q1", sql: "SELECT * FROM users WHERE active = true" }, db);
    createQuery({ title: "Q2", sql: "SELECT count(*) FROM orders" }, db);

    const results = searchQueries("users", db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Q1");
  });

  it("returns matching queries by description", () => {
    ({ db, path: dbPath } = createTestDb());

    createQuery({ title: "Q1", sql: "SELECT 1", description: "Monthly campaign analysis" }, db);
    createQuery({ title: "Q2", sql: "SELECT 2", description: "Daily active users" }, db);

    const results = searchQueries("campaign", db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Q1");
  });

  it("returns empty array when no matches", () => {
    ({ db, path: dbPath } = createTestDb());

    createQuery({ title: "Q1", sql: "SELECT 1" }, db);

    const results = searchQueries("nonexistent", db);
    expect(results).toHaveLength(0);
  });

  it("finds queries after update via FTS sync", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery({ title: "Old title", sql: "SELECT 1" }, db);
    updateQuery({ id: q.id, title: "New searchable title", sql: "SELECT 1" }, db);

    const results = searchQueries("searchable", db);
    expect(results).toHaveLength(1);
  });

  it("filters by tag", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Tagged", sql: "SELECT 1" }, db);
    createQuery({ title: "Untagged", sql: "SELECT 2" }, db);
    const tag = createTag("important", db);
    attachTag(q1.id, tag.id, db);

    const results = searchQueries({ tagId: tag.id }, db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Tagged");
  });

  it("combines keyword and tag filter", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Revenue tagged", sql: "SELECT 1" }, db);
    const q2 = createQuery({ title: "Revenue untagged", sql: "SELECT 2" }, db);
    const tag = createTag("finance", db);
    attachTag(q1.id, tag.id, db);

    const results = searchQueries({ keyword: "revenue", tagId: tag.id }, db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Revenue tagged");
  });

  it("filters by status", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Draft query", sql: "SELECT 1" }, db);
    const q2 = createQuery({ title: "Working query", sql: "SELECT 2" }, db);
    updateQueryStatus(q2.id, "working", db);

    const drafts = searchQueries({ status: "draft" }, db);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].title).toBe("Draft query");

    const working = searchQueries({ status: "working" }, db);
    expect(working).toHaveLength(1);
    expect(working[0].title).toBe("Working query");
  });

  it("combines keyword and status filter", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Revenue draft", sql: "SELECT 1" }, db);
    const q2 = createQuery({ title: "Revenue working", sql: "SELECT 2" }, db);
    updateQueryStatus(q2.id, "working", db);

    const results = searchQueries({ keyword: "revenue", status: "working" }, db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Revenue working");
  });

  it("combines all filters: keyword, tag, and status", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Revenue tagged working", sql: "SELECT 1" }, db);
    const q2 = createQuery({ title: "Revenue tagged draft", sql: "SELECT 2" }, db);
    const q3 = createQuery({ title: "Revenue untagged working", sql: "SELECT 3" }, db);
    updateQueryStatus(q1.id, "working", db);
    updateQueryStatus(q3.id, "working", db);
    const tag = createTag("finance", db);
    attachTag(q1.id, tag.id, db);
    attachTag(q2.id, tag.id, db);

    const results = searchQueries({ keyword: "revenue", tagId: tag.id, status: "working" }, db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Revenue tagged working");
  });

  it("returns deprecated queries in unfiltered results", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Active", sql: "SELECT 1" }, db);
    const q2 = createQuery({ title: "Old", sql: "SELECT 2" }, db);
    updateQueryStatus(q2.id, "deprecated", db);

    const results = searchQueries("", db);
    expect(results).toHaveLength(2);
  });

  it("filters by tableId", () => {
    ({ db, path: dbPath } = createTestDb());

    const q1 = createQuery({ title: "Q1", sql: "SELECT * FROM ds1.table_a" }, db);
    const q2 = createQuery({ title: "Q2", sql: "SELECT * FROM ds2.table_b" }, db);

    const tables1 = getTablesForQuery(q1.id, db);
    const tables2 = getTablesForQuery(q2.id, db);

    const results = searchQueries({ tableId: tables1[0].id }, db);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Q1");
  });
});

describe("table extraction integration", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => {
    if (db) cleanup(db, dbPath);
  });

  it("extracts tables on create", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery(
      { title: "test", sql: "SELECT * FROM analytics.events JOIN billing.invoices ON 1=1" },
      db
    );
    const tables = getTablesForQuery(q.id, db);
    expect(tables).toHaveLength(2);
    expect(tables).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ dataset: "analytics", table_name: "events" }),
        expect.objectContaining({ dataset: "billing", table_name: "invoices" }),
      ])
    );
  });

  it("re-extracts tables on update", () => {
    ({ db, path: dbPath } = createTestDb());

    const q = createQuery(
      { title: "test", sql: "SELECT * FROM ds1.old_table" },
      db
    );
    expect(getTablesForQuery(q.id, db)).toHaveLength(1);

    updateQuery(
      { id: q.id, title: "test", sql: "SELECT * FROM ds2.new_table JOIN ds3.another ON 1=1" },
      db
    );
    const tables = getTablesForQuery(q.id, db);
    expect(tables).toHaveLength(2);
    expect(tables.find((t) => t.table_name === "old_table")).toBeUndefined();
  });
});
