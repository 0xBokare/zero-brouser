# Documentation style and maintenance

Current identity: **0xOwl**, developer **0xBokare**, tagline **Browse. Script. Automate. Investigate.**, prompt `0xO >`. Use the approved [stacked logo](../branding/approved-logo.svg) and [brand assets](../branding.md); do not regenerate or replace artwork. Repository and compatibility identifiers such as zero-brouser, persist:zero, window.zero and zero:* retain their actual spelling.

| Token | Color |
|---|---|
| Background | #0D1117 |
| Surface | #161B22 |
| Border | #30363D |
| Accent | #00FF88 |
| Primary text | #E6EDF3 |
| Secondary text | #8B949E |

Use GitHub Markdown headings, descriptive relative links, tables for comparison, fenced code and Mermaid default-theme diagrams. Essential information must work without custom CSS/JS. Diagrams include explanatory text and meaningful labels. Prefer direct technical language and source links over marketing. Use small green accents only; screenshots need alt text, exact source/capture environment, byte hash and visual privacy review. Avoid sensitive identifiers, real credentials, private URLs, fabricated UI or public-release claims.

## Page template

A clear title and short purpose; then relevant overview/requirements, architecture or behavior, usage, configuration, security considerations, limitations, troubleshooting, related docs. Omit unused sections. Current user/developer pages should describe current behavior, while engineering reports preserve exact historical revisions and failures. Add revision-bound evidence separately, never overwrite prior results. Record explicit deferrals as such.

## Validation

Run `node scripts/docs-check.cjs --baseline` from a checkout with Phase 10.3 history. The checker compares registry names, arity and capabilities, checks examples, links/anchors/images, hashes screenshot bytes, checks index categories and diagram count. It does not execute commands, guarantee Mermaid rendering, perform independent security review, or test external website availability. Check all changed claims against source and fixtures; record remaining gaps. [Audit](documentation-audit.md) · [Index](../README.md).
