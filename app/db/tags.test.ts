import { describe, it, expect, afterEach } from "vitest";
import { openDb } from "./index";
import { createTag, listTags, attachTag, detachTag, getTagsForQuery } from "./tags";
import { createQuery } from "./queries";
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

describe("tags CRUD", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => {
    if (db) cleanup(db, dbPath);
  });

  it("creates a tag", () => {
    ({ db, path: dbPath } = createTestDb());
    const tag = createTag("email-campaigns", db);
    expect(tag.id).toBe(1);
    expect(tag.name).toBe("email-campaigns");
  });

  it("lists all tags sorted by name", () => {
    ({ db, path: dbPath } = createTestDb());
    createTag("zebra", db);
    createTag("alpha", db);

    const tags = listTags(db);
    expect(tags).toHaveLength(2);
    expect(tags[0].name).toBe("alpha");
    expect(tags[1].name).toBe("zebra");
  });

  it("attaches a tag to a query", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1" }, db);
    const tag = createTag("important", db);

    attachTag(query.id, tag.id, db);

    const tags = getTagsForQuery(query.id, db);
    expect(tags).toHaveLength(1);
    expect(tags[0].name).toBe("important");
  });

  it("detaches a tag from a query", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1" }, db);
    const tag = createTag("temp", db);

    attachTag(query.id, tag.id, db);
    detachTag(query.id, tag.id, db);

    const tags = getTagsForQuery(query.id, db);
    expect(tags).toHaveLength(0);
  });

  it("attaching same tag twice is idempotent", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1" }, db);
    const tag = createTag("dup", db);

    attachTag(query.id, tag.id, db);
    attachTag(query.id, tag.id, db);

    const tags = getTagsForQuery(query.id, db);
    expect(tags).toHaveLength(1);
  });

  it("returns empty array for query with no tags", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1" }, db);

    const tags = getTagsForQuery(query.id, db);
    expect(tags).toHaveLength(0);
  });

  it("prevents duplicate tag names", () => {
    ({ db, path: dbPath } = createTestDb());
    createTag("unique", db);

    expect(() => createTag("unique", db)).toThrow();
  });
});
