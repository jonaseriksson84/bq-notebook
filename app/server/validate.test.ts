import { describe, it, expect } from "vitest";
import { requireString, optionalString, requireId, optionalId, requireStatus, optionalStatus } from "./validate";

describe("requireString", () => {
  it("accepts valid string", () => {
    expect(requireString("hello", "title", 500)).toBe("hello");
  });

  it("rejects empty string", () => {
    expect(() => requireString("", "title", 500)).toThrow("title is required");
  });

  it("rejects whitespace-only string", () => {
    expect(() => requireString("   ", "title", 500)).toThrow("title is required");
  });

  it("rejects string exceeding max length", () => {
    expect(() => requireString("a".repeat(501), "title", 500)).toThrow("title too long");
  });

  it("rejects non-string values", () => {
    expect(() => requireString(123 as unknown, "title", 500)).toThrow("title is required");
    expect(() => requireString(null as unknown, "title", 500)).toThrow("title is required");
  });
});

describe("optionalString", () => {
  it("returns undefined for missing values", () => {
    expect(optionalString(undefined, "desc", 5000)).toBeUndefined();
    expect(optionalString(null, "desc", 5000)).toBeUndefined();
    expect(optionalString("", "desc", 5000)).toBeUndefined();
  });

  it("validates present values", () => {
    expect(optionalString("hello", "desc", 5000)).toBe("hello");
  });

  it("rejects too-long values", () => {
    expect(() => optionalString("a".repeat(5001), "desc", 5000)).toThrow("desc too long");
  });
});

describe("requireId", () => {
  it("accepts positive integer", () => {
    expect(requireId(1, "id")).toBe(1);
    expect(requireId(42, "id")).toBe(42);
  });

  it("rejects zero", () => {
    expect(() => requireId(0, "id")).toThrow("id must be a positive integer");
  });

  it("rejects negative", () => {
    expect(() => requireId(-1, "id")).toThrow("id must be a positive integer");
  });

  it("rejects non-integer", () => {
    expect(() => requireId(1.5, "id")).toThrow("id must be a positive integer");
  });

  it("rejects non-number", () => {
    expect(() => requireId("1" as unknown, "id")).toThrow("id must be a positive integer");
  });
});

describe("optionalId", () => {
  it("returns undefined for missing values", () => {
    expect(optionalId(undefined, "tagId")).toBeUndefined();
    expect(optionalId(null, "tagId")).toBeUndefined();
  });

  it("validates present values", () => {
    expect(optionalId(5, "tagId")).toBe(5);
  });

  it("rejects invalid present values", () => {
    expect(() => optionalId(-1, "tagId")).toThrow("tagId must be a positive integer");
  });
});

describe("requireStatus", () => {
  it("accepts valid statuses", () => {
    expect(requireStatus("draft")).toBe("draft");
    expect(requireStatus("working")).toBe("working");
    expect(requireStatus("deprecated")).toBe("deprecated");
  });

  it("rejects invalid status", () => {
    expect(() => requireStatus("invalid")).toThrow("Invalid status");
  });

  it("rejects non-string", () => {
    expect(() => requireStatus(123 as unknown)).toThrow("Invalid status");
  });
});

describe("optionalStatus", () => {
  it("returns undefined for missing values", () => {
    expect(optionalStatus(undefined)).toBeUndefined();
    expect(optionalStatus(null)).toBeUndefined();
    expect(optionalStatus("")).toBeUndefined();
  });

  it("validates present values", () => {
    expect(optionalStatus("draft")).toBe("draft");
  });

  it("rejects invalid present values", () => {
    expect(() => optionalStatus("bad")).toThrow("Invalid status");
  });
});
