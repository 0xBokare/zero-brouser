# Bowl identity migration inventory

| Old identity | Bowl identity | Classification |
|---|---|---|
| 0xOwl | Bowl | UI, runtime app name and docs |
| 0xOwl Terminal / 0xO > | Bowl Console / bowl > | Browser console only |
| System Terminal | System Terminal | Genuine shell, unchanged |
| Owl vector | Bowl rim and bowl | New canonical vector and raster source |
| 0xOwl AppImage | Bowl AppImage | Release manifest and file name |
| 0xowl / zero-brouser / Zero Brouser | retained | npm bootstrap, source/packaged profile and launcher executable compatibility |
| zero: / window.zero / persist:zero | retained | IPC and storage contracts |
| /tmp/0xowl- | retained | local ephemeral socket path compatibility; no credential migration |
| Previous screenshot and acceptance records | retained | historical evidence |
| Current repository URLs | retained | real working URLs |

The detailed per-file/line inventory is produced by scripts/branding-audit.cjs in CI. Retained historical release verifier prefixes and SPDX identifiers allow validation of existing artifacts. Native browser profile upgrade remains qualified only in synthetic environments. The new logo uses original editable path geometry and is not legally cleared. No repository rename, version bump, public publication or permission expansion.

Naming review: Bow browser projects and the existing PetarRan/bowl WebKit browser are potential confusingly similar names; bOWL is also an ontology browser name. Independent legal review required. See https://github.com/PetarRan/bowl and https://github.com/Rektoooooo/bow.
