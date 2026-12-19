import {Collection} from "./Collection";
import { Insert,takePick } from "../workflows/insert";
import { useEffect, useState, useRef } from "react";
import { resultSchema, type ExpectedContext } from "../../shared/contracts";
type Pair = { key: string; value: string };
type Row = {
  ref: string;
  tag: string;
  text: string;
  parent: string | null;
  children: number;
  visible: boolean;
  width: number;
  height: number;
  attributes: Pair[];
};
type Snapshot = {
  offset?: number;
  rows: Row[];
  details: Pair[];
  more: boolean;
};
export function Explore({
  context,
  prefill,
}: {
  context: ExpectedContext;
  prefill: (line: string) => void;
}) {
  const [query, setQuery] = useState("button"),
    [result, setResult] = useState<Snapshot>(),
    [node, setNode] = useState<Row>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState({ line: "dom children", offset: 0 }),
    [preview, setPreview] = useState(""),
    [live, setLive] = useState("");
  const [control, setControl] = useState<{ id: string; actions: string[] }>();
  const [prop, setProp] = useState("");
  const [history, setHistory] = useState<Row[]>([]);
  const [matches, setMatches] = useState<
    { id: string; role: string; name: string }[]
  >([]);
  const [inserting, setInserting] = useState(false);
  const [dataOpen,setDataOpen]=useState(false);
  const mounted = useRef(true);
  const picking = useRef(false);
  const observing = useRef(false);
  const highlightUntil = useRef(0);
  const pending = useRef(0);
  async function releaseInspection() {
    // The tab executor is serialized. Only release resources this panel acquired.
    if (mounted.current || pending.current) return;
    if (observing.current) {
      observing.current = false;
      await request("dom watch stop").catch(() => {});
    }
    if (!mounted.current && performance.now() < highlightUntil.current) {
      highlightUntil.current = 0;
      await request("dom highlight clear").catch(() => {});
    }
  }
  const [branches, setBranches] = useState<Record<string, Snapshot>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [root, setRoot] = useState<Row>();
  const treeRef = useRef<HTMLDivElement>(null);
  async function expand(row: Row, offset = 0, refresh = false) {
    if (busy || pending.current) return;
    if (branches[row.ref] && !refresh) {
      setBranches((old) => {
        const next = { ...old };
        delete next[row.ref];
        return next;
      });
      return;
    }
    setBusy(true);
    try {
      const children = (await request(
        "dom children " + row.ref + " " + offset,
      )) as Snapshot;
      setBranches((old) => ({
        ...Object.fromEntries(Object.entries(old).slice(-11)),
        [row.ref]: { ...children, offset },
      }));
    } catch {
      setError("Branch changed. Refresh the tree.");
    } finally {
      setBusy(false);
    }
  }
  function branch(r: Row, depth: number, path: string[]): React.ReactNode {
    if (depth > 12 || path.includes(r.ref))
      return <small key={r.ref}>Depth limit</small>;
    const part = branches[r.ref];
    return (
      <div
        key={r.ref}
        role="treeitem"
        aria-expanded={r.children ? !!part : undefined}
        aria-selected={node?.ref === r.ref}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const all = Array.from(
            treeRef.current!.querySelectorAll<HTMLElement>("[role=treeitem]"),
          );
          const i = all.indexOf(e.currentTarget);
          if (e.key === "Enter") void show("dom inspect " + r.ref);
          else if (e.key === "ArrowDown") all[i + 1]?.focus();
          else if (e.key === "ArrowUp") all[i - 1]?.focus();
          else if (
            (e.key === "ArrowRight" && !part) ||
            (e.key === "ArrowLeft" && part)
          )
            void expand(r);
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div style={{ whiteSpace: "nowrap" }}>
          {r.children > 0 && (
            <button
              disabled={busy}
              aria-label={(part ? "Collapse " : "Expand ") + r.tag}
              onClick={() => void expand(r)}
            >
              {part ? "−" : "+"}
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => void show("dom inspect " + r.ref)}
            onContextMenu={(e) => {
              e.preventDefault();
              void show("dom selector " + r.ref);
            }}
          >
            {marked.includes(r.ref) ? "• " : ""}
            {r.tag} {r.text.slice(0, 24)}
          </button>
        </div>
        {part && (
          <div role="group" style={{ paddingLeft: 12 }}>
            {part.rows.map((child) =>
              branch(child, depth + 1, [...path, r.ref]),
            )}
            {!!part.offset && (
              <button onClick={() => void expand(r, part.offset! - 20, true)}>
                Previous children
              </button>
            )}
            {part.more &&
              (part.rows.length === 20 ? (
                <button
                  onClick={() => void expand(r, (part.offset || 0) + 20, true)}
                >
                  More children
                </button>
              ) : (
                <small>Partial branch</small>
              ))}
          </div>
        )}
      </div>
    );
  }
  const metric = (key: string) =>
    result?.details.find((d) => d.key === key)?.value;
  function example(language: string, row: Row) {
    const id = row.attributes.find((a) => a.key === "id")?.value;
    const query = JSON.stringify(
      id && /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(id) ? "#" + id : row.tag,
    );
    return language === "Python"
      ? "matches = page.dom_find(" + query + ")"
      : "const matches = await page.domFind(" + query + ");";
  }
  async function request(line: string) {
    pending.current++;
    try {
      const r = resultSchema.parse(await window.zero.command(line, context));
      if (!r.ok) throw Error(r.message);
      if (line.startsWith("dom watch "))
        observing.current = line !== "dom watch stop";
      if (
        line === "dom changes" &&
        (r.data as Snapshot).details[0]?.value === "false"
      )
        observing.current = false;
      if (line.startsWith("dom highlight "))
        highlightUntil.current = line.endsWith(" clear")
          ? 0
          : performance.now() + 1200;
      return r.data;
    } finally {
      pending.current--;
      if (!mounted.current) void releaseInspection();
    }
  }
  async function show(line: string, offset = 0, paged = false) {
    picking.current = line === "dom picker";
    setBusy(true);
    setDataOpen(false);setInserting(false);
    setControl(undefined);
    setError("");
    setPreview("");
    setMatches([]);
    setProp("");
    try {
      const r = (await request(
        line + (offset ? " " + offset : ""),
      )) as Snapshot;
      if (!mounted.current) return;
      if (line.startsWith("dom control ")) {
        setControl(r as unknown as { id: string; actions: string[] });
        return;
      }
      if (line.startsWith("locator ")) {
        const found = r as unknown as typeof matches;
        setMatches(found);
        setPreview(
          found.length === 1
            ? "Unique control"
            : found.length + " matches · refine locator",
        );
        return;
      }
      if (line === "dom picker" && r.rows[0]) {
        setNode(r.rows[0]);
      }
      if (line.startsWith("dom watch")) {
        setPaused(false);
        setLive(line.endsWith("stop") ? "" : "Watching for 30 seconds");
        return;
      }
      if (line.startsWith("dom highlight")) return;
      if (paged) {
        setPage({ line, offset });
        setNode(undefined);
      } else setPage({ line, offset: 0 });
      if (!paged && r.rows.length === 1) setNode(r.rows[0]);
      if (paged && line === "dom children") {
        setRoot(undefined);
        setBranches({});
        setHistory([]);
      }
      if (paged && line.startsWith("dom children ") && node)
        setHistory((h) => [...h.slice(-7), node]);
      setResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Inspection unavailable");
    } finally {
      picking.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    mounted.current = true;
    const begin=()=>{if(takePick(context)){void show('dom picker');return true}return false}
    window.addEventListener('bowl-pick-request',begin)
    if(!begin())void show("dom children", 0, true);
    const shortcut = (event: KeyboardEvent) => {
      if (event.key === "Escape" && picking.current)
        void request("dom cancel").catch(() => {});
      if (
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "c" &&
        !picking.current &&
        event.target instanceof Element &&
        event.target.closest('[aria-label="Explore document"]')
      ) {
        event.preventDefault();
        void show("dom picker");
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);window.removeEventListener("bowl-pick-request",begin);
      mounted.current = false;
      if (picking.current) void request("dom cancel").catch(() => {});
      void releaseInspection();
    };
  }, []);
  useEffect(() => {
    if (!live || paused || busy) return;
    let disposed = false;
    async function update() {
      if (pending.current || disposed || !mounted.current || document.hidden)
        return;
      try {
        const d = ((await request("dom changes")) as Snapshot).details;
        if (disposed) return;
        if (d[0]?.value !== "true") {
          if (d.some((p) => p.key === "selection")) {
            setNode(undefined);
            setRoot(undefined);
            setBranches({});
            setError("Selection detached. Refresh from Root.");
          }
          setLive("");
          return;
        }
        const dirty = d
            .filter((p) => p.key.startsWith("dirty"))
            .map((p) => p.value),
          overflow = d.some((p) => p.key === "overflow");
        setLive(
          d[1].value +
            " changes · " +
            d
              .slice(2)
              .filter((p) => !p.key.startsWith("dirty"))
              .map((p) => p.key + " " + p.value)
              .join(" · "),
        );
        if (!dirty.length && !overflow) return;
        setMarked((old) => [...new Set([...dirty, ...old])].slice(0, 48));
        const updates: Record<string, Snapshot> = {};
        for (const [id, snapshot] of Object.entries(branches)) {
          if (disposed || !mounted.current) return;
          if (!dirty.includes(id) && !overflow) continue;
          const fresh = (await request(
            "dom children " + id + " " + (snapshot.offset || 0),
          )) as Snapshot;
          updates[id] = { ...fresh, offset: snapshot.offset };
        }
        if (!disposed && Object.keys(updates).length)
          setBranches((old) => ({ ...old, ...updates }));
        if (disposed || !node || !mounted.current) return;
        const detail =
          page.line.match(
            /^dom (box|style|html|accessibility|inspect|selector) /,
          )?.[1] || "inspect";
        const fresh = (await request(
          "dom " + detail + " " + node.ref,
        )) as Snapshot;
        if (!disposed) {
          setNode(fresh.rows[0]);
          if (!inserting) setResult(fresh);
        }
      } catch {
        if (!disposed) {
          setError(
            "Update interrupted. Refresh the subtree or return to Root.",
          );
          setPaused(true);
        }
      }
    }
    const timer = setInterval(() => void update(), 750);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [!!live, paused, busy, branches, node, page.line, inserting]);
  const action = (op: string) => {
    if (node)
      void show(
        "dom " + op + " " + node.ref,
        0,
        ["children", "ancestors", "siblings"].includes(op),
      );
  };
  return (
    <section
      className="dom-structure"
      style={{
        overflow: "auto",
        padding: 6,
        fontSize: 12,
        gap: 6,
        display: "block",
      }}
      aria-label="Explore document"
    >
      <div>
        <input
          aria-label="DOM query"
          value={query}
          maxLength={160}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (!busy && e.key === "Enter")
              void show("dom find " + JSON.stringify(query), 0, true);
          }}
        />
        <button
          disabled={busy}
          onClick={() =>
            void show("dom find " + JSON.stringify(query), 0, true)
          }
        >
          Find
        </button>
        <button
          disabled={busy}
          onClick={() =>
            void show("dom search " + JSON.stringify(query), 0, true)
          }
        >
          Text
        </button>
        <button disabled={busy} onClick={() => void show("dom picker")}>
          Pick
        </button>
        <button
          disabled={busy}
          onClick={() => void show("dom children", 0, true)}
        >
          Root
        </button>
        {busy && (
          <button onClick={() => void request("stop").catch(() => {})}>
            Cancel
          </button>
        )}
      </div>
      <button disabled={busy} onClick={()=>void show("dom tables",0,true)}>Tables</button>
      <button disabled={busy} onClick={()=>void show("dom lists",0,true)}>Lists</button>
      <div role="status">{error || live || (busy ? "Inspecting…" : "")}</div>
      {node && (
        <div>
          <button
            disabled={busy}
            onClick={() => {
              setRoot(node);
              void expand(node, 0, true);
            }}
          >
            Tree
          </button>
          <button
            disabled={busy}
            onClick={() =>
              void show(
                "dom within " + node.ref + " " + JSON.stringify(query),
                0,
                true,
              )
            }
          >
            Find within
          </button>
          <button disabled={busy} onClick={() => void expand(node, 0, true)}>
            Refresh children
          </button>
          <button onClick={() => setMarked([])}>Clear marks</button>
        </div>
      )}
      {live && (
        <button onClick={() => setPaused(!paused)}>
          {paused ? "Resume updates" : "Pause updates"}
        </button>
      )}
      {root && (
        <div
          role="tree"
          ref={treeRef}
          aria-label="DOM branches"
          style={{
            height: 170,
            minHeight: 80,
            maxHeight: "55vh",
            resize: "vertical",
            overflow: "auto",
          }}
        >
          {branch(root, 1, [])}
        </div>
      )}
      {history.length > 0 && (
        <nav aria-label="Recent ancestors">
          {history.map((r, i) => (
            <button
              key={i}
              disabled={busy}
              onClick={() => {
                setHistory((h) => h.slice(0, i));
                void show("dom inspect " + r.ref);
              }}
            >
              {r.tag} ›
            </button>
          ))}
        </nav>
      )}
      {!node && result && (
        <p>
          {result.rows.length ? page.offset + 1 : 0}–
          {page.offset + result.rows.length}
          {result.more ? " · more" : ""}
        </p>
      )}
      {node && (
        <article className="element-card" style={{overflow:"auto",resize:"vertical",minHeight:130}}>
          <strong>
            {node.tag} · {Math.round(node.width)} × {Math.round(node.height)}
          </strong>
          <code>{node.ref}</code>
          <div>{node.text}</div>
          <div>
            {[
              "parent",
              "children",
              "siblings",
              "ancestors",
              "html",
              "style",
              "box",
              "accessibility",
              "selector",
              "control",
              "highlight",
              "watch",
            ].map((op) => (
              <button key={op} disabled={busy} aria-pressed={page.line.startsWith("dom "+op+" ")} onClick={() => action(op)}>
                {op}
              </button>
            ))}
            {live && (
              <button onClick={() => void show("dom watch stop")}>
                Stop watching
              </button>
            )}
          </div>
          <button disabled={busy} aria-pressed={dataOpen} onClick={()=>{setPaused(true);setDataOpen(!dataOpen)}}>Data</button>
          {dataOpen&&<Collection key={node.ref} id={node.ref} request={request}/>}
          {page.line.startsWith("dom box") && (
            <div
              aria-label="CSS box model"
              style={{ padding: 8, background: "#d89f5330" }}
            >
              Margin {metric("margin")}
              <div style={{ padding: 6, background: "#c7ad4030" }}>
                Border {metric("border-width")}
                <div style={{ padding: 6, background: "#68ac7930" }}>
                  Padding {metric("padding")}
                  <div style={{ padding: 6, background: "#429acb40" }}>
                    Content {metric("width")} × {metric("height")}
                  </div>
                </div>
              </div>
            </div>
          )}
          {page.line.startsWith("dom selector") &&
            !node.tag.startsWith("#") &&
            ["Python", "JavaScript"].map((language) => (
              <button
                key={language}
                onClick={() => void window.zero.copy(example(language, node))}
              >
                Copy {language}
              </button>
            ))}
          {control && (
            <div>
              Prepare in Bowl console{" "}
              {control.actions
                .filter((a) =>
                  [
                    "click",
                    "focus",
                    "check",
                    "uncheck",
                    "fill",
                    "select",
                    "clear",
                  ].includes(a),
                )
                .map((a) => (
                  <button
                    key={a}
                    onClick={() => prefill(a + " " + control.id + " ")}
                  >
                    {a}
                  </button>
                ))}
            </div>
          )}
          {page.line.startsWith("dom selector") &&
            !!result?.details.length &&
            (inserting ? (
              <Insert
                ctx={context}
                node={node.ref}
                locators={result.details.map((a) => a.value)}
                request={request}
                close={() => setInserting(false)}
              />
            ) : (
              <button onClick={() => setInserting(true)}>
                Add to Workflow
              </button>
            ))}
          {node.attributes.map((a) => (
            <div key={a.key}>
              {a.key} = {a.value}
            </div>
          ))}
          {page.line.startsWith("dom style") && (
            <input
              aria-label="Filter computed properties"
              placeholder="Filter properties"
              value={prop}
              onChange={(e) => setProp(e.target.value)}
            />
          )}
          {result?.details
            .filter((a) => a.key.toLowerCase().includes(prop.toLowerCase()))
            .map((a) => (
              <div key={a.key} style={{ overflowWrap: "anywhere" }}>
                {a.key} · {a.value}
                {!page.line.startsWith("dom selector") && (
                  <button onClick={() => void window.zero.copy(a.value)}>
                    Copy
                  </button>
                )}
                {page.line.startsWith("dom selector") && (
                  <>
                    {a.key === "css" || a.key === "text" ? (
                      <small>Check for duplicates</small>
                    ) : a.key === "id" && /\d{4}/.test(a.value) ? (
                      <small>Possibly generated ID</small>
                    ) : null}
                    <button
                      onClick={() =>
                        void window.zero.copy(
                          "locator preview " + JSON.stringify(a.value),
                        )
                      }
                    >
                      Console
                    </button>
                    <button
                      onClick={() =>
                        void window.zero.copy(
                          JSON.stringify({
                            action: "locate",
                            target: JSON.parse(a.value),
                            as: "matches",
                          }),
                        )
                      }
                    >
                      Workflow step
                    </button>
                    <button onClick={() => void window.zero.copy(a.value)}>
                      Copy
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        void show("locator preview " + JSON.stringify(a.value))
                      }
                    >
                      Preview
                    </button>
                  </>
                )}
              </div>
            ))}
          {preview && (
            <pre style={{ whiteSpace: "pre-wrap" }}>
              {preview}
              {matches.slice(0, 20).map((m) => (
                <span key={m.id}>
                  {"\n" + m.role + " · " + m.name}{" "}
                  <button
                    onClick={() =>
                      void request("element highlight " + m.id).catch(() =>
                        setError("Preview again"),
                      )
                    }
                  >
                    Highlight
                  </button>
                </span>
              ))}
            </pre>
          )}
        </article>
      )}
      {!node && result && !result.rows.length && (
        <p>
          No permitted matches. Protected values and foreign frames are
          excluded.
        </p>
      )}
      {!node &&
        result?.rows.map((row) => (
          <div key={row.ref}>
            <button
              style={{ textAlign: "left", width: "100%" }}
              disabled={busy}
              onClick={() => void show("dom inspect " + row.ref)}
            >
              {row.children ? "▸ " : ""}
              {row.tag} {row.text.slice(0, 45)}{" "}
              {row.attributes.find((a) => a.key === "id")?.value}
            </button>
          </div>
        ))}
      {page.offset > 0 && (
        <button
          disabled={busy}
          onClick={() => void show(page.line, page.offset - 20, true)}
        >
          Previous
        </button>
      )}
      {result?.more && result.rows.length === 20 && (
        <button
          disabled={busy}
          onClick={() => void show(page.line, page.offset + 20, true)}
        >
          Next
        </button>
      )}
      {result?.more && result.rows.length < 20 && (
        <p>Traversal limit reached. Narrow the query.</p>
      )}
    </section>
  );
}
