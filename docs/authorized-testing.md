# Authorized local testing
Run the bundled loopback-only fixture, never deploy it publicly:
 
    node demo/security-server.cjs
 
Open http://127.0.0.1:8000/zero-security-lab.html in Browser. Start network capture first if needed. Use the controlled fixture only (no account, real credentials or payment data). The demo provides absent/present headers, dummy cookies, form attributes, text reflection, required/maxlength, redirect, delay, large response, failed request and duplicate fetch controls. The server rejects non-GET/HEAD methods.
 
In 0xOwl Terminal:
 
    security scope
    security test <one-use token returned in preview>
 
Review exact origin, target and fixed marker values; executing the returned command is explicit confirmation. Normal native interaction approval remains in force (CI's trusted fixture registration is only available to its main-process harness). Scope restricted to http://127.0.0.1:<port>/zero-security-lab.html with no query/fragment, visible normal main-frame tab, watch and recorder stopped. One-use 60-second token bound to document/tab/origin, revoked on navigation/switch/hide/stop. No arbitrary user payloads. Two fixed harmless markers (one Unicode at 64 characters) and a clear operation: three native actions, three scans and three observations, 15-second executor deadline, 150 ms spacing after each observation. No form submit, over-limit test, exploit execution, automatic retries, HTTP replay or external active testing. The lab ends with the field empty. Check observed output text and child count, validity, required/maxLength and valueMissing. No server-side validation tested. Cancel with stop/Ctrl+C; prior effects cannot be undone. Page handlers can cause effects on other sites, so only run this on the bundled controlled fixture; the scope gate is not a network firewall.
