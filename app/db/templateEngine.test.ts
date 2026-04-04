import { describe, it, expect } from "vitest";
import { extractPlaceholders, fillTemplate } from "./templateEngine";

describe("extractPlaceholders", () => {
  it("extracts unique placeholder names", () => {
    const sql = "SELECT * FROM {{ dataset }}.{{ table }} WHERE id = {{ id }}";
    expect(extractPlaceholders(sql)).toEqual(["dataset", "table", "id"]);
  });

  it("deduplicates placeholders", () => {
    const sql = "SELECT {{ col }} FROM t WHERE {{ col }} > 0";
    expect(extractPlaceholders(sql)).toEqual(["col"]);
  });

  it("returns empty array when no placeholders", () => {
    const sql = "SELECT 1 + 1 AS result";
    expect(extractPlaceholders(sql)).toEqual([]);
  });

  it("handles placeholders with no spaces around name", () => {
    const sql = "SELECT * FROM {{dataset}}.{{table}}";
    expect(extractPlaceholders(sql)).toEqual(["dataset", "table"]);
  });

  it("handles placeholders with extra spaces", () => {
    const sql = "SELECT * FROM {{  dataset  }}.{{   table   }}";
    expect(extractPlaceholders(sql)).toEqual(["dataset", "table"]);
  });

  it("ignores nested/triple braces (not a placeholder)", () => {
    const sql = "SELECT * FROM {{{ not_a_placeholder }}}";
    // The inner {{ placeholder }} should still be extracted
    expect(extractPlaceholders(sql)).toEqual(["not_a_placeholder"]);
  });

  it("handles underscores and hyphens in names", () => {
    const sql = "WHERE date >= '{{ start_date }}' AND campaign = '{{ campaign-name }}'";
    expect(extractPlaceholders(sql)).toEqual(["start_date", "campaign-name"]);
  });

  it("preserves order of first appearance", () => {
    const sql = "{{ b }} {{ a }} {{ c }} {{ a }}";
    expect(extractPlaceholders(sql)).toEqual(["b", "a", "c"]);
  });
});

describe("fillTemplate", () => {
  it("replaces all placeholders with values", () => {
    const sql = "SELECT * FROM {{ dataset }}.{{ table }}";
    const result = fillTemplate(sql, { dataset: "analytics", table: "events" });
    expect(result).toBe("SELECT * FROM analytics.events");
  });

  it("replaces duplicate placeholders", () => {
    const sql = "SELECT {{ col }}, {{ col }} FROM t";
    const result = fillTemplate(sql, { col: "name" });
    expect(result).toBe("SELECT name, name FROM t");
  });

  it("leaves unfilled placeholders as-is", () => {
    const sql = "SELECT * FROM {{ dataset }}.{{ table }}";
    const result = fillTemplate(sql, { dataset: "analytics" });
    expect(result).toBe("SELECT * FROM analytics.{{ table }}");
  });

  it("returns original SQL when no placeholders", () => {
    const sql = "SELECT 1";
    expect(fillTemplate(sql, {})).toBe("SELECT 1");
  });

  it("handles empty values", () => {
    const sql = "WHERE x = '{{ val }}'";
    expect(fillTemplate(sql, { val: "" })).toBe("WHERE x = ''");
  });

  it("handles placeholders with varying whitespace", () => {
    const sql = "{{a}} {{ a }} {{  a  }}";
    expect(fillTemplate(sql, { a: "X" })).toBe("X X X");
  });

  it("handles values with special regex characters", () => {
    const sql = "WHERE pattern = '{{ regex }}'";
    expect(fillTemplate(sql, { regex: "foo.*bar$" })).toBe(
      "WHERE pattern = 'foo.*bar$'"
    );
  });
});
