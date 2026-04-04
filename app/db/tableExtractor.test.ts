import { describe, it, expect } from "vitest";
import { extractTables } from "./tableExtractor";

describe("extractTables", () => {
  it("extracts dataset.table from FROM clause", () => {
    const sql = "SELECT * FROM my_dataset.my_table WHERE id = 1";
    expect(extractTables(sql)).toEqual([
      { dataset: "my_dataset", tableName: "my_table" },
    ]);
  });

  it("extracts backtick-quoted project.dataset.table", () => {
    const sql = "SELECT * FROM `my-project.my_dataset.my_table`";
    expect(extractTables(sql)).toEqual([
      { dataset: "my_dataset", tableName: "my_table" },
    ]);
  });

  it("extracts backtick-quoted dataset.table", () => {
    const sql = "SELECT * FROM `my_dataset.my_table`";
    expect(extractTables(sql)).toEqual([
      { dataset: "my_dataset", tableName: "my_table" },
    ]);
  });

  it("extracts tables from JOIN clauses", () => {
    const sql = `
      SELECT a.id, b.name
      FROM dataset1.table1 a
      JOIN dataset2.table2 b ON a.id = b.id
      LEFT JOIN dataset3.table3 c ON b.id = c.id
    `;
    const result = extractTables(sql);
    expect(result).toEqual([
      { dataset: "dataset1", tableName: "table1" },
      { dataset: "dataset2", tableName: "table2" },
      { dataset: "dataset3", tableName: "table3" },
    ]);
  });

  it("handles multiple tables with backticks", () => {
    const sql = `
      SELECT *
      FROM \`project.dataset1.table1\`
      JOIN \`project.dataset2.table2\` ON 1=1
    `;
    expect(extractTables(sql)).toEqual([
      { dataset: "dataset1", tableName: "table1" },
      { dataset: "dataset2", tableName: "table2" },
    ]);
  });

  it("deduplicates identical table references", () => {
    const sql = `
      SELECT * FROM my_dataset.my_table
      UNION ALL
      SELECT * FROM my_dataset.my_table
    `;
    expect(extractTables(sql)).toEqual([
      { dataset: "my_dataset", tableName: "my_table" },
    ]);
  });

  it("returns empty array when no tables found", () => {
    const sql = "SELECT 1 + 1 AS result";
    expect(extractTables(sql)).toEqual([]);
  });

  it("handles CTEs before FROM", () => {
    const sql = `
      WITH cte AS (
        SELECT * FROM dataset1.source_table
      )
      SELECT * FROM cte
      JOIN dataset2.dim_table ON 1=1
    `;
    const result = extractTables(sql);
    expect(result).toEqual([
      { dataset: "dataset1", tableName: "source_table" },
      { dataset: "dataset2", tableName: "dim_table" },
    ]);
  });

  it("handles case-insensitive FROM/JOIN keywords", () => {
    const sql = "select * from My_Dataset.My_Table";
    expect(extractTables(sql)).toEqual([
      { dataset: "My_Dataset", tableName: "My_Table" },
    ]);
  });

  it("handles subqueries", () => {
    const sql = `
      SELECT * FROM (
        SELECT * FROM dataset1.inner_table
      ) sub
      JOIN dataset2.outer_table ON 1=1
    `;
    expect(extractTables(sql)).toEqual([
      { dataset: "dataset1", tableName: "inner_table" },
      { dataset: "dataset2", tableName: "outer_table" },
    ]);
  });

  it("handles hyphens in project names within backticks", () => {
    const sql = "SELECT * FROM `my-gcp-project.analytics.events`";
    expect(extractTables(sql)).toEqual([
      { dataset: "analytics", tableName: "events" },
    ]);
  });

  it("handles CROSS JOIN and FULL OUTER JOIN", () => {
    const sql = `
      SELECT * FROM ds.t1
      CROSS JOIN ds.t2
      FULL OUTER JOIN ds.t3 ON 1=1
    `;
    expect(extractTables(sql)).toEqual([
      { dataset: "ds", tableName: "t1" },
      { dataset: "ds", tableName: "t2" },
      { dataset: "ds", tableName: "t3" },
    ]);
  });
});
