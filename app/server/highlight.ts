import { createServerFn } from "@tanstack/react-start";
import { codeToHtml } from "shiki";
import { sanitizeHtml } from "./sanitize";

export const highlightSqlFn = createServerFn({ method: "GET" })
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data }) => {
    const html = await codeToHtml(data.code, {
      lang: "sql",
      theme: "catppuccin-mocha",
    });
    return sanitizeHtml(html);
  });
