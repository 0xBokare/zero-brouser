# Semantic automation

Scan the current document, list references, then inspect one by its opaque ID. References bind tab, document, generation and frame; old references must never retarget. Exact role/name selectors use the supported form `"role=button;name=Submit"`, not caller-supplied CSS/JS. Ambiguity or incomplete discovery fails closed. Use supported same-origin frame catalog; cross-origin/closed shadow trees are restricted.

```text
bowl > demo open
bowl > page scan
bowl > element search "Submit"
bowl > wait visible "role=button;name=Submit" 5000
```

Only on the controlled fixture, inspect and review the target before dispatch. Native confirmations cover interaction; eligible focus/hover/scroll can use bounded reviewed sessions (up to 12 actions/60 seconds); sensitive click/typing/key/select and exports retain independent reviews. Private reusable sessions are denied. Changes of tab, document, scope, abort or explicit revoke invalidate authority. Review does not prove business intent or prevent all hostile DOM races.

[Targeting](../element-targeting.md) · [Frames](../frame-automation.md) · [Dynamic DOM](../dynamic-dom.md) · [Permissions](../automation-permissions.md) · [Registry](../reference/terminal-commands.md).
