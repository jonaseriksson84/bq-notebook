import { createServerFn } from "@tanstack/react-start";
import { appendNote, deleteNote, listNotesForQuery } from "../db/notes";

export const appendNoteFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; body: string }) => input)
  .handler(async ({ data }) => {
    return appendNote(data.queryId, data.body);
  });

export const deleteNoteFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: number }) => input)
  .handler(async ({ data }) => {
    deleteNote(data.id);
  });

export const listNotesForQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { queryId: number }) => input)
  .handler(async ({ data }) => {
    return listNotesForQuery(data.queryId);
  });
