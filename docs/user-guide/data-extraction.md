# Data extraction

Use fixed commands for visible text, link metadata, image metadata and table data. Extracting an element requires a current reference and excludes restricted/editable controls. This is bounded data collection, not full-site scraping or a guarantee that every row is captured.

```text
bowl > extract table
bowl > data list
bowl > dataset view 0 20
bowl > data sort column1 asc
bowl > export csv
```

Use real column names from the preview. Transforms change the in-memory dataset. Dataset ID, revision and producer prevent cross-producer export; extension-owned data uses its reviewed extension export path. Native file selection is explicit; CSV formula mitigation is not universal spreadsheet protection. Sensitive visible text may still be captured. Private data is not automatically persisted, but chosen exports remain on disk.

[Extraction detail](../data-extraction.md) · [Data export](../data-export.md) · [Dataset ownership](../dataset-ownership.md).
