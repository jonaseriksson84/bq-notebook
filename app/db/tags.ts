import type Database from "better-sqlite3";
import { getDb } from "./index";

export interface Tag {
  id: number;
  name: string;
}

export function createTag(
  name: string,
  db: Database.Database = getDb()
): Tag {
  const stmt = db.prepare(
    "INSERT INTO tags (name) VALUES (?) RETURNING *"
  );
  return stmt.get(name) as Tag;
}

export function listTags(db: Database.Database = getDb()): Tag[] {
  return db.prepare("SELECT * FROM tags ORDER BY name").all() as Tag[];
}

export function attachTag(
  queryId: number,
  tagId: number,
  db: Database.Database = getDb()
): void {
  db.prepare(
    "INSERT OR IGNORE INTO query_tags (query_id, tag_id) VALUES (?, ?)"
  ).run(queryId, tagId);
}

export function detachTag(
  queryId: number,
  tagId: number,
  db: Database.Database = getDb()
): void {
  db.prepare(
    "DELETE FROM query_tags WHERE query_id = ? AND tag_id = ?"
  ).run(queryId, tagId);
}

export function createAndAttachTag(
  queryId: number,
  name: string,
  db: Database.Database = getDb()
): Tag {
  const txn = db.transaction(() => {
    const tag = db.prepare("INSERT INTO tags (name) VALUES (?) RETURNING *").get(name) as Tag;
    db.prepare("INSERT OR IGNORE INTO query_tags (query_id, tag_id) VALUES (?, ?)").run(queryId, tag.id);
    return tag;
  });
  return txn();
}

export function getTagsForQuery(
  queryId: number,
  db: Database.Database = getDb()
): Tag[] {
  return db.prepare(
    `SELECT t.* FROM tags t
     JOIN query_tags qt ON t.id = qt.tag_id
     WHERE qt.query_id = ?
     ORDER BY t.name`
  ).all(queryId) as Tag[];
}
