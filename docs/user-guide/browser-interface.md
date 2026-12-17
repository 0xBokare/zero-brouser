# Browser interface

The trusted browser bar provides tabs, address/search, back/forward, reload/stop, native menu, find, downloads and site information. Use the browser's ordinary controls for navigation; supported HTTP(S) pages run in separate Chromium WebContentsView instances. A maximum of 24 tabs is enforced. Browser fullscreen is a chrome action, distinct from a webpage permission. Browser history and bookmarks are local; private tabs are separate.

Open the inspector or terminal from the UI, dock or float them in native windows, and close tools without closing the page. The active native viewport is measured and clamped to the window. Hidden tools and document changes restrict operations. Find in page is scoped to the active document; Ctrl+F opens it. Ctrl+J opens downloads. Keyboard and layout behavior is sampled in native CI, not fully physically qualified.

[Detailed interface](../browser-interface.md) · [Workspace management](../workspace-management.md) · [Accessibility](../accessibility.md).
