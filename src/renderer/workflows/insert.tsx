import { useEffect, useState } from "react";
import type { ExpectedContext } from "../../shared/contracts";
type Draft = { id: string | null; text: string; undo?: Draft };
type Plan = {
  version: number;
  name: string;
  origin: string;
  steps: unknown[];
  inputs?: string[];
};
type Saved = { id: string; workflow: Plan };
type Check = {
  count: number;
  match: boolean;
  origin: string;
  tag: string;
  actions: string[];
};
const drafts = new Map<string, Draft>();
export function draftFor(ctx: ExpectedContext, value?: Draft) {
  const key = ctx.tabId + "/" + ctx.documentId;
  if (value) {
    for (const old of drafts.keys())
      if (old.startsWith(ctx.tabId + "/") && old !== key) drafts.delete(old);
    if (drafts.size >= 24 && !drafts.has(key))
      drafts.delete([...drafts.keys()][0]);
    drafts.set(key, value);
  }
  return drafts.get(key);
}
export function Insert({
  ctx,
  node,
  locators,
  request,
  close,
}: {
  ctx: ExpectedContext;
  node: string;
  locators: string[];
  request: (s: string) => Promise<unknown>;
  close: () => void;
}) {
  const prior = draftFor(ctx);
  const [list, setList] = useState<Saved[]>([]),
    [choice, choose] = useState(prior ? "draft" : "new"),
    [name, setName] = useState("Inspected controls"),
    [locator, setLocator] = useState(locators[0]),
    [check, setCheck] = useState<Check>(),
    [op, setOp] = useState("locate"),
    [key, setKey] = useState("matches"),
    [pos, setPos] = useState(-1),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const bind = async () =>
    (await request(
      "dom bind " + node + " " + JSON.stringify(locator),
    )) as Check;
  useEffect(() => {
    let disposed = false;
    setCheck(undefined);
    setNotice("");
    Promise.all([bind(), window.zero.workflowLibrary({ action: "list" }, ctx)])
      .then(([c, rows]) => {
        if (!disposed) {
          setCheck(c);
          setList(
            (rows as Saved[]).filter(
              (r) => r.workflow.version === 2 && r.workflow.origin === c.origin,
            ),
          );
        }
      })
      .catch(() => {
        if (!disposed)
          setNotice(
            "Choose another locator or refresh a permitted control in the main page.",
          );
      });
    return () => {
      disposed = true;
    };
  }, [locator]);
  let plan: Plan | undefined;
  const saved = list.find((r) => r.id === choice);
  try {
    plan =
      choice === "draft"
        ? JSON.parse(prior?.text || "")
        : saved?.workflow || {
            version: 2,
            name,
            origin: check?.origin || "",
            steps: [],
            limits: { steps: 50, iterations: 10, ms: 30000 },
          };
  } catch {
    plan = undefined;
  }
  const target = JSON.parse(locator);
  const step =
    op === "extract"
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
  const length = Array.isArray(plan?.steps) ? plan.steps.length : 0;
  async function insert() {
    setBusy(true);
    try {
      if (
        !plan ||
        plan.version !== 2 ||
        !Array.isArray(plan.steps) ||
        plan.origin !== check?.origin
      )
        throw Error("Choose an editable v2 workflow on this origin.");
      const next = { ...plan, steps: [...plan.steps] };
      next.steps.splice(pos < 0 ? length : pos, 0, step);
      if (["fill", "select"].includes(op))
        next.inputs = [...new Set([...(plan.inputs || []), key])];
      const validation = (await window.zero.workflowLibrary(
        { action: "validate", workflow: next },
        ctx,
      )) as { ok: boolean; message?: string };
      if (!validation.ok) throw Error(validation.message || "Invalid step");
      const live = await bind();
      if (
        !live.match ||
        live.origin !== plan.origin ||
        (!["wait", "assert", "locate", "read", "extract"].includes(op) &&
          !live.actions.includes(op))
      )
        throw Error("Target changed. Refresh the selection.");
      if (prior && choice !== "draft" && prior.text !== draftFor(ctx)?.text)
        throw Error("Editor changed. Reopen selection.");
      const undo = prior || {
        id: saved?.id || null,
        text: JSON.stringify(plan, null, 2),
      };
      draftFor(ctx, {
        id: choice === "draft" ? prior?.id || null : saved?.id || null,
        text: JSON.stringify(next, null, 2),
        undo: { id: undo.id, text: undo.text },
      });
      window.dispatchEvent(new Event("bowl-insert"));
      await window.zero.layout({ action: "tool", tool: "workflows" });
      close();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Cannot insert step.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      role="dialog"
      aria-label="Add to Workflow"
      className="settings-group"
    >
      <strong>Add to Workflow · {check?.tag}</strong>
      <label>
        Target
        <select
          value={locator}
          onChange={(e) => {
            setLocator(e.target.value);
            setOp("locate");
          }}
        >
          {locators.map((q) => (
            <option key={q}>{q}</option>
          ))}
        </select>
      </label>
      <p>
        {check
          ? check.count +
            " matches · " +
            (check.match ? "identity verified" : "choose another locator")
          : "Checking…"}
      </p>
      <label>
        Workflow
        <select
          value={choice}
          onChange={(e) => {
            choose(e.target.value);
            setPos(-1);
          }}
        >
          {prior && <option value="draft">Current editor</option>}
          <option value="new">New workflow</option>
          {list.map((r) => (
            <option key={r.id} value={r.id}>
              {r.workflow.name}
            </option>
          ))}
        </select>
      </label>
      {choice === "new" && (
        <input
          aria-label="New workflow name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <label>
        Operation
        <select
          value={op}
          onChange={(e) => {
            setOp(e.target.value);
            setKey(
              ["fill", "select"].includes(e.target.value)
                ? "inputValue"
                : "matches",
            );
          }}
        >
          {[
            "locate",
            "wait",
            "assert",
            ...(!["input", "select", "textarea"].includes(check?.tag || "")
              ? ["read"]
              : []),
            ...(check?.actions || []).filter((a) =>
              [
                "click",
                "focus",
                "fill",
                "clear",
                "select",
                "check",
                "uncheck",
              ].includes(a),
            ),
          ].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </label>
      {["locate", "read", "fill", "select"].includes(op) && (
        <label>
          {["fill", "select"].includes(op)
            ? "Masked runtime input name"
            : "Output variable"}
          <input value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
      )}
      <label>
        Position
        <select value={pos} onChange={(e) => setPos(Number(e.target.value))}>
          <option value="-1">Append</option>
          {Array.from({ length }, (_, i) => (
            <option key={i} value={i}>
              Before {i + 1}
            </option>
          ))}
        </select>
      </label>
      <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
        {JSON.stringify(step, null, 2)}
      </pre>
      <p role="status">{notice}</p>
      <button disabled={busy || !check?.match} onClick={() => void insert()}>
        Insert into editor
      </button>
      <button onClick={close}>Cancel</button>
    </section>
  );
}
