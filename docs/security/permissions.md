# Permission model

| Domain | Scope and review | Revocation |
|---|---|---|
| Native interaction | Exact active document/origin/frame, supported target, reviewed native choice; eligible focus/hover/scroll session bounded to 12 actions/60 s | Navigation, switch, layout, expiry, stop/revoke |
| Workflows | Validated plan and bound values, exact document and one-use 60-second commitment; separate native mutations | Scope change, stop, consumption |
| Extensions | Strict manifest, reviewed install, enable, separate scoped prepare/run and owned export | Disable/remove, scope or revision change |
| Website notification | Focused secure main frame, native gesture and dialog; exact document, up to ten minutes | Switch/navigation/reset/destruction/expiry |
| Devices/location | Camera/mic/geolocation explicitly deferred; hardware/display selectors denied | No production grant |

A website permission never grants terminal, workflow or extension capabilities. Native jobs cannot always be recalled. [Automation permission details](../automation-permissions.md) · [Website policy](../user-guide/website-permissions.md) · [Extension permissions](../extension-permissions.md).
