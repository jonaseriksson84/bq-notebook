import { describe, it, expect, afterEach } from "vitest";
import { openDb } from "./index";
import { appendNote, deleteNote, listNotesForQuery } from "./notes";
import { createQuery } from "./queries";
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

describe("notes CRUD", () => {
  let db: Database.Database;
  let dbPath: string;

  afterEach(() => cleanup(db, dbPath));

  it("appends a note to a query", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1", description: "" }, db);
    const note = appendNote(query.id, "First note", db);
    expect(note.id).toBeDefined();
    expect(note.query_id).toBe(query.id);
    expect(note.body).toBe("First note");
    expect(note.created_at).toBeDefined();
  });

  it("lists notes in chronological order", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1", description: "" }, db);
    appendNote(query.id, "First", db);
    appendNote(query.id, "Second", db);
    appendNote(query.id, "Third", db);
    const notes = listNotesForQuery(query.id, db);
    expect(notes).toHaveLength(3);
    expect(notes[0].body).toBe("First");
    expect(notes[1].body).toBe("Second");
    expect(notes[2].body).toBe("Third");
  });

  it("deletes a note", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1", description: "" }, db);
    const note = appendNote(query.id, "To delete", db);
    deleteNote(note.id, db);
    const notes = listNotesForQuery(query.id, db);
    expect(notes).toHaveLength(0);
  });

  it("returns empty array for query with no notes", () => {
    ({ db, path: dbPath } = createTestDb());
    const query = createQuery({ title: "Q1", sql: "SELECT 1", description: "" }, db);
    expect(listNotesForQuery(query.id, db)).toEqual([]);
  });

  it("only lists notes for the specified query", () => {
    ({ db, path: dbPath } = createTestDb());
    const q1 = createQuery({ title: "Q1", sql: "SELECT 1", description: "" }, db);
    const q2 = createQuery({ title: "Q2", sql: "SELECT 2", description: "" }, db);
    appendNote(q1.id, "Note for Q1", db);
    appendNote(q2.id, "Note for Q2", db);
    const notes = listNotesForQuery(q1.id, db);
    expect(notes).toHaveLength(1);
    expect(notes[0].body).toBe("Note for Q1");
  });

  it("deleting a non-existent note is a no-op", () => {
    ({ db, path: dbPath } = createTestDb());
    expect(() => deleteNote(9999, db)).not.toThrow();
  });
});
