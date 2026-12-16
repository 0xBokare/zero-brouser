# 0xOwl identity

Pronounced Zero-X-Owl. The first character is digit zero, lowercase x is the beak, uppercase O is the right eye. The narrower oval zero distinguishes the left eye from the round O. The maintainer approved the revised owl silhouette with pointed ear tufts, a green brow, light eyes, an x-shaped beak and gray cheek feathers. Developer: 0xBokare. Tagline: Browse. Script. Automate. Investigate.

The approved generated concept was adapted into editable paths in scripts/owl-art.cjs, with a matching renderer SVG at src/renderer/assets/icon.svg. The stacked README lockup is branding/approved-logo.svg; it is a vector adaptation, not the original raster. Regenerate the checked-in SVGs with `node scripts/icon.cjs --vectors`; generate PNG icons with `node scripts/icon.cjs`. Dark, light, transparent and monochrome variants, standalone owl-symbol.svg, wordmark.svg and banner.svg are in branding/. The deterministic rasterizer scripts/icon.cjs emits 16, 32, 48, 64, 128, 256 and 512 px PNGs. zero-icon.png is the legacy runtime alias. The generated package checks dimensions; visual size and launcher inspection remain necessary.

Background #0D1117; surface #161B22; border #30363D; accent #00FF88; primary text #E6EDF3; secondary text #8B949E. Light mark #006B40. Avoid glows and ornamental UI.

Public branding: 0xOwl, 0xOwl Terminal, 0xOwl Workspace, 0xOwl Extensions, 0xOwl SDK, 0xOwl Security Workspace. Prompt: 0xO >. Package: 0xowl.

Compatibility: retain legacy bootstrap productName values, executable and desktop file IDs, persist:zero, zero-* state files, window.zero, IPC channels, commands and extension IDs. Historical Zero Brouser and withdrawn 0xBrowser manifest names are preserved. Audit with scripts/branding-audit.cjs; review residual references manually.

## Preliminary name review (2026-12-16)

A related existing product called Owl Browser is documented at https://owlbrowser.net/ and https://0doubt.ai/products/owl-browser. Its browser automation field overlaps ours; this is a potential confusion risk. An unrelated 0xowl handle is visible at https://gov.optimism.io/t/looking-for-feedback-hedgey-using-our-50k-op-rpgf-to-fund-four-new-projects-launching-natively-on-optimism/7660?page=3. No exact browser product named 0xOwl was established by the search. GitHub direct lookup for 0xBokare/0xOwl returned 404 (not proof of availability); repository search endpoint and npm/PyPI direct lookups were inaccessible. Package availability is unconfirmed. Public trademark search resources: https://www.wipo.int/en/web/global-brand-database/index and https://www.uspto.gov/; exact official register clearance not obtained. Search IP India and relevant jurisdictions and classes with a qualified professional before publication. No legal clearance, exclusive ownership, or automatic alternative name selection.

## Phase 10 review (2026-12-16)

Downloaded Phase 9 diagnostics (artifact 16983499082) contain 254 tracked files, 22 manual flags. Classified 15 audit regex occurrences in scripts/branding-audit.cjs as self-references, four migration fixture references as history (three in packaged-default-profile.sh, one in phase9-profile-probe.cjs), and corrected three outdated public/legacy source references (ROADMAP, ui-design-system, unused src/index.html). The remaining historical categories retain evidence. Actual screenshots show the owl symbol and wordmark on new tab, toolbar icon, About and floating terminal welcome. Docked terminal and floating workspace captures were premature; suggestion capture lacked visible suggestions. Desktop OS launcher rendering remains unverified. See compatibility report.

Fresh public search also found OwlXBrowser (https://owlxbrowser.com/docs/automation), another similar browser name. Exact 0xOwl registry lookups were inaccessible; no exact indexed package established. WIPO Global Brand Database and national IP India/USPTO register resources are public, but an exact register result could not be obtained. No legal clearance. Keep name unchanged pending maintainer/legal review.
