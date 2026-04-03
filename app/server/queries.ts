import { createServerFn } from "@tanstack/react-start";
import { createQuery, getQueryById } from "../db/queries";

export const createQueryFn = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { title: string; sql: string; description?: string }) => input
  )
  .handler(async ({ data }) => {
    return createQuery(data);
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
