import { createServerFn } from "@tanstack/react-start";
import { codeToHtml } from "shiki";

export const highlightSqlFn = createServerFn({ method: "GET" })
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data }) => {
    const html = await codeToHtml(data.code, {
      lang: "sql",
      theme: "catppuccin-mocha",
    });
    return html;
  });
