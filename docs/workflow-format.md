# Workflow format v1

Strict JSON object: version: 1, name (1–100 chars), origin (exact HTTP(S) origin), steps (1–30). No unknown fields or control characters. Definition maximum 64 KiB; plan maximum 100 registered operations including scans and both possible branches. Open URLs must be same origin, without credentials, query or fragment.

Each step has action and only the listed fields:

| Action | Fields |
| --- | --- |
| open | url |
| scan | none |
| click, clear, check, uncheck, focus | target |
| fill, select | target, value |
| press | target, key (Enter, Tab, Escape, ArrowUp/Down/Left/Right, Home, End, Backspace, Delete, Space) |
| waitText | value, optional timeoutMs |
| assertText | value (1000 ms assertion) |
| waitVisible | target, optional timeoutMs |
| extract | kind: text, links, images, table |
| dataFilter | column, value |
| dataSort | column, direction: asc or desc |
| dataDeduplicate | none |
| scroll | direction: up, down, top, bottom |
| ifText | value, optional timeoutMs (100–5000), then (1–5 leaf steps), optional otherwise (0–5 leaf steps) |
| forEachRow | column, contains, maxRows (1–20) |

Target is {role,name}, both exact. Ordinary waits are 100–15000 ms, default 10000. Values max 512 characters. Conditions have no recursive branches; only a text timeout selects otherwise. Row iteration is read-only: every row in the same-origin bounded dataset must match, and empty or over-limit datasets fail. It does not guarantee completeness of webpage extraction. No arbitrary expressions, code, callbacks, loops or data-driven mutations. Unresolved recorder placeholders prevent preparation. See local JSON examples.

## Compatible v1 parameter extension
For fill/select specify exactly one of value or valueFrom. valueFrom matches a named runtime parameter (letter followed by letters/digits/underscore, maximum 40 characters). All required names supplied exactly once, up to eight names, 512 characters each and 2048 serialized bytes total. No interpolation, expression evaluation or substitution into roles, names, URLs, action names, conditions or other fields. Missing/extra values reject preparation. See examples/workflows/parameter-form.json.
