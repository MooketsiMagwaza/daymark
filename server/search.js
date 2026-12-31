// Rebuild from the current pages on open. TEMP triggers share the transaction
// of each write, including a rollback, deletion or undo. Nothing to migrate or back up.
export function openPageSearch(sql) {
  sql.exec(`
    CREATE VIRTUAL TABLE temp.page_words USING fts5(
      title, body, tags, content='', contentless_delete=1, tokenize='unicode61 remove_diacritics 2'
    );
    CREATE TEMP VIEW page_text AS
      SELECT seq, data ->> '$.title',
        (SELECT group_concat(value ->> '$.text', ' ') FROM json_each(data, '$.blocks')),
        (SELECT group_concat(value, ' ') FROM json_each(data, '$.tags'))
      FROM main.records WHERE kind = 'notes' AND data IS NOT NULL;
    INSERT INTO page_words(rowid, title, body, tags) SELECT * FROM page_text;
    CREATE TEMP TRIGGER page_added AFTER INSERT ON main.records WHEN new.kind = 'notes' BEGIN
      INSERT INTO page_words(rowid, title, body, tags) SELECT * FROM page_text WHERE seq = new.seq;
    END;
    CREATE TEMP TRIGGER page_changed AFTER UPDATE OF data ON main.records WHEN new.kind = 'notes' BEGIN
      DELETE FROM page_words WHERE rowid = old.seq;
      INSERT INTO page_words(rowid, title, body, tags) SELECT * FROM page_text WHERE seq = new.seq;
    END;
  `);
  // Drive the lookup from matching rowids, then check the current project.
  // Archiving a project never needs to rewrite thousands of pages.
  const lookup = sql.prepare(`
    SELECT page.id FROM page_words
    CROSS JOIN records page ON page.seq = page_words.rowid
    CROSS JOIN records project ON project.kind = 'projects' AND project.id = page.project
    WHERE page_words MATCH ? AND project.data IS NOT NULL
      AND NOT coalesce(project.data ->> '$.archived', 0)
    LIMIT 12`);
  return query => {
    // Accept literal words only. A user's quotes, operators or stars are never FTS syntax.
    const words = query.normalize('NFC').match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu);
    if (!words) return [];
    const match = words.slice(0, 8).map(word => `"${word}"`).join(' AND ');
    return lookup.all(match).map(page => page.id);
  };
}
