# Automation Studio

Open Workflows or enter `studio` in Bowl Console on a normal tab. Hide the workspace to browse. Use a panel group for a second view. Save before moving between windows. Unsaved drafts belong to the current renderer and document.

## Build a local form routine without code

1. Serve the SDK kit demo on 127.0.0.1 port 8765 as explained in its README. Open http://127.0.0.1:8765/ and keep the tab selected. Start a blank workflow, confirm the editable copy and give it a name.
2. In Variables add a string input named **sample**. Click Fill under Elements. With that block selected choose Pick element. Grant only the expected Inspector read and select the Search fixture input. In Selector choose a unique stable locator, preview it and use Add to Workflow. Replace the selected locator. Keep the value bound to sample. If the draft has other errors, fix them before inserting.
3. Add Click after Fill. Repeat the picker procedure on Run fixture. Verify the role and name. Select Wait for condition, choose text, enter Processed and use 5000 ms.
4. Add If / Else. Keep the Run fixture visibility test. Select the log on the Yes branch. Insert Repeat after the log with count 2. Keep its masked log. Check the breakpoint on Repeat. The No branch stops. Select the If block again and add Extract data after it. Choose table.
5. Validate and save. Enter a synthetic runtime sample such as demo1. Review and run. Verify tab, origin, limits and requested actions. Approve only the planned fill and click. At the breakpoint inspect masked variables in Operations. Step or resume. Check the result row and review Datasets before exporting CSV.
6. Reopen the saved definition in the library. Runtime fields should be empty. To repeat via SDK use the separate two-record example in the kit. External runs cannot supply this form's runtime inputs.

See [editing](visual-workflow-editor.md), [nodes](workflow-node-reference.md), [bindings](workflow-variables.md), [templates](workflow-templates.md), [debugging](workflow-debugging.md), [security](workflow-security.md) and [measurements](workflow-performance.md).
