import { createServerFn } from "@tanstack/react-start";
import { createTag, listTags, attachTag, detachTag, getTagsForQuery, createAndAttachTag } from "../db/tags";
import { requireString, requireId } from "./validate";

export const createTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { name: string }) => ({
    name: requireString(input.name, "Name", 100),
  }))
  .handler(async ({ data }) => {
    return createTag(data.name);
  });

export const createAndAttachTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; name: string }) => ({
    queryId: requireId(input.queryId, "queryId"),
    name: requireString(input.name, "Name", 100),
  }))
  .handler(async ({ data }) => {
    return createAndAttachTag(data.queryId, data.name);
  });

export const listTagsFn = createServerFn({ method: "GET" })
  .handler(async () => {
    return listTags();
  });

export const attachTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; tagId: number }) => ({
    queryId: requireId(input.queryId, "queryId"),
    tagId: requireId(input.tagId, "tagId"),
  }))
  .handler(async ({ data }) => {
    attachTag(data.queryId, data.tagId);
  });

export const detachTagFn = createServerFn({ method: "POST" })
  .inputValidator((input: { queryId: number; tagId: number }) => ({
    queryId: requireId(input.queryId, "queryId"),
    tagId: requireId(input.tagId, "tagId"),
  }))
  .handler(async ({ data }) => {
    detachTag(data.queryId, data.tagId);
  });

export const getTagsForQueryFn = createServerFn({ method: "GET" })
  .inputValidator((input: { queryId: number }) => ({
    queryId: requireId(input.queryId, "queryId"),
  }))
  .handler(async ({ data }) => {
    return getTagsForQuery(data.queryId);
  });
