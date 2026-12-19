import { useEffect, useState } from "react";
type Table = {
  kind: string;
  headers: string[];
  records: string[][];
  count: number;
  more: boolean;
  merged: boolean;
  truncated: boolean;
  digest: string;
};
export function Collection({
  id,
  request,
}: {
  id: string;
  request: (line: string) => Promise<unknown>;
}) {
  const [page, setPage] = useState<Table>(),
    [offset, setOffset] = useState(0),
    [names, setNames] = useState<string[]>([]),
    [enabled, setEnabled] = useState<boolean[]>([]),
    [message, setMessage] = useState(""),
    [format, setFormat] = useState("csv"),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false);
  async function preview(start: number) {
    setBusy(true);
    setConfirm(false);
    setMessage("");
    try {
      const data = (await request("dom data " + id + " " + start)) as Table;
      setPage(data);
      setOffset(start);
      setNames(
        data.headers.map((h, i) =>
          /^[A-Za-z][A-Za-z0-9_ -]{0,38}$/.test(h) &&
          data.headers.indexOf(h) === i
            ? h
            : "Field " + (i + 1),
        ),
      );
      setEnabled(data.headers.map(() => true));
    } catch {
      setPage(undefined);
      setMessage(
        "Refresh the selection. Only visible, permitted groups are supported.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void preview(0);
  }, [id]);
  const fields = names
    .map((name, index) => ({ name, index }))
    .filter((f) => enabled[f.index]);
  async function save() {
    if (!page) return;
    setBusy(true);
    try {
      await request(
        "dom dataset " +
          id +
          " " +
          offset +
          " " +
          page.digest +
          " " +
          JSON.stringify(JSON.stringify(fields)),
      );
      const outcome = (await request("export " + format)) as {
        cancelled?: boolean;
      };
      setMessage(
        outcome?.cancelled
          ? "Cancelled"
          : "Review the export result in Datasets.",
      );
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Export failed. Refresh preview.",
      );
    } finally {
      setConfirm(false);
      setBusy(false);
    }
  }
  return (
    <section
      aria-label="Data preview"
      style={{ overflow: "auto", maxHeight: "42vh" }}
    >
      <p role="status">{busy ? "Reading…" : message}</p>
      {page && (
        <>
          <strong>
            {page.kind === "repeated" ? "Inferred sibling group" : page.kind} ·{" "}
            {page.count}
            {page.truncated ? "+" : ""} rows · {page.headers.length} fields
          </strong>
          {page.kind === "repeated" && (
            <p>
              Largest matching sibling structure. Verify the inferred fields.
            </p>
          )}
          {page.truncated && (
            <p>Partial results. Only displayed rows will be staged.</p>
          )}
          {page.merged && <p>Spanning cells appear once in source order.</p>}
          {!page.count && (
            <p>
              No matching visible records. Select a table, list or card
              container.
            </p>
          )}
          {page.headers.map((key, i) => (
            <label
              key={i}
              style={{ display: "flex", alignItems: "center", gap: 4 }}
            >
              <input
                type="checkbox"
                aria-label={"Include " + key}
                checked={enabled[i]}
                onChange={() => {
                  setEnabled(enabled.map((v, j) => (j === i ? !v : v)));
                  setConfirm(false);
                }}
              />
              <input
                aria-label={"Name for " + key}
                maxLength={39}
                value={names[i]}
                onChange={(e) => {
                  setNames(names.map((v, j) => (j === i ? e.target.value : v)));
                  setConfirm(false);
                }}
              />
              {page.records.length > 0 &&
              page.records.every(
                (r) => r[i].trim() && Number.isFinite(Number(r[i])),
              )
                ? "number"
                : "text"}
            </label>
          ))}
          <table>
            <thead>
              <tr>
                {fields.map((f) => (
                  <th key={f.index}>{f.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.records.map((row, i) => (
                <tr key={i}>
                  {fields.map((f) => (
                    <td key={f.index}>{row[f.index]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <button
            disabled={busy || offset === 0}
            onClick={() => void preview(offset - 20)}
          >
            Previous
          </button>
          <button disabled={busy} onClick={() => void preview(offset)}>
            Refresh
          </button>
          <button
            disabled={busy || !page.more || page.records.length !== 20}
            onClick={() => void preview(offset + 20)}
          >
            Next
          </button>
          <select
            aria-label="Export format"
            value={format}
            onChange={(e) => {
              setFormat(e.target.value);
              setConfirm(false);
            }}
          >
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
          <button
            disabled={busy || !fields.length || !page.records.length}
            onClick={() => setConfirm(true)}
          >
            Export page…
          </button>
          {confirm && (
            <div>
              Replace the current dataset with {page.records.length} rows and
              choose a {format} destination?
              <button disabled={busy} onClick={() => void save()}>
                Confirm export
              </button>
              <button onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
