import type { QueryStatus } from "../db/queries";

const VALID_STATUSES: readonly string[] = ["draft", "working", "deprecated"];

export function requireString(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  if (value.length > maxLength) {
    throw new Error(`${field} too long (max ${maxLength} characters)`);
  }
  return value;
}

export function optionalString(value: unknown, field: string, maxLength: number): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string`);
  }
  if (value.length > maxLength) {
    throw new Error(`${field} too long (max ${maxLength} characters)`);
  }
  return value;
}

export function requireId(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new Error(`${field} must be a positive integer`);
  }
  return value;
}

export function optionalId(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  return requireId(value, field);
}

export function requireStatus(value: unknown): QueryStatus {
  if (typeof value !== "string" || !VALID_STATUSES.includes(value)) {
    throw new Error(`Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`);
  }
  return value as QueryStatus;
}

export function optionalStatus(value: unknown): QueryStatus | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return requireStatus(value);
}
