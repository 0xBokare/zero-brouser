const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  graph,
  move,
  decode,
  problems,
  templates,
  create,
  blank,
  labels,
} = require("../src/renderer/workflows/studio.ts");
const { compile } = require("../src/core/program.cjs");
test("all templates and supported node defaults compile", () => {
  for (const plan of templates()) {
    const parsed = decode(JSON.stringify(plan));
    assert.deepEqual(parsed, plan);
    assert.deepEqual(compile(parsed), compile(plan));
    assert.deepEqual(problems(parsed), []);
  }
  for (const action of Object.keys(labels))
    compile({
      ...blank(),
      inputs: ["sample"],
      steps: ["break", "continue"].includes(action)
        ? [{ ...create("repeat"), steps: [create(action)] }]
        : [create(action)],
    });
});
test("ordered blocks preserve nested logic, breakpoints, inputs and loop bindings", () => {
  const plan = {
    ...blank(),
    steps: [create("if"), create("repeat"), create("set")],
  };
  const after = move(plan, "steps.1", "steps.0", "then");
  assert.throws(() => move(after, "steps.0", "steps.0.then.1", "steps"));
  assert.throws(() => move(plan, "steps.1", "steps.0", "steps"));
  assert.deepEqual(compile(decode(JSON.stringify(after))), compile(after));
  assert.equal(plan.steps.length, 3);
});
test("reject unsafe graph data, unknown operations and disconnected flow", () => {
  const draft = JSON.stringify({ ...blank(), steps: [create("log")] });
  assert.throws(() => decode(draft.replace('"log"', '"script"')));
  assert.throws(() => decode(draft.replace('"log"', '"log","__proto__":{}')));
  const plan = { ...blank(), steps: [create("repeat")] };
  plan.steps[0].steps = plan.steps;
  assert.throws(() => graph(plan));
  assert(
    problems({
      ...blank(),
      steps: [{ ...create("if"), then: [create("set")] }, create("fill")],
    }).length,
  );
});
test("over-budget plans stay editable and never compile", () => {
  const p = {
    ...blank(),
    steps: Array.from({ length: 31 }, () => create("log")),
  };
  assert.equal(graph(decode(JSON.stringify(p))).length, 31);
  assert.throws(() => compile(p));
  assert.throws(() =>
    compile({ ...blank(), steps: [{ ...create("repeat"), count: 21 }] }),
  );
});
const { records } = require("../src/renderer/workflows/dataset.ts");
test("runtime data handles quotes, limits, shape and sensitive headings", () => {
  assert.deepEqual(records('name,city\r\n"a,b",Beed\r\n', false), [
    { name: "a,b", city: "Beed" },
  ]);
  assert.deepEqual(records('[{"sample":"a"}]', true), [{ sample: "a" }]);
  for (const x of [
    "token\nx",
    "constructor\na",
    "x,x\na,b",
    'x\n"a',
    "x\n" + "a\n".repeat(21),
    "x\ny,z",
    "a".repeat(17000),
  ])
    assert.throws(() => records(x, false));
  assert.throws(() => records('[{"a":{"b":"x"}}]', true));
});
test("Inspector insertion variants preserve existing input and breakpoint data", () => {
  const { inserted } = require("../src/renderer/workflows/studio.ts");
  for (const action of [
    "wait",
    "assert",
    "locate",
    "read",
    "click",
    "clear",
    "fill",
    "select",
    "check",
    "uncheck",
    "focus",
  ]) {
    const prior = {
      ...blank(),
      inputs: ["sample"],
      steps: [{ action: "log", breakpoint: true }],
    };
    const plan = {
      ...prior,
      steps: [...prior.steps, inserted(action, { id: "fixture" }, "sample")],
    };
    const result = compile(decode(JSON.stringify(plan))).workflow;
    assert.deepEqual(result.steps[0], prior.steps[0]);
    assert.deepEqual(result.inputs, prior.inputs);
    assert.equal(result.steps[1].action, action);
  }
});
test("validate and compile 100 times with editor loads, large drafts, undo and redo", () => {
  const sample = [];
  for (const size of [5, 10, 20, 30, 90]) {
    const text = JSON.stringify({
      ...blank(),
      steps: Array.from({ length: size }, () => create("log")),
    });
    let ms = 0,
      edit = 0;
    for (let i = 0; i < 100; i++) {
      let t = performance.now();
      const p = decode(text);
      p.steps[0].breakpoint = true;
      const next = JSON.stringify(p);
      assert.equal(graph(decode(next)).length, size);
      assert.equal(decode(text).steps[0].breakpoint, undefined);
      assert.equal(decode(next).steps[0].breakpoint, true);
      edit += performance.now() - t;
      t = performance.now();
      if (size <= 30) assert.equal(compile(p).expanded, size);
      else assert.throws(() => compile(p));
      ms += performance.now() - t;
    }
    sample.push({
      size,
      meanEditMs: edit / 100,
      meanCompileOrRejectMs: ms / 100,
    });
  }
  console.log("STUDIO_BENCH", JSON.stringify(sample));
});
test("repeat exposes guaranteed output but losing the first iteration removes that guarantee", () => {
  const p = blank(),
    body = [create("locate")];
  p.steps = [
    { action: "repeat", count: 2, steps: body },
    {
      action: "assert",
      when: { left: { from: "matches" }, op: "eq", right: { literal: 1 } },
    },
  ];
  assert.deepEqual(problems(p), []);
  compile(p);
  body.unshift(create("continue"));
  assert.match(problems(p).join(), /undefined variable matches/);
});
test("executor reports skipped branches, repetitions and failed node paths", async () => {
  const { execute, plan } = require("../src/core/workflows.cjs");
  const { nodeState } = require("../src/renderer/workflows/studio.ts");
  const when = { left: { literal: 1 }, op: "eq", right: { literal: 1 } };
  let status;
  await assert.rejects(
    execute(
      plan({
        ...blank(),
        steps: [
          { ...create("if"), when },
          create("repeat"),
          { action: "assert", when: { ...when, op: "ne" } },
        ],
      }),
      { id: 2, refs: { document: "doc" } },
      new AbortController().signal,
      {
        check() {},
        progress(x) {
          status = x;
        },
      },
    ),
  );
  assert.equal(nodeState("steps.0.otherwise.0", status.events), "skipped");
  assert.equal(nodeState("steps.0.then.0", status.events), "completed");
  assert.equal(nodeState("steps.2", status.events), "failed");
  assert.equal(
    status.events.filter((x) => x.nodePath === "steps.1.steps.0").length,
    2,
  );
  assert.equal(status.events.at(-1).action, "assert");
});
