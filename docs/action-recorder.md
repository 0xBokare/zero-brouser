# Action recorder

Opt in with record start on an active, visible non-private main-frame tab. Use the visible recording strip to pause, resume, stop or discard. Trusted manual events only; automation-generated actions are excluded while the executor owns the tab. Records supported clicks, checkbox changes, limited key/scroll events, navigation and field changes. Typed and selected values are replaced at source by REPLACE_WITH_NON_SECRET_VALUE. Sensitive controls are excluded with conservative checks; labels may still reveal page information. Never record sensitive pages.

Same-origin safe navigation may be captured and pauses the recorder; explicitly resume. Switching tabs or hiding the view pauses recording. Up to 30 steps in memory, never auto-saved. Stop produces a draft; load it in Workflows, inspect approximate semantic targets, replace placeholders with non-secret sample values and explicitly save/prepare/approve. No arbitrary JavaScript or private recording.
