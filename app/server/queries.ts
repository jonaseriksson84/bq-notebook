import { createServerFn } from "@tanstack/react-start";
import { createQuery, getQueryById, updateQuery, updateQueryStatus, searchQueries } from "../db/queries";
import { requireString, optionalString, requireId, optionalId, requireStatus, optionalStatus } from "./validate";

export const createQueryFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { title: string; sql: string; description?: string }) => ({
      title: requireString(input.title, "Title", 500),
      sql: requireString(input.sql, "SQL", 1_000_000),
      description: optionalString(input.description, "Description", 5000),
    })
  )
  .handler(async ({ data }) => {
    return createQuery(data);
  });

export const updateQueryFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { id: number; title: string; sql: string; description?: string }) => ({
      id: requireId(input.id, "id"),
      title: requireString(input.title, "Title", 500),
      sql: requireString(input.sql, "SQL", 1_000_000),
      description: optionalString(input.description, "Description", 5000),
    })
  )
  .handler(async ({ data }) => {
    return updateQuery(data);
  });

export const getQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { id: number }) => ({
    id: requireId(input.id, "id"),
  }))
  .handler(async ({ data }) => {
    const query = getQueryById(data.id);
    if (!query) {
      throw new Error(`Query ${data.id} not found`);
    }
    return query;
  });

export const updateQueryStatusFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { id: number; status: string }) => ({
      id: requireId(input.id, "id"),
      status: requireStatus(input.status),
    })
  )
  .handler(async ({ data }) => {
    return updateQueryStatus(data.id, data.status);
  });

export const searchQueriesFn = createServerFn({ method: "GET" })
  .inputValidator((input: { keyword: string; tagId?: number; status?: string; tableId?: number; page?: number }) => ({
    keyword: typeof input.keyword === "string" ? input.keyword : "",
    tagId: optionalId(input.tagId, "tagId"),
    status: optionalStatus(input.status),
    tableId: optionalId(input.tableId, "tableId"),
    page: typeof input.page === "number" && input.page >= 0 ? Math.floor(input.page) : 0,
  }))
  .handler(async ({ data }) => {
    return searchQueries(data);
  });
