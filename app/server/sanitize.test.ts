import { describe, it, expect } from "vitest";
import { sanitizeHtml } from "./sanitize";

describe("sanitizeHtml", () => {
  it("preserves safe HTML from Shiki output", () => {
    const shikiOutput =
      '<pre class="shiki" style="background-color:#1e1e2e"><code><span style="color:#cdd6f4">SELECT</span></code></pre>';
    const result = sanitizeHtml(shikiOutput);
    expect(result).toContain("<pre");
    expect(result).toContain("<span");
    expect(result).toContain("SELECT");
  });

  it("strips script tags", () => {
    const malicious = '<div><script>alert("xss")</script>safe content</div>';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("<script");
    expect(result).not.toContain("alert");
    expect(result).toContain("safe content");
  });

  it("strips onerror event handlers", () => {
    const malicious = '<img src=x onerror="alert(1)">';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("onerror");
    expect(result).not.toContain("alert");
  });

  it("strips javascript: protocol URLs", () => {
    const malicious = '<a href="javascript:alert(1)">click</a>';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("javascript:");
  });

  it("strips iframe tags", () => {
    const malicious = '<iframe src="https://evil.com"></iframe>safe';
    const result = sanitizeHtml(malicious);
    expect(result).not.toContain("<iframe");
    expect(result).toContain("safe");
  });

  it("returns empty string for empty input", () => {
    expect(sanitizeHtml("")).toBe("");
  });
});
