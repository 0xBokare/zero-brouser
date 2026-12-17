# Data extraction

Use fixed commands for visible text, link metadata, image metadata and table data. Extracting an element requires a current reference and excludes restricted/editable controls. This is bounded data collection, not full-site scraping or a guarantee that every row is captured.

```text
0xO > extract table
0xO > data list
0xO > dataset view 0 20
0xO > data sort column1 asc
0xO > export csv
```

Use real column names from the preview. Transforms change the in-memory dataset. Dataset ID, revision and producer prevent cross-producer export; extension-owned data uses its reviewed extension export path. Native file selection is explicit; CSV formula mitigation is not universal spreadsheet protection. Sensitive visible text may still be captured. Private data is not automatically persisted, but chosen exports remain on disk.

[Extraction detail](../data-extraction.md) · [Data export](../data-export.md) · [Dataset ownership](../dataset-ownership.md).
