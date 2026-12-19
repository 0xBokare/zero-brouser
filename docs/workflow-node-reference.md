# Node reference

| Group | Workflow v2 operations | Behavior |
| --- | --- | --- |
| Discovery | scan, locate, read | Discover controls, count matches or assign a safe property |
| Interaction | click, fill, clear, select, check, uncheck, focus | Resolve one permitted target and request required reviews |
| Page | scroll, open | Scroll or finish at an approved same-origin destination |
| Data | set, extract, return | Bind a value, collect supported page data or return a result |
| Tests | wait, assert, if | Wait with timeout, require a condition or select Yes or No |
| Loops | repeat, forEach, forMatches, while | Bounded count, array, authorized matches or condition |
| Flow | break, continue, stop, log | Leave loop, next iteration, terminate or add a masked event |

Start and End describe order. A breakpoint is a property. Nest If on No for another test. Every target must resolve again at execution. See [workflow format](workflow-format.md) for the wire representation. The browser compiler checks all branches, including ones that might never run. Splitting a draft into smaller plans requires separate reviews.
