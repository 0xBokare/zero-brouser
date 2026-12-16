# Data extraction

`extract text|links|images|table` and `extract element <target>` populate the latest per-tab dataset while retaining existing command result shapes. Known editable/sensitive elements are excluded from text extraction; links expose HTTP(S) origins rather than URL queries/paths. Tables retain up to 20 columns, with table/row identifiers; headers are ordinary rows. Limits: 2000 dataset rows, 512 KiB serialized row budget, 4096 characters per cell, additional per-extractor bounds. No automatic private persistence. Visible labels/text may contain personal or confidential data; review before export.

Use data list, data preview [offset] [limit], data filter column substring, data sort column asc|desc, data deduplicate, data columns column..., data clear. Sort is deterministic lexical string order. Transformations replace the in-memory dataset; re-extract to restore original rows. Preview at most 100 rows. Source origin metadata is recorded. No arbitrary selector, CAPTCHA bypass or credential collection.

## Phase 7.2
All successful extractions receive unique identity and trusted producer context. Workflows/extensions stage and publish only after successful finalization. Manual/workflow transformations create a derivative, authorized extension transformations retain ID and advance revision. Preview is read-only. The Datasets workspace displays committed data and provides pagination and transformations. Document invalidation clears stale data. See dataset-ownership.md.
