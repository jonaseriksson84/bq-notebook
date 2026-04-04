import { createServerFn } from "@tanstack/react-start";
import { getTablesForQuery, listAllTables } from "../db/tables";

export const getTablesForQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { queryId: number }) => input)
  .handler(async ({ data }) => {
    return getTablesForQuery(data.queryId);
  });

export const listAllTablesFn = createServerFn({ method: "GET" })
  .handler(async () => {
    return listAllTables();
  });
