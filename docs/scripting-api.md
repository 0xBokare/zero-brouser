# Scripting API status

Arbitrary JavaScript is disabled. No zero.browser, zero.page or other executable namespace is available. The proposed names remain future design work, not callable APIs. Script commands are not registered. Use the v1 [declarative API](automation-api.md) and [examples](../examples/workflows/README.md) instead.

## Phase 4.1 draft mode
script list, script validate <id> and script status work. script prepare <id> / script run <id> return UNAVAILABLE; script stop reports no runtime. Proposed host-call v1 validator recognizes zero.browser.open, zero.page.scan, zero.page.waitVisible, zero.page.fill, zero.page.click, zero.page.waitForText, zero.data.extract. These are validated plans, not executable namespaces. Console and other namespaces are future work. See ADR 0001 and examples/scripts/registration-draft.json.
