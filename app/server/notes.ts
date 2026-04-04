import { createServerFn } from "@tanstack/react-start";
import { appendNote, deleteNote, listNotesForQuery } from "../db/notes";
import { requireString, requireId } from "./validate";

export const appendNoteFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; body: string }) => ({
    queryId: requireId(input.queryId, "queryId"),
    body: requireString(input.body, "Body", 10_000),
  }))
  .handler(async ({ data }) => {
    return appendNote(data.queryId, data.body);
  });

export const deleteNoteFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: number }) => ({
    id: requireId(input.id, "id"),
  }))
  .handler(async ({ data }) => {
    deleteNote(data.id);
  });

export const listNotesForQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { queryId: number }) => ({
    queryId: requireId(input.queryId, "queryId"),
  }))
  .handler(async ({ data }) => {
    return listNotesForQuery(data.queryId);
  });
