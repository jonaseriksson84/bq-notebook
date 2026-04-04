import { describe, it, expect, beforeEach } from "vitest";
import { openDb } from "./index";
import { createQuery, updateQuery } from "./queries";
import { syncTablesForQuery, getTablesForQuery, listAllTables } from "./tables";
import type Database from "better-sqlite3";

let db: Database.Database;

beforeEach(() => {
  db = openDb(":memory:");
});

describe("syncTablesForQuery", () => {
  it("extracts and stores table references on sync", () => {
    const query = createQuery(
      { title: "test", sql: "SELECT * FROM analytics.events" },
      db
    );
    syncTablesForQuery(query.id, query.sql, db);

    const tables = getTablesForQuery(query.id, db);
    expect(tables).toEqual([
      expect.objectContaining({ dataset: "analytics", table_name: "events" }),
    ]);
  });

  it("handles multiple tables", () => {
    const query = createQuery(
      {
        title: "test",
        sql: "SELECT * FROM ds1.t1 JOIN ds2.t2 ON 1=1",
      },
      db
    );
    syncTablesForQuery(query.id, query.sql, db);

    const tables = getTablesForQuery(query.id, db);
    expect(tables).toHaveLength(2);
    expect(tables[0]).toMatchObject({ dataset: "ds1", table_name: "t1" });
    expect(tables[1]).toMatchObject({ dataset: "ds2", table_name: "t2" });
  });

  it("replaces tables on re-sync (update)", () => {
    const query = createQuery(
      { title: "test", sql: "SELECT * FROM ds1.old_table" },
      db
    );
    syncTablesForQuery(query.id, query.sql, db);

    const updated = updateQuery(
      { id: query.id, title: "test", sql: "SELECT * FROM ds2.new_table" },
      db
    );
    syncTablesForQuery(updated.id, updated.sql, db);

    const tables = getTablesForQuery(query.id, db);
    expect(tables).toHaveLength(1);
    expect(tables[0]).toMatchObject({
      dataset: "ds2",
      table_name: "new_table",
    });
  });

  it("handles SQL with no table references", () => {
    const query = createQuery(
      { title: "test", sql: "SELECT 1 + 1" },
      db
    );
    syncTablesForQuery(query.id, query.sql, db);

    const tables = getTablesForQuery(query.id, db);
    expect(tables).toEqual([]);
  });

  it("deduplicates shared table references across queries", () => {
    const q1 = createQuery(
      { title: "q1", sql: "SELECT * FROM shared_ds.shared_table" },
      db
    );
    const q2 = createQuery(
      { title: "q2", sql: "SELECT * FROM shared_ds.shared_table" },
      db
    );
    syncTablesForQuery(q1.id, q1.sql, db);
    syncTablesForQuery(q2.id, q2.sql, db);

    // Both queries reference the same table record
    const t1 = getTablesForQuery(q1.id, db);
    const t2 = getTablesForQuery(q2.id, db);
    expect(t1[0].id).toBe(t2[0].id);

    // Only one table record exists
    const all = listAllTables(db);
    expect(
      all.filter(
        (t) => t.dataset === "shared_ds" && t.table_name === "shared_table"
      )
    ).toHaveLength(1);
  });
});

describe("listAllTables", () => {
  it("lists all tables across queries", () => {
    const q1 = createQuery(
      { title: "q1", sql: "SELECT * FROM ds1.t1" },
      db
    );
    const q2 = createQuery(
      { title: "q2", sql: "SELECT * FROM ds2.t2" },
      db
    );
    syncTablesForQuery(q1.id, q1.sql, db);
    syncTablesForQuery(q2.id, q2.sql, db);

    const tables = listAllTables(db);
    expect(tables).toHaveLength(2);
  });

  it("returns empty array when no tables exist", () => {
    expect(listAllTables(db)).toEqual([]);
  });
});
