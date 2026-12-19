import { useState } from "react";
import { records } from "./dataset";
export function RuntimeData({ bind }: { bind: (v: string) => void }) {
  const [rows, set] = useState<Record<string, string>[]>([]),
    [column, select] = useState(""),
    [count, limit] = useState(2),
    [message, say] = useState("");
  const data = JSON.stringify(
    rows.slice(0, count).map((r) => (column ? { sample: r[column] } : r)),
  );
  return (
    <details>
      <summary>Use local records · runtime only</summary>
      <p>
        Choose synthetic, non-confidential data. At most 20 rows. Only headers
        and counts are shown.
      </p>
      <input
        aria-label="Local CSV or JSON"
        type="file"
        accept=".json,.csv"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          set([]);
          select("");
          say("");
          bind("");
          if (!f) return;
          try {
            if (f.size > 16384 || !/[.](csv|json)$/i.test(f.name))
              throw Error();
            const next = records(await f.text(), /\.json$/i.test(f.name));
            set(next);
            limit(next.length);
          } catch {
            say(
              "Use a CSV with headers or JSON records with safe string fields up to 16 KiB.",
            );
          }
        }}
      />
      {rows.length > 0 && (
        <>
          <p>
            {rows.length} records · {Object.keys(rows[0]).join(", ")}
          </p>
          <label>
            Map to sample
            <select
              value={column}
              onChange={(e) => {
                select(e.target.value);
                bind("");
              }}
            >
              <option value="">Keep all fields</option>
              {Object.keys(rows[0]).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            First rows
            <input
              type="number"
              min={1}
              max={rows.length}
              value={count}
              onChange={(e) => {
                limit(Number(e.target.value));
                bind("");
              }}
            />
          </label>
          <button
            disabled={
              !Number.isInteger(count) ||
              count < 1 ||
              count > rows.length ||
              data.length > 512
            }
            onClick={() => {
              bind(data);
              set([]);
              say("Bound to masked input");
            }}
          >
            Use {data.length} / 512 characters
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
