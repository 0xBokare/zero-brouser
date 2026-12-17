# Privacy and retention

Normal tabs share a persistent browser session; private tabs receive distinct ephemeral partitions. Closing a private tab confirms target disposal and drains private downloads before clearing session data/auth cache/connections. Failure blocks safe teardown rather than purging a persistent session. Private history/bookmarks, local library actions and reusable approvals are restricted.

Normal history removes URL query/fragment but titles and paths can contain sensitive text. Optional restoration saves only eligible root URLs. Datasets/network captures/terminal history have bounded in-memory lifetimes; deliberate native exports, downloads and prints remain on disk. Profile settings, saved workflows and script drafts are not encrypted. Private browsing does not hide activity from sites, networks or OS.

[Retention details](../privacy-and-data-retention.md) · [Session restoration](session-restoration.md) · [Security model](../security/threat-model.md).
