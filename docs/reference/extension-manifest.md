# Extension manifest reference

See [manifest v1/v2 fields and compatibility](../extension-manifest.md), [operation and permission table](../extension-sdk.md), [package format](../extension-package-format.md) and [strict source schema](../../src/core/extensions/manifest.cjs). A manifest is bounded local JSON (64 KiB, max 12 passive steps), with a declared declarative entry and exact capability mapping. v1 targets 0.0.1; v2 supports the specified strict exact version or stable interval grammar. Compatibility is not authorization; unsigned self-asserted author labels are not trusted publisher identities.

[Development guide](../developer-guide/extension-development.md) · [Bundled example](../../src/core/extensions/bundled/table-exporter.json).
