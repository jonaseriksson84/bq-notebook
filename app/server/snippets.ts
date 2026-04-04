import { createServerFn } from "@tanstack/react-start";
import { createSnippet, updateSnippet, deleteSnippet, listSnippets } from "../db/snippets";

export const createSnippetFn = createServerFn({ method: "POST" })
  .inputValidator((input: { title: string; sql_fragment: string; description: string }) => input)
  .handler(async ({ data }) => {
    return createSnippet(data);
  });

export const updateSnippetFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: number; title: string; sql_fragment: string; description: string }) => input)
  .handler(async ({ data }) => {
    return updateSnippet(data);
  });

export const deleteSnippetFn = createServerFn({ method: "POST" })
  .inputValidator((input: { id: number }) => input)
  .handler(async ({ data }) => {
    deleteSnippet(data.id);
  });

export const listSnippetsFn = createServerFn({ method: "GET" })
  .handler(async () => {
    return listSnippets();
  });
