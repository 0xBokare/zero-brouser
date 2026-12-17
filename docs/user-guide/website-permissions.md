# Website permissions

Notifications are the sole production website permission with a reviewed allow path. It requires active focused guest main frame, same secure origin/current document, recent native gesture, no automation/recovery and native confirmation. Default Block. Allow lasts up to ten minutes, memory-only; switching/navigating/reset/destruction revokes the record. Already-delivered OS notifications cannot be recalled.

Use site information and Settings to inspect/reset the current notification decision. Camera, microphone and geolocation are explicitly deferred for first alpha, denied in production normal/private sessions. Screen capture and USB/HID/serial device selection have independent denial handlers; arbitrary external protocol, unknown permissions and background grants are restricted. No production fake devices, location credentials or synthetic coordinates.

[Permission implementation](../website-permissions.md) · [Media decision](../media-permissions.md) · [Location decision](../geolocation.md).
