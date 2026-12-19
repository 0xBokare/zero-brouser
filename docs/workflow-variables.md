# Runtime values

Declare up to eight named inputs. String, number, boolean, array, object and null are available. Select an earlier output by name. A branch output is safe after the join when both sides define it. Loop items are local. Static checks are conservative for conditional exits. Avoid variable names that collide with other outputs.

For a local array use the runtime file chooser with a header CSV or JSON array of uniform string records. Use synthetic data. Maximum 16 KiB, 20 rows, 10 fields and 200 characters per field. Preview field names, choose the first rows and optionally project one column. Bind up to 512 characters per input and 2048 overall. Re-enter values after editing. No automatic filesystem access or evaluation occurs.
