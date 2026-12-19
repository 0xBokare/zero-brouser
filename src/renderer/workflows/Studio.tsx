import { Component, useRef, useState, type ReactNode } from "react";
import { Properties } from "./Properties";
import {
  create,
  nodeState,
  decode,
  graph,
  move,
  labels,
  groups,
  problems,
  templates,
  type Vertex,
  type Plan,
  type NodeSpec,
} from "./studio";
import type { ExpectedContext, WorkflowStatus } from "../../shared/contracts";
import "./studio.css";

type Props = {
  text: string;
  ctx: ExpectedContext;
  change: (text: string) => void;
  pick: (id: string) => void;
  status?: WorkflowStatus | null;
  validate: () => void;
  load: (p: Plan) => void;
};
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">Unsupported fields. Repair the definition in JSON.</p>
    ) : (
      this.props.children
    );
  }
}
export function Studio(props: Props) {
  const cached = useRef<Plan | null>(null);
  let plan: Plan | null = null;
  try {
    plan = decode(props.text);
    cached.current = plan;
  } catch {}
  if (!plan && !cached.current)
    return (
      <p>
        Use JSON for this definition. Convert supported recordings under Steps
        or start a visual workflow.
      </p>
    );
  return (
    <>
      <div role="status">
        {!plan && "JSON needs attention. The previous graph is read-only."}
      </div>
      <Guard key={plan ? "valid" : "invalid"}>
        <fieldset disabled={!plan} style={{ minWidth: 0 }}>
          <Canvas {...props} plan={(plan || cached.current)!} />
        </fieldset>
      </Guard>
    </>
  );
}
function Canvas({
  plan,
  change,
  ctx,
  pick,
  status,
  validate,
  load,
}: Props & { plan: Plan }) {
  const rows = graph(plan);
  const [id, select] = useState("steps.0"),
    [multi, mark] = useState<string[]>([]),
    [copied, copy] = useState<NodeSpec[]>([]);
  const [filter, search] = useState(""),
    [message, say] = useState(""),
    [zoom, scale] = useState(1),
    [slot, place] = useState("after");
  const [library, toggle] = useState(true),
    [properties, inspect] = useState(true),
    [list, linear] = useState(false);
  const [notes, note] = useState<Record<string, string>>({});
  const [varName, name] = useState("sample"),
    [kind, choose] = useState("string");
  const current = rows.find((n) => n.id === id) || rows[0];
  const selected = multi.length ? multi : current ? [current.id] : [];
  const panel = useRef<HTMLDivElement>(null),
    find = useRef<HTMLInputElement>(null),
    drag = useRef(""),
    box = useRef<{
      x: number;
      y: number;
      pan: boolean;
      left: number;
      top: number;
    } | null>(null);
  const [rect, setRect] = useState<number[]>();
  const vars = [
    ...new Set([
      ...(plan.inputs || []),
      ...rows.map((n) => n.step.as).filter((v) => typeof v === "string"),
    ]),
  ];
  const issues = problems(plan);
  const runtime =
    status?.workflowName === plan.name && status.origin === plan.origin
      ? status
      : null;
  const active =
    runtime &&
    ["running", "waiting", "paused", "pausing", "resuming"].includes(
      runtime.status,
    );
  const commit = (p: Plan) => {
    const data = JSON.stringify(p, null, 2);
    try {
      decode(data);
      change(data);
      say("");
    } catch {
      say("Cannot apply edit. Check size, depth and field names.");
    }
  };
  function edit(f: (s: NodeSpec) => void) {
    if (!current) return;
    f(current.step);
    commit(plan);
  }
  function add(items: NodeSpec[], where = slot) {
    if (!items.length) return;
    const next = structuredClone(items);
    if (!current) plan.steps.push(...next);
    else if (
      ["then", "otherwise", "steps"].includes(where) &&
      Array.isArray(current.step[where])
    )
      current.step[where].push(...next);
    else
      current.list.splice(
        current.index + Number(where !== "before"),
        0,
        ...next,
      );
    const first = graphSafe(plan, next[0]);
    if (!first) return say("Invalid or oversized connection");
    select(first.id);
    mark([]);
    place("after");
    inspect(true);
    commit(plan);
  }
  function graphSafe(p: Plan, s: NodeSpec) {
    try {
      return graph(p).find((n) => n.step === s);
    } catch {
      return undefined;
    }
  }
  function connect(from: string, to: string, where: string) {
    try {
      const next = move(plan, from, to, where);
      const moved = graph(next).find(
        (n) =>
          n.step.action === rows.find((r) => r.id === from)?.step.action &&
          n.ordinal === rows.find((r) => r.id === to)?.ordinal,
      );
      commit(next);
      mark([]);
      select(moved?.id || to);
      place("after");
    } catch {
      say("Choose a different node outside the moving block.");
    }
  }
  function chooseNode(row: Vertex, extend = false) {
    if (extend) {
      const set = new Set(selected);
      if (set.has(row.id)) set.delete(row.id);
      else set.add(row.id);
      mark([...set]);
    } else mark([]);
    select(row.id);
    place("after");
    inspect(true);
  }
  const chosen = rows.filter(
    (n) =>
      selected.includes(n.id) &&
      !selected.some((s) => n.id.startsWith(s + ".")),
  );
  function remove() {
    for (const n of chosen.reverse()) n.list.splice(n.index, 1);
    mark([]);
    select("steps.0");
    commit(plan);
  }
  function shift(delta: number) {
    if (!current) return;
    const next = rows.find(
      (r) => r.list === current.list && r.index === current.index + delta,
    );
    if (next) connect(current.id, next.id, delta < 0 ? "before" : "after");
  }
  function fit() {
    const v = panel.current;
    if (v)
      scale(
        Math.max(
          0.25,
          Math.min(
            1,
            v.clientHeight / (rows.length * 70 + 95),
            v.clientWidth / 320,
          ),
        ),
      );
  }
  const items = Object.keys(labels).filter((a) =>
    (a + " " + labels[a]).toLowerCase().includes(filter.toLowerCase()),
  );
  const toolbar = (
    <div className="studio-tools">
      <button aria-pressed={library} onClick={() => toggle(!library)}>
        Nodes
      </button>
      <button aria-pressed={properties} onClick={() => inspect(!properties)}>
        Properties
      </button>
      <button
        onClick={() => {
          toggle(!library && !properties);
          inspect(!library && !properties);
        }}
      >
        Canvas only
      </button>
      <button onClick={() => linear(!list)}>{list ? "Graph" : "List"}</button>
      <button
        aria-label="Zoom out"
        onClick={() => scale(Math.max(0.25, zoom - 0.1))}
      >
        −
      </button>
      <button onClick={() => scale(1)}>{Math.round(zoom * 100)}%</button>
      <button
        aria-label="Zoom in"
        onClick={() => scale(Math.min(2, zoom + 0.1))}
      >
        +
      </button>
      <button onClick={fit}>Fit</button>
      <button
        onClick={() =>
          panel.current
            ?.querySelector("[aria-current=true]")
            ?.scrollIntoView({ block: "center" })
        }
      >
        Center
      </button>
      <button
        onClick={() => {
          copy(structuredClone(chosen.map((r) => r.step)));
          say("Copied in Studio");
        }}
      >
        Copy
      </button>
      <button disabled={!copied.length} onClick={() => add(copied)}>
        Paste
      </button>
      <button
        disabled={!current}
        onClick={() => add(chosen.map((n) => n.step))}
      >
        Duplicate nodes
      </button>
      <button disabled={!current} onClick={remove}>
        Delete nodes
      </button>
      <button onClick={validate}>Validate</button>
    </div>
  );
  return (
    <section
      aria-label="Visual editor"
      className="studio"
      onKeyDown={(e) => {
        if (
          (e.target as HTMLElement).closest(
            "input,select,textarea,[contenteditable]",
          )
        )
          return;
        if (e.ctrlKey && e.key === "f") {
          toggle(true);
          requestAnimationFrame(() => find.current?.focus());
        } else if (e.ctrlKey && e.key === "a") mark(rows.map((n) => n.id));
        else if (e.ctrlKey && e.key === "c")
          copy(structuredClone(chosen.map((r) => r.step)));
        else if (e.ctrlKey && e.key === "v") add(copied);
        else if (e.ctrlKey && e.key === "d") add(chosen.map((n) => n.step));
        else if (e.key === "Delete") remove();
        else if (e.altKey && e.key === "ArrowUp") shift(-1);
        else if (e.altKey && e.key === "ArrowDown") shift(1);
        else if (e.key === "Escape") mark([]);
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="studio-meta">
        <input
          aria-label="Workflow name"
          value={plan.name}
          maxLength={100}
          onChange={(e) => commit({ ...plan, name: e.target.value })}
        />
        <input
          aria-label="Target origin"
          value={plan.origin}
          onChange={(e) => commit({ ...plan, origin: e.target.value })}
        />
        <small>{rows.length} / 30 steps</small>
      </div>
      {toolbar}
      <div className="studio-layout">
        {library && (
          <aside aria-label="Node library">
            <input
              ref={find}
              aria-label="Search nodes"
              placeholder="Find a node…"
              value={filter}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && items[0]) add([create(items[0])]);
              }}
            />
            {Object.entries(groups).map(([g, names]) => (
              <details open key={g}>
                <summary>{g}</summary>
                {names
                  .split(" ")
                  .filter((a) => items.includes(a))
                  .map((a) => (
                    <button
                      key={a}
                      draggable
                      data-add={a}
                      onDragStart={(e) => {
                        drag.current = "+" + a;
                        e.dataTransfer.setData("text/plain", a);
                      }}
                      onDragEnd={() => (drag.current = "")}
                      onClick={() => add([create(a)])}
                    >
                      ＋ {labels[a]}
                    </button>
                  ))}
              </details>
            ))}
            <details>
              <summary>Templates</summary>
              {templates().map((p) => (
                <button
                  key={p.name}
                  title={p.description}
                  onClick={() => load(p)}
                >
                  {p.name}
                </button>
              ))}
            </details>
          </aside>
        )}
        <div
          className={"studio-board" + (list ? " linear" : "")}
          ref={panel}
          tabIndex={0}
          aria-label="Canvas"
          onContextMenu={(e) => {
            e.preventDefault();
            toggle(true);
            requestAnimationFrame(() => find.current?.focus());
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button") || e.button !== 0)
              return;
            const p = e.currentTarget;
            p.setPointerCapture(e.pointerId);
            box.current = {
              x: e.clientX,
              y: e.clientY,
              pan: !e.shiftKey,
              left: p.scrollLeft,
              top: p.scrollTop,
            };
          }}
          onPointerMove={(e) => {
            const b = box.current;
            if (!b) return;
            const p = e.currentTarget;
            if (b.pan) {
              p.scrollLeft = b.left + b.x - e.clientX;
              p.scrollTop = b.top + b.y - e.clientY;
            } else {
              const x = Math.min(b.x, e.clientX),
                y = Math.min(b.y, e.clientY),
                w = Math.abs(b.x - e.clientX),
                h = Math.abs(b.y - e.clientY);
              setRect([x, y, w, h]);
              mark(
                Array.from(p.querySelectorAll<HTMLElement>("[data-vertex]"))
                  .filter((el) => {
                    const r = el.getBoundingClientRect();
                    return (
                      x < r.right &&
                      x + w > r.left &&
                      y < r.bottom &&
                      y + h > r.top
                    );
                  })
                  .map((el) => el.dataset.vertex!),
              );
            }
          }}
          onLostPointerCapture={() => {
            box.current = null;
            setRect(undefined);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (drag.current.startsWith("+"))
              add([create(drag.current.slice(1))]);
            drag.current = "";
          }}
        >
          {rect && (
            <div
              style={{
                position: "fixed",
                left: rect[0],
                top: rect[1],
                width: rect[2],
                height: rect[3],
                pointerEvents: "none",
                border: "1px solid var(--focus)",
              }}
            />
          )}
          <div style={{ zoom: list ? 1 : zoom }}>
            <small>● Start</small>
            {rows.map((row) => {
              const { id, step: s, ordinal } = row;
              const state =
                runtime?.nodePath === id && active
                  ? runtime.status
                  : nodeState(id, runtime?.events || []);
              return (
                <div
                  key={id}
                  className="studio-row"
                  style={{ marginLeft: list ? 0 : (row.depth - 1) * 32 }}
                >
                  <small>
                    {row.edge === "Next"
                      ? "↓"
                      : row.edge === "Start"
                        ? "↓"
                        : "↳ " + row.edge}
                  </small>
                  <button
                    draggable
                    data-vertex={id}
                    data-execution={state}
                    aria-pressed={selected.includes(id)}
                    aria-current={row === current}
                    onClick={(e) => chooseNode(row, e.ctrlKey || e.shiftKey)}
                    onDragStart={(e) => {
                      drag.current = id;
                      e.dataTransfer.setData("text/plain", s.action);
                    }}
                    onDragEnd={() => (drag.current = "")}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const from = drag.current;
                      drag.current = "";
                      if (from.startsWith("+")) {
                        row.list.splice(
                          row.index + 1,
                          0,
                          create(from.slice(1)),
                        );
                        commit(plan);
                      } else if (from) connect(from, id, "after");
                    }}
                  >
                    <span>
                      {s.breakpoint ? "● " : ""}
                      {ordinal} · {notes[id] || labels[s.action]}
                    </span>
                    <small>
                      {s.count
                        ? "≤ " + s.count + " iterations"
                        : s.when?.is ||
                          s.when?.op ||
                          s.kind ||
                          s.property ||
                          s.action}{" "}
                      {typeof s.as === "string" ? "→ " + s.as : ""} {state}
                    </small>
                  </button>
                </div>
              );
            })}
            {!rows.length && (
              <p>Add a node from the library or right-click to search.</p>
            )}
            <small>↓ End</small>
          </div>
        </div>
        {properties && (
          <aside aria-label="Node properties">
            {current && (
              <>
                <label>
                  Display label
                  <input
                    maxLength={60}
                    value={notes[current.id] || ""}
                    onChange={(e) =>
                      note({ ...notes, [current.id]: e.target.value })
                    }
                  />
                </label>
                <button onClick={() => shift(-1)}>↑ Up</button>
                <button onClick={() => shift(1)}>↓ Down</button>
                <label>
                  Insert
                  <select value={slot} onChange={(e) => place(e.target.value)}>
                    {["after", "before", "then", "otherwise", "steps"]
                      .filter(
                        (k) =>
                          ["before", "after"].includes(k) ||
                          Array.isArray(current.step[k]),
                      )
                      .map((k) => (
                        <option key={k} value={k}>
                          {k === "steps" ? "Loop body" : k}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Move step here
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value)
                        connect(e.target.value, current.id, slot);
                    }}
                  >
                    <option value="">Choose step</option>
                    {rows
                      .filter((r) => r !== current)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.ordinal} · {r.step.action}
                        </option>
                      ))}
                  </select>
                </label>
                {(current.step.target || current.step.when?.target) && (
                  <button onClick={() => pick(current.id)}>Pick element</button>
                )}
                <Guard key={current.id + current.step.action}>
                  <Properties
                    ctx={ctx}
                    step={current.step}
                    set={(s) => edit(() => (current.list[current.index] = s))}
                  />
                </Guard>
              </>
            )}
          </aside>
        )}
      </div>
      <details className="studio-vars">
        <summary>Variables · {vars.length}</summary>
        <datalist id="studio-vars">
          {vars.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
        {vars.map((k) => (
          <div key={k}>
            {k} ·{" "}
            {plan.inputs?.includes(k)
              ? "input " + (plan.inputTypes?.[k] || "string")
              : "step " +
                rows
                  .filter((n) => n.step.as === k)
                  .map((r) => r.ordinal)
                  .join(", ")}{" "}
            · used by{" "}
            {rows
              .filter((n) =>
                JSON.stringify(n.step).includes('"from":' + JSON.stringify(k)),
              )
              .map((n) => n.ordinal)
              .join(", ") || "—"}
            {plan.inputs?.includes(k) && (
              <button
                onClick={() => {
                  const types = { ...plan.inputTypes };
                  delete types[k];
                  commit({
                    ...plan,
                    inputs: (plan.inputs || []).filter((x) => x !== k),
                    inputTypes: types,
                  });
                }}
              >
                Remove input
              </button>
            )}
          </div>
        ))}
        <input
          aria-label="Input name"
          value={varName}
          onChange={(e) => name(e.target.value)}
        />
        <select
          aria-label="Input type"
          value={kind}
          onChange={(e) => choose(e.target.value)}
        >
          {["string", "number", "boolean", "array", "object", "null"].map(
            (t) => (
              <option key={t}>{t}</option>
            ),
          )}
        </select>
        <button
          disabled={
            !/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(varName) ||
            ["constructor", "prototype"].includes(varName) ||
            (plan.inputs?.length || 0) >= 8 ||
            vars.includes(varName)
          }
          onClick={() =>
            commit({
              ...plan,
              inputs: [...(plan.inputs || []), varName],
              inputTypes: { ...plan.inputTypes, [varName]: kind },
            })
          }
        >
          Add input
        </button>
      </details>
      <details>
        <summary>Workflow settings</summary>
        <label>
          Description
          <input
            value={plan.description || ""}
            onChange={(e) => commit({ ...plan, description: e.target.value })}
          />
        </label>
        {(["steps", "iterations", "ms"] as const).map((k) => (
          <label key={k}>
            {k}
            <input
              type="number"
              value={plan.limits[k]}
              onChange={(e) =>
                commit({
                  ...plan,
                  limits: { ...plan.limits, [k]: Number(e.target.value) },
                })
              }
            />
          </label>
        ))}
      </details>
      <div role="status">
        {message ||
          issues[0] ||
          "Review the origin, validate and save before running."}
      </div>
    </section>
  );
}
