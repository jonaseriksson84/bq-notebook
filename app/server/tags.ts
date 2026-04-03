import { createServerFn } from "@tanstack/react-start";
import { createTag, listTags, attachTag, detachTag, getTagsForQuery } from "../db/tags";

export const createTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { name: string }) => input)
  .handler(async ({ data }) => {
    return createTag(data.name);
  });

export const listTagsFn = createServerFn({ method: "GET" })
  .handler(async () => {
    return listTags();
  });

export const attachTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; tagId: number }) => input)
  .handler(async ({ data }) => {
    attachTag(data.queryId, data.tagId);
  });

export const detachTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; tagId: number }) => input)
  .handler(async ({ data }) => {
    detachTag(data.queryId, data.tagId);
  });

export const getTagsForQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { queryId: number }) => input)
  .handler(async ({ data }) => {
    return getTagsForQuery(data.queryId);
  });
