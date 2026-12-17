# Automation Server (experimental)

Open a normal HTTP(S) tab, open API / Automation Server settings, enable, and choose Connect Application. Copy connection details (socket path and instance are not credentials). Run an internal reference client from the checkout in System Terminal:

```sh
python3 tests/reference-clients/python.py SOCKET_PATH INSTANCE_ID
node tests/reference-clients/node.cjs SOCKET_PATH INSTANCE_ID
```

Enter the one-use code at the hidden prompt, not in argv, shell history or environment. Approve only expected client labels and capability requests. Copying a code uses the OS clipboard; clipboard managers or same-account software may retain it. Clear it after use. Default reference clients request metadata only. Use --fixture only with the controlled local fixture described in testing. Each write gets its own native review. Revoke clients, stop all, disable, or close browser to terminate access. The service starts disabled each launch. No SDK installation command exists yet.

## Phase 13.1 management

Connected client rows display remaining session seconds and request/mutation quota. Service status also shows local sockets and active work (including draining requests). Pairing codes stay masked; clipboard handoff is explicit, clear it after use. No automatic renewal. The internal clients process controlled fixture table rows with ordinary language logic. Do not run fixture writes against unrelated sites.
