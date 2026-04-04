import { createServerFn } from "@tanstack/react-start";
import { codeToHtml } from "shiki";
import { sanitizeHtml } from "./sanitize";
import { requireString } from "./validate";

export const highlightSqlBatchFn = createServerFn({ method: "GET" })
  .inputValidator((input: { codes: string[] }) => {
    if (!Array.isArray(input.codes)) throw new Error("codes must be an array");
    return { codes: input.codes.map((c, i) => requireString(c, `Code[${i}]`, 1_000_000)) };
  })
  .handler(async ({ data }) => {
    const results = await Promise.all(
      data.codes.map((code) =>
        codeToHtml(code, { lang: "sql", theme: "catppuccin-mocha" })
      )
    );
    return results.map(sanitizeHtml);
  });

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
