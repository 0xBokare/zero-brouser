#!/usr/bin/env bash
# Linux x64 AppImage from checksum-pinned upstream runtime and staged application.
set -euo pipefail
cd "$(dirname "$0")/.."
for tool in curl mksquashfs; do command -v "$tool" >/dev/null || { echo "Install $tool using your distribution package manager" >&2; exit 1; }; done
exec node scripts/package-linux.cjs image
