/**
 * Detects {{ placeholder }} variables in SQL and resolves them with provided values.
 * Pure functions, no side effects.
 */

const PLACEHOLDER_PATTERN = /\{\{\s*([\w-]+)\s*\}\}/g;

/**
 * Extracts unique placeholder names from SQL, in order of first appearance.
 */
export function extractPlaceholders(sql: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  let match;
  while ((match = PLACEHOLDER_PATTERN.exec(sql)) !== null) {
    const name = match[1];
    if (!seen.has(name)) {
      seen.add(name);
      result.push(name);
    }
  }

  // Reset lastIndex since we're using a global regex
  PLACEHOLDER_PATTERN.lastIndex = 0;

  return result;
}

/**
 * Replaces {{ placeholder }} occurrences with provided values.
 * Placeholders without a provided value are left as-is.
 */
export function fillTemplate(
  sql: string,
  values: Record<string, string>
): string {
  return sql.replace(PLACEHOLDER_PATTERN, (fullMatch, name: string) => {
    if (name in values) {
      return values[name];
    }
    return fullMatch;
  });
}
