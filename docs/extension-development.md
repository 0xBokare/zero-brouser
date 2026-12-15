# Create a local declarative extension

1. Save the following as local-table.json (UTF-8, no secrets):

```json
{
  "manifestVersion": 1,
  "id": "local.table-preview",
  "name": "Local table preview",
  "version": "1.0.0",
  "description": "Extract and preview local fixture tables.",
  "author": "Local developer",
  "category": "data",
  "appVersion": "0.0.1",
  "permissions": ["data.read", "data.export"],
  "entry": {
    "type": "declarative",
    "steps": [
      {"action": "extractTable"},
      {"action": "sort", "column": "column1", "direction": "asc"},
      {"action": "preview"}
    ]
  }
}
```

2. From the repository root run `node demo/security-server.cjs` and open http://127.0.0.1:8000/zero-security-lab.html in Zero Brouser. The local fixture includes a small table.
3. Extensions → Install local JSON → choose the file in the native chooser. Review manifest, permissions and digest, then Confirm reviewed action. The package is installed disabled. Select it and Enable.
4. Review run → check exact current origin and steps → Confirm reviewed action. Review actual output and dataset preview. Filter/sort using column1 or column2; export CSV or JSON through the native destination dialog.
5. To update, increase version (e.g. 1.1.0), choose Review local update, review added/removed permissions and confirm. Updated package is disabled until explicitly enabled. Remove it from the manager when done.

Terminal equivalent: extension install (native chooser), execute returned extension confirm token, extension enable local.table-preview, extension prepare local.table-preview, execute returned extension run command, extension preview local.table-preview, extension export local.table-preview csv. To cancel, extension stop or Ctrl+C. Do not use real credentials, unauthorized pages, executable files or remote downloads.
