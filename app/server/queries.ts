import { createServerFn } from "@tanstack/react-start";
import { createQuery, getQueryById, updateQuery, updateQueryStatus, searchQueries } from "../db/queries";
import type { QueryStatus } from "../db/queries";

export const createQueryFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { title: string; sql: string; description?: string }) => input
  )
  .handler(async ({ data }) => {
    return createQuery(data);
  });

export const updateQueryFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { id: number; title: string; sql: string; description?: string }) => input
  )
  .handler(async ({ data }) => {
    return updateQuery(data);
  });

export const getQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { id: number }) => input)
  .handler(async ({ data }) => {
    const query = getQueryById(data.id);
    if (!query) {
      throw new Error(`Query ${data.id} not found`);
    }
    return query;
  });

export const updateQueryStatusFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { id: number; status: QueryStatus }) => input
  )
  .handler(async ({ data }) => {
    return updateQueryStatus(data.id, data.status);
  });

export const searchQueriesFn = createServerFn({ method: "GET" })
  .inputValidator((input: { keyword: string; tagId?: number; status?: QueryStatus; tableId?: number }) => input)
  .handler(async ({ data }) => {
    return searchQueries({ keyword: data.keyword, tagId: data.tagId, status: data.status, tableId: data.tableId });
  });
