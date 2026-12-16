# Verify an internal candidate

Download the **internal-release-candidate** ZIP from a successful ordinary CI run. Extract into an empty directory. The archive is an ordinary GitHub Actions artifact, not a GitHub Release. Confirm the exact run, source/build revision and candidate version in release-manifest.json and build-information.json before trusting it.

```sh
sha256sum -c SHA256SUMS
```

A mismatch means stop; do not launch. From a matching source checkout, `node scripts/release-inventory.cjs verify /absolute/path/to/candidate` also verifies manifest version/name, file size and SHA-256. The artifact is unsigned; checksums detect byte changes but do not prove publisher identity or independent audit. Build metadata is not a cryptographic attestation. The SPDX JSON covers installed npm/build graph and top-level runtime components; renderer-inventory is generated from bundle modules. Native Chromium third-party component/notice coverage remains incomplete. Do not use the SBOM as proof of absence of vulnerabilities.

No signing keys, release tags or public publication are created by CI. Future provenance must use an explicitly authorized trusted workflow and verified source/digest. Independent review and maintainer approval are required.
