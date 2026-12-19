import { useState } from "react";
import { create, labels, type NodeSpec } from "./studio";
import { resultSchema, type ExpectedContext } from "../../shared/contracts";

type Obj = Record<string, any>;
type Update = (s: Obj) => void;
function Select({
  title,
  options,
  value,
  set,
}: {
  title: string;
  options: string[];
  value: string;
  set: (x: string) => void;
}) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
function Text({
  title,
  value,
  set,
  variable = false,
}: {
  title: string;
  value: any;
  set: (x: string) => void;
  variable?: boolean;
}) {
  return (
    <label>
      {title}
      <input
        list={variable ? "studio-vars" : undefined}
        maxLength={512}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function NumberBox({
  title,
  value,
  set,
  max = 20,
  min = 1,
}: {
  title: string;
  value: number;
  set: (n: number) => void;
  max?: number;
  min?: number;
}) {
  return (
    <label>
      {title}
      <input
        type="number"
        value={Number.isFinite(value) ? value : ""}
        min={min}
        max={max}
        onChange={(e) => set(Number(e.target.value))}
      />
    </label>
  );
}
function Binding({
  value,
  set,
  onlyRef = false,
}: {
  value: Obj;
  set: Update;
  onlyRef?: boolean;
}) {
  const kind =
    "from" in value
      ? "variable"
      : value.join
        ? "join"
        : Array.isArray(value.literal)
          ? "array"
          : value.literal === null
            ? "null"
            : typeof value.literal;
  return (
    <fieldset>
      {!onlyRef && (
        <Select
          title="Source"
          options={[
            "variable",
            "string",
            "number",
            "boolean",
            "null",
            "array",
            "object",
            "join",
          ]}
          value={kind}
          set={(k) =>
            set(
              k === "variable"
                ? { from: "sample" }
                : k === "join"
                  ? { join: ["", { from: "sample" }] }
                  : {
                      literal: (
                        {
                          string: "",
                          number: 0,
                          boolean: true,
                          null: null,
                          array: [],
                          object: {},
                        } as Obj
                      )[k],
                    },
            )
          }
        />
      )}
      {kind === "variable" ? (
        <>
          <Text
            title="Variable"
            variable
            value={value.from}
            set={(from) => set({ ...value, from })}
          />
          <Text
            title="Optional field"
            value={value.field}
            set={(field) =>
              set(field ? { from: value.from, field } : { from: value.from })
            }
          />
        </>
      ) : kind === "join" ? (
        value.join.map((item: any, i: number) => (
          <Text
            key={i}
            title={typeof item === "string" ? "Text" : "Variable"}
            variable={typeof item !== "string"}
            value={typeof item === "string" ? item : item.from}
            set={(v) =>
              set({
                join: value.join.map((x: any, j: number) =>
                  j !== i
                    ? x
                    : typeof item === "string"
                      ? v
                      : { ...item, from: v },
                ),
              })
            }
          />
        ))
      ) : kind === "boolean" ? (
        <Select
          title="Value"
          options={["true", "false"]}
          value={String(value.literal)}
          set={(v) => set({ literal: v === "true" })}
        />
      ) : kind === "string" ? (
        <Text
          title="Public value only"
          value={value.literal}
          set={(literal) => set({ literal })}
        />
      ) : kind === "number" ? (
        <NumberBox
          title="Value"
          min={-1e9}
          max={1e9}
          value={value.literal}
          set={(literal) => set({ literal })}
        />
      ) : (
        kind !== "null" && (
          <small>
            Use JSON for a public constant or bind a typed runtime input.
          </small>
        )
      )}
    </fieldset>
  );
}
export function Locator({
  target,
  set,
  ctx,
}: {
  target: Obj;
  set: Update;
  ctx: ExpectedContext;
}) {
  const keys = [
    "name",
    "role",
    "label",
    "id",
    "placeholder",
    "text",
    "testId",
    "alt",
    "title",
    "css",
  ];
  const [message, say] = useState(""),
    [pending, lock] = useState(false);
  async function preview(highlight: boolean) {
    lock(true);
    try {
      const result = resultSchema.parse(
        await window.zero.command(
          "locator preview " + JSON.stringify(JSON.stringify(target)),
          ctx,
        ),
      );
      if (!result.ok || !Array.isArray(result.data)) throw Error();
      const rows = result.data;
      say(
        rows.length +
          " matches" +
          (rows.length > 1 ? " · narrow the locator" : ""),
      );
      if (
        highlight &&
        rows.length === 1 &&
        typeof rows[0].id === "string" &&
        /^@[a-f0-9]+-[a-z0-9]+$/.test(rows[0].id)
      ) {
        const r = resultSchema.parse(
          await window.zero.command("element highlight " + rows[0].id, ctx),
        );
        if (!r.ok) throw Error();
      }
    } catch {
      say("Preview unavailable. Check the visible page and locator.");
    } finally {
      lock(false);
    }
  }
  const used = keys.filter((k) => k in target);
  return (
    <fieldset>
      <legend>Target</legend>
      {used.map((k) => (
        <div className="studio-pair" key={k}>
          <Text
            title={k}
            value={target[k]}
            set={(v) => set({ ...target, [k]: v })}
          />
          <button
            aria-label={"Remove " + k}
            onClick={() => {
              const next = { ...target };
              delete next[k];
              set(next);
            }}
          >
            ×
          </button>
        </div>
      ))}
      <Select
        title="Add filter"
        value="Choose"
        options={["Choose", ...keys.filter((k) => !used.includes(k))]}
        set={(k) => {
          if (k !== "Choose") set({ ...target, [k]: "" });
        }}
      />
      {["visible", "enabled", "partial", "ignoreCase"].map((key) => (
        <Select
          key={key}
          title={key}
          options={["Any", "Yes", "No"]}
          value={target[key] === undefined ? "Any" : target[key] ? "Yes" : "No"}
          set={(v) => {
            const q = { ...target };
            if (v === "Any") delete q[key];
            else q[key] = v === "Yes";
            set(q);
          }}
        />
      ))}
      <button disabled={pending} onClick={() => void preview(false)}>
        Preview
      </button>{" "}
      <button disabled={pending} onClick={() => void preview(true)}>
        Highlight
      </button>
      <p role="status">{message}</p>
    </fieldset>
  );
}
function Condition({
  value: c,
  set,
  ctx,
  allowCompare,
  depth = 0,
}: {
  value: Obj;
  set: Update;
  ctx: ExpectedContext;
  allowCompare: boolean;
  depth?: number;
}) {
  const kind = c.is || ["all", "any", "not"].find((k) => k in c) || "compare";
  const states = [
    "exists",
    "missing",
    "visible",
    "hidden",
    "enabled",
    "disabled",
    "count",
  ];
  const preset = { is: "visible", target: { role: "button" } };
  return (
    <fieldset>
      <legend>Condition</legend>
      <Select
        title="Test"
        value={kind}
        options={[
          ...states,
          "text",
          "noText",
          "url",
          "ready",
          ...(depth < 2 ? ["all", "any", "not"] : []),
          ...(allowCompare ? ["compare"] : []),
        ]}
        set={(k) =>
          set(
            k === "compare"
              ? { op: "eq", left: { from: "sample" }, right: { literal: "" } }
              : k === "not"
                ? { not: preset }
                : ["all", "any"].includes(k)
                  ? { [k]: [preset] }
                  : states.includes(k)
                    ? {
                        is: k,
                        target: preset.target,
                        ...(k === "count" ? { value: 1 } : {}),
                      }
                    : { is: k, value: k === "ready" ? "complete" : "" },
          )
        }
      />
      {c.target && (
        <Locator
          target={c.target}
          ctx={ctx}
          set={(target) => set({ ...c, target })}
        />
      )}
      {kind === "count" ? (
        <NumberBox
          title="Expected"
          value={c.value}
          min={0}
          max={500}
          set={(value) => set({ ...c, value })}
        />
      ) : kind === "ready" ? (
        <Select
          title="Document"
          value={c.value}
          options={["loading", "interactive", "complete"]}
          set={(value) => set({ ...c, value })}
        />
      ) : typeof c.value === "string" ? (
        <Text
          title="Expected"
          value={c.value}
          set={(value) => set({ ...c, value })}
        />
      ) : null}
      {c.op && (
        <>
          <Binding value={c.left} set={(left) => set({ ...c, left })} />
          <Select
            title="Operator"
            value={c.op}
            options={[
              "eq",
              "ne",
              "lt",
              "le",
              "gt",
              "ge",
              "contains",
              "starts",
              "ends",
              "empty",
              "nonempty",
            ]}
            set={(op) => set({ ...c, op })}
          />
          <Binding value={c.right} set={(right) => set({ ...c, right })} />
        </>
      )}
      {c.not && (
        <Condition
          ctx={ctx}
          value={c.not}
          set={(not) => set({ not })}
          depth={depth + 1}
          allowCompare={false}
        />
      )}
      {["any", "all"].includes(kind) && (
        <>
          {c[kind].map((v: Obj, i: number) => (
            <div key={i}>
              <Condition
                ctx={ctx}
                value={v}
                allowCompare={false}
                depth={depth + 1}
                set={(next) =>
                  set({
                    [kind]: c[kind].map((w: Obj, j: number) =>
                      i === j ? next : w,
                    ),
                  })
                }
              />
              <button
                disabled={c[kind].length < 2}
                onClick={() =>
                  set({
                    [kind]: c[kind].filter((_: Obj, j: number) => i !== j),
                  })
                }
              >
                Remove test
              </button>
            </div>
          ))}
          <button
            disabled={c[kind].length >= 5}
            onClick={() => set({ [kind]: [...c[kind], preset] })}
          >
            Add test
          </button>
        </>
      )}
    </fieldset>
  );
}
export function Properties({
  step: s,
  set,
  ctx,
}: {
  step: NodeSpec;
  set: (x: NodeSpec) => void;
  ctx: ExpectedContext;
}) {
  const patch = (p: Obj) => set({ ...s, ...p });
  return (
    <>
      <strong>{labels[s.action]}</strong>
      <label>
        <input
          type="checkbox"
          checked={!!s.breakpoint}
          onChange={(e) => patch({ breakpoint: e.target.checked })}
        />{" "}
        Breakpoint
      </label>
      {"as" in s && (
        <Text
          title={s.steps ? "Loop item" : "Output variable"}
          value={s.as}
          set={(as) => patch({ as })}
        />
      )}
      {s.target && (
        <Locator
          ctx={ctx}
          target={s.target}
          set={(target) => patch({ target })}
        />
      )}
      {s.value && (
        <Binding
          onlyRef={["fill", "select"].includes(s.action)}
          value={s.value}
          set={(value) => patch({ value })}
        />
      )}
      {s.when && (
        <Condition
          ctx={ctx}
          value={s.when}
          allowCompare={s.action !== "wait"}
          set={(when) => patch({ when })}
        />
      )}
      {"count" in s && (
        <NumberBox
          title="Iteration limit"
          value={s.count}
          set={(count) => patch({ count })}
        />
      )}
      {"timeoutMs" in s && (
        <NumberBox
          title="Timeout (ms)"
          value={s.timeoutMs}
          min={100}
          max={15000}
          set={(timeoutMs) => patch({ timeoutMs })}
        />
      )}
      {s.action === "open" && (
        <Text
          title="Final same-origin URL"
          value={s.url}
          set={(url) => patch({ url })}
        />
      )}
      {s.action === "extract" && (
        <Select
          title="Page data"
          value={s.kind}
          options={["table", "text", "links", "images"]}
          set={(kind) => patch({ kind })}
        />
      )}
      {s.action === "scroll" && (
        <Select
          title="Direction"
          value={s.direction}
          options={["top", "bottom", "up", "down"]}
          set={(direction) => patch({ direction })}
        />
      )}
      {s.action === "read" && (
        <Select
          title="Property"
          value={s.property}
          options={[
            "text",
            "name",
            "role",
            "visible",
            "enabled",
            "title",
            "alt",
            "placeholder",
            "data-testid",
            "aria-checked",
            "aria-expanded",
          ]}
          set={(property) => patch({ property })}
        />
      )}
      {s.action === "if" && !s.otherwise && (
        <button onClick={() => patch({ otherwise: [create("log")] })}>
          Add Else
        </button>
      )}
      <button
        onClick={() =>
          set({
            ...create(s.action),
            ...Object.fromEntries(
              ["then", "otherwise", "steps"]
                .filter((k) => s[k])
                .map((k) => [k, s[k]]),
            ),
          })
        }
      >
        Reset fields
      </button>
    </>
  );
}
