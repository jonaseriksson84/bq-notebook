import DOMPurify from "isomorphic-dompurify";

/**
 * Sanitize HTML output from syntax highlighters before rendering.
 * Allows only safe inline markup (spans, classes, styles) that Shiki produces.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html);
}
