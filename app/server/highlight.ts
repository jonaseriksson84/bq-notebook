import { createServerFn } from "@tanstack/react-start";
import { codeToHtml } from "shiki";
import { sanitizeHtml } from "./sanitize";
import { requireString } from "./validate";

export const highlightSqlFn = createServerFn({ method: "GET" })
  .inputValidator((input: { code: string }) => ({
    code: requireString(input.code, "Code", 1_000_000),
  }))
  .handler(async ({ data }) => {
    const html = await codeToHtml(data.code, {
      lang: "sql",
      theme: "catppuccin-mocha",
    });
    return sanitizeHtml(html);
  });
