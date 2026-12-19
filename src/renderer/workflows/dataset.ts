export function records(text: string, json: boolean) {
  if (new TextEncoder().encode(text).length > 16384)
    throw Error("File exceeds 16 KiB");
  text = text.replace(/^\uFEFF/, "");
  let rows: unknown[], keys: string[];
  if (json) {
    const items = JSON.parse(text);
    if (!Array.isArray(items) || !items.length || !items[0])
      throw Error("Choose an array of records");
    keys = Object.keys(items[0]);
    rows = items;
  } else {
    const data: string[][] = [];
    let row: string[] = [],
      field = "",
      quoted = false,
      closed = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            quoted = false;
            closed = true;
          }
        } else field += c;
      } else if (c === "," || c === "\n" || c === "\r") {
        row.push(field);
        field = "";
        closed = false;
        if (c !== ",") {
          if (c === "\r" && text[i + 1] === "\n") i++;
          data.push(row);
          row = [];
        }
      } else if (c === '"' && !field && !closed) quoted = true;
      else if (c === '"' || closed) throw Error("Malformed CSV quoting");
      else field += c;
    }
    if (quoted) throw Error("Unclosed CSV quote");
    if (field || closed || row.length) data.push([...row, field]);
    keys = data.shift() || [];
    rows = data.map((r) => {
      if (r.length !== keys.length) throw Error("Column count changed");
      return Object.fromEntries(keys.map((k, i) => [k, r[i]]));
    });
  }
  if (
    !rows.length ||
    rows.length > 20 ||
    !keys.length ||
    keys.length > 10 ||
    new Set(keys).size !== keys.length ||
    keys.some(
      (k) =>
        !/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(k) ||
        /password|token|secret|cookie|credential|constructor|prototype|authorization/i.test(
          k,
        ),
    )
  )
    throw Error("Use 1–20 rows and 1–10 unique public field names");
  for (const r of rows) {
    if (
      !r ||
      typeof r !== "object" ||
      Array.isArray(r) ||
      Object.keys(r).length !== keys.length ||
      keys.some((k) => !Object.hasOwn(r, k)) ||
      Object.values(r).some(
        (v) => typeof v !== "string" || v.length > 200 || /[\x00-\x1f]/.test(v),
      )
    )
      throw Error("Use uniform string fields up to 200 characters");
  }
  return rows as Record<string, string>[];
}
