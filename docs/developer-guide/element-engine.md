# Element engine

[Discovery](../../src/core/discovery.cjs) builds bounded catalogs and traverses supported same-origin frame/open shadow contexts. [Elements](../../src/core/elements.cjs) uses fixed CDP isolated-world code, AX metadata, supported native input and action-time validation. [References](../../src/core/references.cjs) stores non-reused aliases with tab, document, generation, frame and backend identity. [DOM tree](../../src/core/dom-tree.cjs) returns tag-only structure. [Monitor](../../src/core/monitor.cjs) uses a bounded isolated-world mutation binding; [waiting](../../src/core/waiting.cjs) checks fixed conditions under timeout/cancellation.

Inputs are bounded target descriptions and values, not arbitrary CSS/JS/CDP. Outputs are bounded snapshots and verified supported state observations. A truncated/ambiguous scan cannot prove uniqueness or absence; rescan/narrow scope. Native actions revalidate identity, hit/focus and document after approval, but cannot eliminate every malicious DOM race. No closed-shadow or cross-origin/OOPIF coverage claim.

See [targeting](../element-targeting.md), [frame scope](../frame-automation.md), [dynamic DOM](../dynamic-dom.md), [native desktop tests](../../tests/desktop.cjs).
