"""Index real scrot PNGs without reading profile or terminal data."""
import hashlib
import json
import platform
import struct
import subprocess
import sys
from pathlib import Path

folder, pattern, current, baseline = sys.argv[1:]
entries = []
for path in sorted(Path(folder).glob(pattern)):
    data = path.read_bytes()
    if not data.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError(path)
    width, height = struct.unpack('>II', data[16:24])
    theme = 'light' if 'light' in path.name or path.stem == 'browser-readme' else 'dark'
    if path.stem == 'asset-sheet':
        theme = 'mixed'
    entries.append(dict(file=path.name, width=width, height=height, theme=theme,
                        source=baseline if path.name.startswith('before-') else current,
                        sha256=hashlib.sha256(data).hexdigest()))
if not entries:
    raise ValueError('No screenshots')
record = dict(environment=platform.platform(), display='Xvfb / Openbox',
              checkout=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),
              baseline=baseline, captures=entries)
Path(folder,'captures.json').write_text(json.dumps(record, indent=2)+'\n')
print(json.dumps(record))
