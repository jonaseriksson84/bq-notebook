import { createServerFn } from "@tanstack/react-start";
import { getTablesForQuery, listAllTables } from "../db/tables";
import { requireId } from "./validate";

export const getTablesForQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { queryId: number }) => ({
    queryId: requireId(input.queryId, "queryId"),
  }))
  .handler(async ({ data }) => {
    return getTablesForQuery(data.queryId);
  });

export const listAllTablesFn = createServerFn({ method: "GET" })
  .handler(async () => {
    return listAllTables();
  });
