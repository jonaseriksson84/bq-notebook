import { createServerFn } from "@tanstack/react-start";
import { createSnippet, updateSnippet, deleteSnippet, listSnippets } from "../db/snippets";
import { requireString, optionalString, requireId } from "./validate";

export const createSnippetFn = createServerFn({ method: "POST" })
  .inputValidator((input: { title: string; sql_fragment: string; description: string }) => ({
    title: requireString(input.title, "Title", 500),
    sql_fragment: requireString(input.sql_fragment, "SQL fragment", 1_000_000),
    description: optionalString(input.description, "Description", 5000) ?? "",
  }))
  .handler(async ({ data }) => {
    return createSnippet(data);
  });

export const updateSnippetFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: number; title: string; sql_fragment: string; description: string }) => ({
    id: requireId(input.id, "id"),
    title: requireString(input.title, "Title", 500),
    sql_fragment: requireString(input.sql_fragment, "SQL fragment", 1_000_000),
    description: optionalString(input.description, "Description", 5000) ?? "",
  }))
  .handler(async ({ data }) => {
    return updateSnippet(data);
  });

export const deleteSnippetFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: number }) => ({
    id: requireId(input.id, "id"),
  }))
  .handler(async ({ data }) => {
    deleteSnippet(data.id);
  });

export const listSnippetsFn = createServerFn({ method: "GET" })
  .handler(async () => {
    return listSnippets();
  });
