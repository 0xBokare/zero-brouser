import { z } from "zod";

const shape = z.looseObject({
  version: z.number(),
  steps: z
    .array(
      z.looseObject({
        action: z.string(),
        breakpoint: z.boolean().optional(),
        valueFrom: z.string().optional(),
      }),
    )
    .max(30),
});
export function ProgramSteps({
  draft,
  update,
}: {
  draft: string;
  update: (text: string) => void;
}) {
  let plan: z.infer<typeof shape>;
  try {
    plan = shape.parse(JSON.parse(draft));
  } catch {
    return null;
  }
  const save = () => update(JSON.stringify(plan, null, 2));
  const initial = plan.steps[0]?.action === "open";
  const body = initial ? plan.steps.slice(1) : plan.steps;
  function convert() {
    const inputs: string[] = [];
    plan.steps = body.map((s, i) => {
      if (s.action !== "fill" && s.action !== "select") return s;
      const from = s.valueFrom || "field" + (i + 1);
      inputs.push(from);
      const step = { ...s, value: { from } };
      delete step.valueFrom;
      return step;
    });
    plan.version = 2;
    plan.inputs = [...new Set(inputs)];
    plan.limits = { steps: 100, iterations: 50, ms: 60000 };
    save();
  }
  const compatible =
    body.length > 0 &&
    body.every((s) =>
      [
        "click",
        "fill",
        "select",
        "check",
        "uncheck",
        "clear",
        "focus",
        "scroll",
        "scan",
        "extract",
      ].includes(s.action),
    );
  return (
    <details>
      <summary>Steps ({plan.steps.length})</summary>
      {plan.version === 1 && initial && (
        <p>
          Open the recorded page manually. Conversion omits the first
          navigation. Verify the origin and every target before saving a copy.
        </p>
      )}
      {plan.version === 1 && !compatible && (
        <p>
          Keep this workflow in JSON or split unsupported actions before
          converting.
        </p>
      )}
      {plan.version === 1 && compatible && (
        <button onClick={convert}>
          {initial
            ? "Convert actions only · omit initial navigation and mask inputs"
            : "Convert to program with masked inputs"}
        </button>
      )}
      {plan.steps.map((s, i) => (
        <div key={i} className="workflow-actions">
          <code>
            {i + 1}. {s.action.slice(0, 30)}
          </code>
          {plan.version === 2 && (
            <button
              aria-pressed={!!s.breakpoint}
              onClick={() => {
                s.breakpoint = !s.breakpoint;
                save();
              }}
            >
              Breakpoint
            </button>
          )}
          <button
            disabled={!i}
            onClick={() => {
              plan.steps.splice(i, 1);
              plan.steps.splice(i - 1, 0, s);
              save();
            }}
          >
            Move up
          </button>
          <button
            onClick={() => {
              plan.steps.splice(i, 1);
              save();
            }}
          >
            Remove
          </button>
        </div>
      ))}
    </details>
  );
}
