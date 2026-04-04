export interface TableRef {
  dataset: string;
  tableName: string;
}

/**
 * Extracts BigQuery table references from SQL.
 * Handles FROM/JOIN clauses, backtick-quoted identifiers,
 * dataset.table and project.dataset.table patterns.
 */
export function extractTables(sql: string): TableRef[] {
  const tables: TableRef[] = [];
  const seen = new Set<string>();

  // Match FROM/JOIN followed by a table reference
  // Handles: FROM dataset.table, FROM `project.dataset.table`, FROM `dataset.table`
  // Also matches LEFT/RIGHT/INNER/OUTER/CROSS/FULL joins
  const pattern =
    /(?:FROM|JOIN)\s+`([^`]+)`|(?:FROM|JOIN)\s+([\w-]+\.[\w-]+(?:\.[\w-]+)?)/gi;

  let match;
  while ((match = pattern.exec(sql)) !== null) {
    const ref = match[1] || match[2]; // backtick group or unquoted group
    const parts = ref.split(".");

    let dataset: string;
    let tableName: string;

    if (parts.length === 3) {
      // project.dataset.table
      dataset = parts[1];
      tableName = parts[2];
    } else if (parts.length === 2) {
      // dataset.table
      dataset = parts[0];
      tableName = parts[1];
    } else {
      continue;
    }

    const key = `${dataset}.${tableName}`;
    if (!seen.has(key)) {
      seen.add(key);
      tables.push({ dataset, tableName });
    }
  }

  return tables;
}
