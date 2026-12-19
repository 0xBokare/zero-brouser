import { lazy, Suspense, useRef } from "react";
import { blank, decode, problems, templates, type Plan } from "./studio";
import { RuntimeData } from "./RuntimeData";
import { OperationsPanel } from "./OperationsPanel";
import type { WorkflowStatus } from "../../shared/contracts";
const Studio = lazy(() =>
  import("./Studio").then((m) => ({ default: m.Studio })),
);
import { draftFor, requestPick } from "./insert";
import { ProgramSteps } from "./ProgramSteps";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useRequestScope } from "../components/useRequestScope";
import type {
  WorkflowLibraryRequest,
  ExpectedContext,
} from "../../shared/contracts";
const rowSchema = z.object({
  id: z.string().uuid(),
  workflow: z.looseObject({
    version: z.union([z.literal(1), z.literal(2)]),
    name: z.string(),
    origin: z.string(),
    steps: z.array(z.unknown()),
  }),
});
type Row = z.infer<typeof rowSchema>;
const starter = blank();
const legacy = {
  version: 1,
  name: "Local form test",
  origin: "http://127.0.0.1:8000",
  steps: [
    { action: "open", url: "http://127.0.0.1:8000/" },
    {
      action: "fill",
      target: { role: "textbox", name: "Name" },
      value: "Example User",
    },
    { action: "click", target: { role: "button", name: "Submit" } },
    { action: "waitText", value: "Submitted" },
  ],
};
export function WorkflowPanel({
  privateTab,
  context,
  onPrepare,
  onRecord,
  status,
  command,
  onPick,
}: {
  status?: WorkflowStatus | null;
  command: (s: string) => void;
  onPick: () => void;
  privateTab: boolean;
  context: ExpectedContext;
  onPrepare: (id: string, params: Record<string, string>) => void;
  onRecord: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [selected, setSelected] = useState<string | null>(null),
    [draft, setDraft] = useState(JSON.stringify(starter, null, 2)),
    [query, setQuery] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [confirmDelete, setConfirmDelete] = useState(false),
    [params, setParams] = useState<Record<string, string>>({});
  const [previous, setPrevious] = useState<{
    id: string | null;
    text: string;
  }>();
  const [visual, mode] = useState(true),
    [rollback, undoStack] = useState<string[]>([]),
    [forward, redoStack] = useState<string[]>([]);
  const [sort, sortBy] = useState(false),
    [favorites, favorite] = useState<string[]>([]);
  const fileInput = useRef<HTMLTextAreaElement>(null);
  const [pending, replace] = useState<Plan | null>(null);
  const [modified, stamp] = useState<Record<string, number>>({});
  const [recent, setRecent] = useState<string[]>([]);
  const [recovery, keep] = useState<{ id: string | null; text: string }>();
  const remember = () => {
    if (changed && draft !== JSON.stringify(starter, null, 2))
      keep({ id: selected, text: draft });
  };
  const [logs, setLogs] = useState<string[]>([]);
  useEffect(() => {
    if (
      !privateTab &&
      status &&
      ["cancelled", "failed", "completed", "revoked", "timed out"].includes(
        status.status,
      )
    ) {
      const item =
        status.operationId +
        " · " +
        status.status +
        " · " +
        status.completedSteps +
        " steps · " +
        status.elapsedMs +
        " ms";
      setLogs((old) => [item, ...old.filter((x) => x !== item)].slice(0, 20));
    }
  }, [status?.status, status?.operationId, privateTab]);
  function change(text: string, history = true) {
    if (text === draft) return;
    if (history) {
      undoStack((old) => [...old.slice(-29), draft]);
      redoStack([]);
    }
    setDraft(text);
    setParams({});
    setConfirmDelete(false);
    setNotice("Unsaved changes");
    setPrevious(undefined);
    void window.zero
      .workflowLibrary({ action: "invalidate" }, context)
      .catch(() => setNotice("Check tab and refresh review"));
  }
  function undo() {
    if (rollback.length) {
      redoStack((old) => [draft, ...old]);
      change(rollback[rollback.length - 1], false);
      undoStack(rollback.slice(0, -1));
    }
  }
  function redo() {
    if (forward.length) {
      undoStack((old) => [...old, draft]);
      change(forward[0], false);
      redoStack(forward.slice(1));
    }
  }
  function load(p: Plan) {
    setSelected(null);
    change(JSON.stringify(p, null, 2));
    mode(true);
    replace(null);
  }
  function validate() {
    try {
      const plan = JSON.parse(draft);
      if (plan.version === 2) {
        const warnings = problems(decode(draft));
        if (warnings.length) {
          setNotice(warnings.join(" · "));
          return;
        }
      }
      void operation(async (call) => {
        const r = z
          .object({ ok: z.boolean(), message: z.string().optional() })
          .parse(await call({ action: "validate", workflow: plan }));
        setNotice(r.ok ? "Schema valid." : "Schema error · " + r.message);
      }, "Validation unavailable");
    } catch {
      setNotice("Repair invalid JSON or unsupported blocks.");
    }
  }
  const scope = useRequestScope(
    context.tabId + ":" + context.documentId + ":" + privateTab,
  );
  async function operation(
    fn: (
      call: (request: WorkflowLibraryRequest) => Promise<unknown>,
    ) => Promise<void>,
    error: string,
  ) {
    const token = scope.begin();
    setBusy(true);
    const call = (request: WorkflowLibraryRequest) =>
      scope.run(token, () => window.zero.workflowLibrary(request, context));
    try {
      await fn(call);
    } catch {
      if (scope.current(token)) setNotice(error);
    } finally {
      if (scope.current(token)) setBusy(false);
    }
  }
  async function reload() {
    await operation(
      async (call) =>
        setRows(z.array(rowSchema).parse(await call({ action: "list" }))),
      "Workflow library unavailable",
    );
  }
  useEffect(() => {
    if (privateTab) return;
    const restore = () => {
      const cached = draftFor(context);
      setParams({});
      mode(true);
      setSelected(cached?.id || null);
      setDraft(cached?.text || JSON.stringify(starter, null, 2));
      setPrevious(cached?.undo);
      undoStack(
        cached?.undo
          ? [...(cached?.history || []).slice(-29), cached.undo.text]
          : cached?.history || [],
      );
      redoStack([]);
      setConfirmDelete(false);
      if (cached?.undo)
        setNotice("Inserted into draft. Save and prepare a new review.");
    };
    keep(undefined);
    setLogs([]);
    replace(null);
    setRecent([]);
    favorite([]);
    stamp({});
    restore();
    void reload();
    window.addEventListener("bowl-insert", restore);
    return () => window.removeEventListener("bowl-insert", restore);
  }, [context.tabId, context.documentId, privateTab]);
  useEffect(() => {
    if (privateTab) return;
    if (
      draft === JSON.stringify(starter, null, 2) &&
      !selected &&
      !previous &&
      !rollback.length
    )
      return;
    draftFor(context, {
      id: selected,
      text: draft,
      history: rollback,
      undo: previous,
    });
  }, [
    context.tabId,
    context.documentId,
    draft,
    selected,
    privateTab,
    previous,
  ]);
  function choose(row: Row) {
    setRecent((old) =>
      [row.id, ...old.filter((id) => id !== row.id)].slice(0, 10),
    );
    undoStack([]);
    redoStack([]);
    replace(null);
    setPrevious(undefined);
    setParams({});
    setSelected(row.id);
    setDraft(JSON.stringify(row.workflow, null, 2));
    setNotice("Loaded saved workflow");
    setConfirmDelete(false);
  }
  async function save(duplicate = false) {
    if (warning) {
      setNotice(warning);
      return;
    }
    await operation(async (call) => {
      const row = rowSchema.parse(
        await call({
          action: "save",
          id: duplicate ? null : selected,
          workflow: JSON.parse(draft),
        }),
      );
      setRows(z.array(rowSchema).parse(await call({ action: "list" })));
      stamp((old) => ({ ...old, [row.id]: Date.now() }));
      choose(row);
      setNotice("Saved locally. Review non-secret values before running.");
    }, "Save rejected: check definition and scope.");
  }
  async function importFile() {
    await operation(async (call) => {
      const result = await call({ action: "import" });
      if (result) {
        const row = rowSchema.parse(result);
        setRows(z.array(rowSchema).parse(await call({ action: "list" })));
        remember();
        choose(row);
        setNotice("Imported as data only. Review before executing.");
      } else setNotice("Import cancelled. Library unchanged.");
    }, "Import rejected or file unavailable.");
  }
  async function exportFile() {
    if (selected)
      await operation(async (call) => {
        if (await call({ action: "export", id: selected }))
          setNotice(
            "Saved workflow definition. Literal values may be sensitive.",
          );
      }, "Export failed.");
  }
  async function remove() {
    if (!selected) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await operation(async (call) => {
      await call({ action: "delete", id: selected });
      setRows(z.array(rowSchema).parse(await call({ action: "list" })));
      setSelected(null);
      keep({ id: null, text: draft });
      change(JSON.stringify(starter, null, 2));
      setConfirmDelete(false);
      setNotice("Workflow deleted.");
    }, "Delete failed.");
  }
  const current = rows.find((r) => r.id === selected);
  let changed = true,
    validJson = false,
    parameterNames: string[] = [];
  try {
    const value = JSON.parse(draft);
    validJson = typeof value === "object" && value !== null;
    changed = JSON.stringify(value) !== JSON.stringify(current?.workflow);
    const steps = z
      .array(
        z.object({
          valueFrom: z.string().optional(),
          then: z
            .array(z.object({ valueFrom: z.string().optional() }))
            .optional(),
          otherwise: z
            .array(z.object({ valueFrom: z.string().optional() }))
            .optional(),
        }),
      )
      .safeParse(value?.steps);
    if (steps.success)
      parameterNames = [
        ...new Set(
          steps.data
            .flatMap((s) => [
              s.valueFrom,
              ...(s.then || []).map((x) => x.valueFrom),
              ...(s.otherwise || []).map((x) => x.valueFrom),
            ])
            .filter((x): x is string => Boolean(x)),
        ),
      ];
    if (value?.version === 2)
      parameterNames = z
        .array(z.string())
        .max(8)
        .parse(value.inputs || []);
  } catch {}
  if (privateTab)
    return (
      <div className="settings-workspace">
        <h1>Workflows unavailable in private tabs</h1>
        <p>Switch to a normal tab to edit or execute saved automation.</p>
      </div>
    );
  let version = 0,
    warning = "",
    types: Record<string, string> = {};
  try {
    const p = JSON.parse(draft);
    version = p.version;
    types = p.inputTypes || {};
    if (version === 2) warning = problems(decode(draft))[0] || "";
  } catch {
    warning = "Repair JSON before continuing.";
  }
  const editable = version === 2 || !validJson;
  return (
    <div
      className="settings-workspace workflow-workspace"
      onKeyDown={(e) => {
        if (
          !e.ctrlKey ||
          e.altKey ||
          !(e.target instanceof HTMLElement) ||
          e.target.closest("input,textarea,select,[contenteditable]")
        )
          return;
        if (e.key === "s") {
          if (!busy && validJson && !warning) void save();
        } else if (e.key === "z") undo();
        else if (e.key === "y") redo();
        else if (e.key === "Enter") validate();
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <h1 className="workspace-heading">Automation Studio</h1>
      <p className="muted">
        Declarative JSON, not executable JavaScript. Saved definitions are local
        and unencrypted. Never include credentials or secret values.
      </p>
      <div className="workflow-actions">
        <button className="primary" onClick={() => replace(blank())}>
          Blank workflow
        </button>
        <button
          onClick={() => mode(true)}
          disabled={!editable}
          aria-pressed={editable && visual}
        >
          Visual
        </button>
        <button
          onClick={() => {
            mode(false);
            requestAnimationFrame(() => fileInput.current?.focus());
          }}
          aria-pressed={!editable || !visual}
        >
          JSON
        </button>
        <button disabled={!rollback.length} onClick={undo}>
          Undo
        </button>
        <button disabled={!forward.length} onClick={redo}>
          Redo
        </button>
        <button
          disabled={busy || !validJson || !!warning}
          onClick={() => void save()}
        >
          Save workflow
        </button>
        <button
          disabled={
            !selected ||
            changed ||
            !!warning ||
            busy ||
            parameterNames.some((k) => !params[k])
          }
          onClick={() => {
            if (selected) {
              onPrepare(
                selected,
                Object.fromEntries(parameterNames.map((k) => [k, params[k]])),
              );
              setParams({});
            }
          }}
        >
          Review and run
        </button>
        <span>{changed ? "Unsaved" : "Saved"}</span>
        <select
          aria-label="Workflow templates"
          value=""
          onChange={(e) => {
            if (e.target.value) replace(templates()[Number(e.target.value)]);
          }}
        >
          <option value="">Templates…</option>
          {templates().map((t, i) => (
            <option key={i} value={i}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      {pending && (
        <section className="settings-group">
          <strong>{pending.name}</strong>
          <p>{pending.description || "Start an empty v2 definition."}</p>
          <p>
            {pending.origin} · {pending.steps.map((s) => s.action).join(" → ")}{" "}
            · inputs {pending.inputs?.join(", ") || "none"}
          </p>
          <p>Replace the current draft? Runtime inputs will be cleared.</p>
          <button onClick={() => load(pending)}>Open editable copy</button>
          <button onClick={() => replace(null)}>Keep draft</button>
        </section>
      )}
      <p role="status">{notice}</p>
      {recovery && (
        <button
          disabled={busy}
          onClick={() => {
            const old = recovery;
            keep({ id: selected, text: draft });
            setSelected(old.id);
            change(old.text, false);
            undoStack([]);
            redoStack([]);
            setParams({});
            setPrevious(undefined);
            setConfirmDelete(false);
          }}
        >
          Recover previous draft
        </button>
      )}
      {editable && (
        <div hidden={!visual}>
          <Suspense fallback={<p>Loading canvas…</p>}>
            <Studio
              text={draft}
              ctx={context}
              status={
                !changed && status?.workflowId === selected ? status : null
              }
              change={change}
              load={replace}
              validate={validate}
              pick={(id) => {
                draftFor(context, {
                  id: selected,
                  text: draft,
                  history: rollback,
                  replace: id,
                });
                requestPick(context);
                onPick();
              }}
            />
          </Suspense>
        </div>
      )}
      {status && (
        <details>
          <summary>
            Execution · {status.status} · {status.currentStep} ·{" "}
            {status.elapsedMs} ms
          </summary>
          <OperationsPanel
            compact
            command={command}
            stop={() => command("stop")}
            status={status}
          />
          {logs.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </details>
      )}
      <details open={!editable}>
        <summary>Library and recorder</summary>
        <button onClick={() => sortBy(!sort)}>
          {sort ? "Recent first" : "Sort by name"}
        </button>
        {selected && (
          <button
            onClick={() =>
              favorite(
                favorites.includes(selected)
                  ? favorites.filter((k) => k !== selected)
                  : [...favorites, selected],
              )
            }
          >
            {favorites.includes(selected) ? "Unfavorite" : "Favorite"}
          </button>
        )}
        <div className="workflow-actions">
          <button
            className="primary"
            disabled={busy}
            onClick={() => {
              setSelected(null);
              change(JSON.stringify(legacy, null, 2));
              setNotice("New legacy workflow");
              setConfirmDelete(false);
            }}
          >
            New legacy workflow
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setSelected(null);
              setParams({});
              change(
                JSON.stringify(
                  {
                    version: 2,
                    name: "Reviewed example",
                    origin: "http://127.0.0.1:8765",
                    limits: { steps: 30, iterations: 10, ms: 30000 },
                    steps: [
                      {
                        action: "locate",
                        target: { role: "button" },
                        as: "buttons",
                        breakpoint: true,
                      },
                    ],
                  },
                  null,
                  2,
                ),
              );
              setNotice("Review the origin and steps before saving.");
            }}
          >
            New program
          </button>
          <button disabled={busy} onClick={onRecord}>
            Record manual actions
          </button>
          <button
            disabled={busy}
            onClick={() =>
              void operation(async (call) => {
                const value = await call({ action: "recording" });
                if (value) {
                  setSelected(null);
                  change(JSON.stringify(value, null, 2));
                  setNotice(
                    "Recording draft loaded. Replace placeholders and review before saving.",
                  );
                } else setNotice("No recording on this tab.");
              }, "Recording unavailable")
            }
          >
            Load recording draft
          </button>
          <button onClick={() => void importFile()} disabled={busy}>
            Import JSON
          </button>
          <button disabled={busy} onClick={() => void reload()}>
            Refresh
          </button>
        </div>
        <div className="settings-group">
          <label>
            Search library
            <input
              aria-label="Search workflows"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name or origin"
            />
          </label>
          {rows
            .slice()
            .sort(
              (a, b) =>
                Number(favorites.includes(b.id)) -
                  Number(favorites.includes(a.id)) ||
                (sort
                  ? a.workflow.name.localeCompare(b.workflow.name)
                  : (recent.includes(a.id) ? recent.indexOf(a.id) : 11) -
                    (recent.includes(b.id) ? recent.indexOf(b.id) : 11)),
            )
            .filter((r) =>
              (r.workflow.name + " " + r.workflow.origin)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((r) => (
              <button
                key={r.id}
                className="library-row"
                aria-current={r.id === selected ? "true" : undefined}
                disabled={busy}
                onClick={() => {
                  remember();
                  choose(r);
                }}
              >
                <strong>
                  {r.workflow.name}
                  {favorites.includes(r.id) ? " ★" : ""}
                </strong>
                {typeof r.workflow.description === "string" && (
                  <span>{r.workflow.description}</span>
                )}
                <span>
                  Validated on load
                  {modified[r.id]
                    ? " · saved " + new Date(modified[r.id]).toLocaleString()
                    : ""}
                </span>
                {status?.workflowId === r.id && (
                  <span>Last run · {status.status}</span>
                )}
                <span>
                  {r.workflow.origin} · {r.workflow.steps.length} steps
                </span>
              </button>
            ))}
          {!rows.length ? (
            <p className="muted">No saved workflows.</p>
          ) : !rows.some((r) =>
              (r.workflow.name + " " + r.workflow.origin)
                .toLowerCase()
                .includes(query.toLowerCase()),
            ) ? (
            <p className="muted">No matching workflows.</p>
          ) : null}
        </div>
      </details>
      <details open={!visual || !editable || !!previous}>
        <summary>Workflow JSON</summary>
        <div className="settings-group">
          <div className="flex justify-between">
            <button
              disabled={!validJson}
              onClick={() => change(JSON.stringify(JSON.parse(draft), null, 2))}
            >
              Format
            </button>
            {previous && (
              <button
                onClick={() => {
                  setSelected(previous.id);
                  setDraft(previous.text);
                  setParams({});
                  setPrevious(undefined);
                  draftFor(context, previous);
                  setNotice("Insertion undone");
                }}
              >
                Undo insertion
              </button>
            )}
            <span className="muted">
              {validJson ? "JSON syntax valid" : "Invalid JSON"} ·{" "}
              {changed ? "Unsaved changes" : "Saved"}
            </span>
          </div>
          {!busy && (
            <ProgramSteps draft={draft} update={(text) => change(text)} />
          )}
          {!visual && <JsonReview text={draft} />}
          <textarea
            ref={fileInput}
            className="workflow-editor"
            aria-label="Workflow JSON"
            disabled={busy}
            spellCheck={false}
            value={draft}
            maxLength={65536}
            onChange={(e) => {
              change(e.target.value);
            }}
          />
        </div>
      </details>
      {parameterNames.length > 0 && (
        <div className="settings-group">
          <h2>Runtime parameters (not saved)</h2>
          {parameterNames.map((name) => (
            <label key={name}>
              {name}
              {types[name] === "array" && (
                <RuntimeData
                  bind={(v) => setParams((old) => ({ ...old, [name]: v }))}
                />
              )}
              <input
                type="password"
                autoComplete="off"
                maxLength={512}
                value={params[name] || ""}
                onChange={(e) =>
                  setParams((old) => ({ ...old, [name]: e.target.value }))
                }
              />
            </label>
          ))}
        </div>
      )}
      <div className="workflow-actions">
        <button
          disabled={
            !validJson ||
            busy ||
            !draft.includes("REPLACE_WITH_NON_SECRET_VALUE")
          }
          onClick={() => {
            try {
              const value = JSON.parse(draft);
              let count = 0;
              const convert = (steps: unknown[]): unknown[] =>
                steps.map((item) => {
                  if (!item || typeof item !== "object") return item;
                  const s = item as Record<string, unknown>;
                  if (s.action === "ifText")
                    return {
                      ...s,
                      then: Array.isArray(s.then) ? convert(s.then) : s.then,
                      ...(Array.isArray(s.otherwise)
                        ? { otherwise: convert(s.otherwise) }
                        : {}),
                    };
                  if (
                    (s.action === "fill" || s.action === "select") &&
                    s.value === "REPLACE_WITH_NON_SECRET_VALUE"
                  ) {
                    const { value: _, ...rest } = s;
                    return { ...rest, valueFrom: "recordedValue" + ++count };
                  }
                  return item;
                });
              if (!Array.isArray(value.steps)) throw Error();
              change(
                JSON.stringify(
                  { ...value, steps: convert(value.steps) },
                  null,
                  2,
                ),
              );
              setParams({});
              setNotice(
                "Converted placeholders to runtime parameters. Review and save.",
              );
            } catch {
              setNotice("Invalid workflow JSON");
            }
          }}
        >
          Convert recorded placeholders
        </button>
        <button
          disabled={!validJson || busy}
          onClick={() =>
            void operation(async (call) => {
              const result = z
                .object({ ok: z.boolean(), message: z.string().optional() })
                .parse(
                  await call({
                    action: "validate",
                    workflow: JSON.parse(draft),
                  }),
                );
              setNotice(
                result.ok ? "Schema valid." : "Schema error: " + result.message,
              );
            }, "Validation unavailable")
          }
        >
          Validate schema
        </button>
        <button
          className="primary"
          disabled={busy || !validJson}
          onClick={() => void save()}
        >
          Save
        </button>
        <button
          disabled={busy || !validJson || !!warning}
          onClick={() => void save(true)}
        >
          Duplicate
        </button>
        <button
          disabled={busy || !selected || changed}
          onClick={() => void exportFile()}
        >
          Export JSON
        </button>
        <button disabled={busy || !selected} onClick={() => void remove()}>
          {confirmDelete ? "Confirm delete" : "Delete"}
        </button>
        <button
          className="primary"
          disabled={
            busy ||
            !selected ||
            changed ||
            !!warning ||
            parameterNames.some((n) => !params[n])
          }
          onClick={() => {
            if (selected) {
              onPrepare(
                selected,
                Object.fromEntries(parameterNames.map((n) => [n, params[n]])),
              );
              setParams({});
            }
          }}
        >
          Prepare run
        </button>
      </div>
      {selected && !changed && version === 2 && (
        <details>
          <summary>Paired SDK snippets</summary>
          <p>
            Use an explicitly paired browser. Only eligible saved plans without
            runtime inputs are supported.
          </p>
          {[
            'job = browser.run_workflow("' + selected + '")',
            'const job = await browser.runWorkflow("' + selected + '");',
          ].map((line) => (
            <p key={line}>
              <code>{line}</code>{" "}
              <button onClick={() => void window.zero.copy(line)}>
                Copy snippet
              </button>
            </p>
          ))}
        </details>
      )}
      <p className="muted">
        Review opens the target page. Check its origin and each requested
        action.
      </p>
    </div>
  );
}

function JsonReview({ text }: { text: string }) {
  try {
    JSON.parse(text);
  } catch (e) {
    const offset = Number(/position (\d+)/.exec(String(e))?.[1] ?? text.length);
    const lines = text.slice(0, offset).split("\n");
    return (
      <p role="alert">
        Check line {lines.length}, column {lines.at(-1)!.length + 1}.
      </p>
    );
  }
  // Only render a bounded preview, always as escaped React text.
  const parts = text
    .slice(0, 8192)
    .split(
      /("(?:[^"\\]|\\.)*"\s*:?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    );
  return (
    <details>
      <summary>
        Highlighted JSON{text.length > 8192 ? " · first 8192 characters" : ""}
      </summary>
      <pre style={{ maxHeight: 220, overflow: "auto" }}>
        {parts.map((x, i) =>
          i % 2 ? (
            <span
              key={i}
              style={{
                color: x.endsWith(":")
                  ? "var(--focus)"
                  : x.startsWith('"')
                    ? "var(--text)"
                    : "var(--muted)",
                fontWeight: x.endsWith(":") ? 700 : 400,
              }}
            >
              {x}
            </span>
          ) : (
            x
          ),
        )}
      </pre>
    </details>
  );
}
