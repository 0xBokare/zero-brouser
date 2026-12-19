"use strict";
const { CommandError } = require("./commands.cjs");
function parseQuery(query) {
  const invalid = () => {
    throw new CommandError(
      "INVALID_ARGUMENTS",
      "Use up to four simple CSS parts, //tag, a safe field predicate or a final [1–500] result index",
    );
  };
  if (
    typeof query !== "string" ||
    query.length > 160 ||
    /[\x00-\x1f\x7f]/.test(query)
  )
    invalid();
  let term = query.trim(),
    position = null;
  const index = term.match(/\[([0-9]+)\]$/);
  if (index) {
    position = Number(index[1]);
    if (!position || position > 500) invalid();
    term = term.slice(0, -index[0].length);
  }
  const flags = term.match(/^(visible:)?(interactive:)?(.+)$/);
  if (!flags) invalid();
  term = flags[3];
  const fields = [],
    parts = [];
  if (term.startsWith("//")) {
    const path = term.match(
      /^\/\/([a-zA-Z][\w-]*)(?:\[@([\w-]+)=(["'])([^"']{1,80})\3\])?$/,
    );
    if (!path) invalid();
    term = path[1] + (path[2] ? "&" + path[2] + "=" + path[4] : "");
  }
  const predicate =
    /^(id|class|text|role|name|label|placeholder|title|alt|aria-label|data-testid)(=|~=|~i=|i=)(.+)$/;
  const chunks = term.split("&");
  if (chunks.length > 5) invalid();
  if (!predicate.test(chunks[0])) {
    const css = chunks
      .shift()
      .replace(/\s*>\s*/g, ">")
      .replace(/ +/g, " ");
    const chain = css.split(/([ >])/);
    if (chain.length > 7) invalid();
    for (let i = 0; i < chain.length; i += 2) {
      const token = chain[i];
      const m = token.match(
        /^([a-zA-Z][\w-]*)?((?:[.#][a-zA-Z_][\w-]*){0,4})(?:\[(id|class|role|placeholder|title|alt|aria-label|data-testid)=(["']?)([a-zA-Z0-9_-]{1,80})\4\])?$/,
      );
      if (!token || !m) invalid();
      parts.push({ css: token, axis: i ? chain[i - 1] : null });
    }
  }
  for (const chunk of chunks) {
    const m = chunk.match(predicate);
    if (!m) invalid();
    fields.push(m);
  }
  return {
    parts,
    fields,
    visible: !!flags[1],
    interactive: !!flags[2],
    position,
  };
}
module.exports = { parseQuery };
