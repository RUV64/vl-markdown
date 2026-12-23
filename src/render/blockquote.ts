/**
 * `{blockquote}` / `{epigraph}` / `{pull-quote}`: отделяет абзац-атрибуцию
 * (строка, начинающаяся с `--`, `---`, `—`) от тела цитаты. Чистая функция.
 */

export interface BlockquoteParts {
  body: string;
  attribution: string;
}

const ATTR_RE = /^\s*(?:-{2,}|[—–])\s*(.+)$/;

/** Последний абзац, начинающийся с тире, → атрибуция; остальное → тело. */
export function parseBlockquote(text: string): BlockquoteParts {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let last = lines.length - 1;
  while (last >= 0 && !lines[last].trim()) last--;
  if (last < 0) return { body: text.trim(), attribution: "" };
  let start = last;
  while (start > 0 && lines[start - 1].trim()) start--;
  const m = ATTR_RE.exec(lines[start]);
  if (!m) return { body: text.trim(), attribution: "" };

  const attributionLines = lines
    .slice(start, last + 1)
    .map((l, i) => {
      if (i > 0) return l.trim();
      const mm = ATTR_RE.exec(l);
      return mm ? mm[1].trim() : l.trim();
    })
    .filter(Boolean);
  return { body: lines.slice(0, start).join("\n").trim(), attribution: attributionLines.join(" ") };
}
