// An ordered block is the only source of edges. Editor IDs never enter a plan.
export type NodeSpec = { action: string; [key: string]: any };
export type Plan = {
  version: 2;
  name: string;
  origin: string;
  description?: string;
  inputs?: string[];
  inputTypes?: Record<string, string>;
  limits: { steps: number; iterations: number; ms: number };
  steps: NodeSpec[];
};
export const groups = {
  Control: "wait assert return stop log",
  Elements:
    "locate read scan click fill clear select check uncheck focus scroll open",
  Data: "set extract",
  Logic: "if repeat forEach forMatches while break continue",
};
export const labels: Record<string, string> = {
  wait: "Wait for condition",
  assert: "Assert condition",
  return: "Return result",
  stop: "Stop",
  log: "Masked log",
  locate: "Count matches",
  read: "Read property",
  scan: "Discover controls",
  click: "Click",
  fill: "Fill",
  clear: "Clear",
  select: "Select option",
  check: "Check",
  uncheck: "Uncheck",
  focus: "Focus",
  scroll: "Scroll page",
  open: "Navigate",
  set: "Set variable",
  extract: "Extract data",
  if: "If / Else",
  repeat: "Repeat",
  forEach: "For each item",
  forMatches: "For each match",
  while: "While",
  break: "Break",
  continue: "Continue",
};
export const origin = "http://127.0.0.1:8765";
export function blank(): Plan {
  return {
    version: 2,
    name: "Untitled workflow",
    origin,
    limits: { steps: 50, iterations: 20, ms: 60000 },
    steps: [],
  };
}
const target = { role: "button", name: "Run fixture" };
const field = { role: "textbox", name: "Search fixture" };
export function create(action: string): NodeSpec {
  if (!Object.hasOwn(labels, action)) throw Error("Unknown operation");
  const binding = { from: "sample" },
    when = { is: "visible", target: { ...target } },
    body = [{ action: "log" }];
  const defaults: Record<string, object> = {
    wait: { when, timeoutMs: 5000 },
    assert: { when },
    if: { when, then: body, otherwise: [{ action: "stop" }] },
    locate: { target, as: "matches" },
    read: { target, as: "result", property: "text" },
    open: { url: origin + "/" },
    scroll: { direction: "bottom" },
    fill: { target: field, value: binding },
    select: { target: { role: "combobox" }, value: binding },
    set: { as: "sample", value: { literal: "demo" } },
    return: { value: { literal: true } },
    extract: { kind: "table" },
    repeat: { count: 2, steps: body },
    while: { when, count: 2, steps: body },
    forEach: {
      as: "row",
      count: 2,
      value: { literal: ["one", "two"] },
      steps: body,
    },
    forMatches: { as: "item", target, count: 2, steps: body },
  };
  return structuredClone({
    action,
    ...(defaults[action] ||
      (["click", "focus", "clear", "check", "uncheck"].includes(action)
        ? { target }
        : {})),
  });
}
export type Vertex = {
  id: string;
  index: number;
  step: NodeSpec;
  list: NodeSpec[];
  depth: number;
  ordinal: number;
  edge: string;
};
export function graph(plan: Plan) {
  const vertices: Vertex[] = [],
    seen = new Set();
  function walk(list: NodeSpec[], path: string, depth: number, edge: string) {
    if (depth > 8 || !Array.isArray(list))
      throw Error("Unsupported block. Use JSON.");
    list.forEach((step, index) => {
      const id = path + "." + index;
      if (
        !step ||
        typeof step.action !== "string" ||
        !Object.hasOwn(labels, step.action) ||
        seen.has(step) ||
        vertices.length >= 120
      )
        throw Error("Unsupported node, cycle or oversized draft at " + id);
      seen.add(step);
      vertices.push({
        id,
        index,
        step,
        list,
        depth,
        ordinal: vertices.length + 1,
        edge: index ? "Next" : edge,
      });
      for (const k of ["then", "otherwise", "steps"])
        if (step[k] !== undefined) {
          if (
            k === "steps"
              ? !["repeat", "forEach", "forMatches", "while"].includes(
                  step.action,
                )
              : step.action !== "if"
          )
            throw Error("Invalid connection at " + id);
          walk(
            step[k],
            id + "." + k,
            depth + 1,
            k === "steps" ? "Loop" : k === "then" ? "Yes" : "No",
          );
        }
    });
  }
  walk(plan.steps, "steps", 1, "Start");
  return vertices;
}
export function decode(text: string): Plan {
  if (text.length > 65536) throw Error("Draft is too large");
  const p = JSON.parse(text);
  if (
    p?.version !== 2 ||
    typeof p.name !== "string" ||
    typeof p.origin !== "string" ||
    !p.limits ||
    typeof p.limits !== "object" ||
    (p.inputs !== undefined &&
      (!Array.isArray(p.inputs) ||
        p.inputs.some((k: unknown) => typeof k !== "string")))
  )
    throw Error("Use JSON for legacy or unsupported workflows");
  const stack = [[p, 0] as [any, number]];
  let size = 0;
  while (stack.length) {
    const [v, d] = stack.pop()!;
    if (
      ++size > 4096 ||
      d > 16 ||
      (typeof v === "number" && !Number.isFinite(v))
    )
      throw Error("Value outside editor limits");
    if (v && typeof v === "object")
      for (const [key, x] of Object.entries(v)) {
        if (["constructor", "prototype", "__proto__"].includes(key))
          throw Error("Unsafe field");
        stack.push([x, d + 1]);
      }
  }
  graph(p);
  return p;
}
export function move(plan: Plan, from: string, to: string, slot = "after") {
  const copy = structuredClone(plan),
    nodes = graph(copy),
    a = nodes.find((n) => n.id === from),
    b = nodes.find((n) => n.id === to);
  if (
    !a ||
    !b ||
    from === to ||
    to.startsWith(from + ".") ||
    !["before", "after", "then", "otherwise", "steps"].includes(slot)
  )
    throw Error("Invalid connection");
  a.list.splice(a.index, 1);
  if (slot === "before" || slot === "after")
    b.list.splice(b.list.indexOf(b.step) + Number(slot === "after"), 0, a.step);
  else {
    if (!Array.isArray(b.step[slot])) throw Error("Missing block");
    b.step[slot].push(a.step);
  }
  if (graph(copy).length !== nodes.length) throw Error("Disconnected node");
  return copy;
}
export function problems(plan: Plan) {
  const out: string[] = [],
    nodes = graph(plan);
  if (!nodes.length) out.push("Add a step");
  if (nodes.length > 30)
    out.push("Draft only · 30 executable source nodes maximum");
  function visit(list: NodeSpec[], scope: Set<string>, loop: boolean) {
    for (const s of list) {
      const v = nodes.find((n) => n.step === s)!,
        prefix = "Step " + v.ordinal + " · ";
      if (v.depth > 4) out.push(prefix + "too deeply nested");
      if (!loop && ["break", "continue"].includes(s.action))
        out.push(prefix + "requires a loop");
      if (
        s.count !== undefined &&
        (!Number.isInteger(s.count) || s.count < 1 || s.count > 20)
      )
        out.push(prefix + "use 1–20 iterations");
      function refs(x: any) {
        if (!x || typeof x !== "object") return;
        if (Object.hasOwn(x, "literal")) return;
        if (typeof x.from === "string" && !scope.has(x.from))
          out.push(prefix + "undefined variable " + x.from);
        if (x.ref !== undefined)
          out.push(prefix + "replace temporary reference");
        Object.values(x).forEach(refs);
      }
      refs(s.value);
      refs(s.target);
      refs(s.when);
      if (s.then) {
        const yes = visit(s.then, new Set(scope), loop),
          no = visit(s.otherwise || [], new Set(scope), loop);
        yes.forEach((k) => {
          if (no.has(k)) scope.add(k);
        });
      }
      if (s.steps) {
        const inner = new Set(scope);
        if (s.as) inner.add(s.as);
        visit(s.steps, inner, true);
        // A positive repeat executes its body at least once unless control exits early.
        const exits = (body: NodeSpec[]): boolean =>
          body.some(
            (x) =>
              ["break", "continue"].includes(x.action) ||
              exits(x.then || []) ||
              exits(x.otherwise || []),
          );
        if (s.action === "repeat" && s.count > 0 && !exits(s.steps))
          inner.forEach((k) => scope.add(k));
      } else if (s.as) scope.add(s.as);
    }
    return scope;
  }
  visit(plan.steps, new Set(plan.inputs), false);
  return out;
}
export function templates() {
  const fill = create("fill"),
    click = create("click"),
    wait = {
      action: "wait",
      when: { is: "text", value: "Processed" },
      timeoutMs: 5000,
    };
  const sample = (
    name: string,
    description: string,
    steps: NodeSpec[],
    inputs: string[] = [],
  ): Plan => ({ ...blank(), name, description, steps, inputs });
  return [
    sample("Read a control", "Read the visible button text into result.", [
      create("read"),
    ]),
    sample("Discover controls", "Refresh the permitted control scan.", [
      create("scan"),
    ]),
    sample("Local links", "Create a links dataset for reviewed export.", [
      { action: "extract", kind: "links" },
    ]),
    sample("Local table", "Read the processed samples into Datasets.", [
      create("extract"),
    ]),
    sample(
      "Fill the form",
      "Supply one alphanumeric sample and approve each write.",
      [fill, click, wait],
      ["sample"],
    ),
    sample(
      "Process records",
      "On a fresh local demo, approve two submissions.",
      [
        {
          ...create("forEach"),
          steps: [{ ...fill, value: { from: "row" } }, click, wait],
        },
        {
          action: "wait",
          when: { is: "text", value: "Result two" },
          timeoutMs: 5000,
        },
      ],
    ),
    sample("Wait for results", "Submit a sample within five seconds.", [wait]),
    sample("Check the form", "Assert that the Run fixture button is visible.", [
      create("assert"),
    ]),
    sample(
      "Review a branch",
      "Pause on a visible control and step through the condition.",
      [{ ...create("if"), breakpoint: true }],
    ),
    sample(
      "Debug a failed check",
      "Step through the deliberately false assertion.",
      [{ action: "assert", when: { is: "missing", target }, breakpoint: true }],
    ),
  ];
}

export function inserted(
  op: string,
  target: Record<string, unknown>,
  key: string,
) {
  return op === "extract"
    ? { action: op, kind: "table" }
    : ["wait", "assert"].includes(op)
      ? {
          action: op,
          when: { is: "visible", target },
          ...(op === "wait" ? { timeoutMs: 5000 } : {}),
        }
      : {
          action: op,
          target,
          ...(["fill", "select"].includes(op)
            ? { value: { from: key } }
            : op === "locate"
              ? { as: key }
              : op === "read"
                ? { as: key, property: "text" }
                : {}),
        };
}

// A condition reports the side it did not take. Descendants keep their
// recorded results from earlier iterations in the event log.
export function nodeState(
  id: string,
  events: { nodePath?: string; status: string; skippedBranch?: string }[],
) {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.nodePath === id) return e.status;
    if (e.skippedBranch && id.startsWith(e.skippedBranch + "."))
      return "skipped";
  }
  return "";
}
