"""Local HTML visual proof from actual generated assets, not application UI."""
from pathlib import Path
import base64
import html
import sys
root=Path(sys.argv[1]).resolve()
old=Path(sys.argv[2]).resolve()
out=Path(sys.argv[3]).resolve()
out.mkdir(parents=True,exist_ok=True)
def uri(path):
    kind="image/svg+xml" if path.suffix==".svg" else "image/png"
    return "data:"+kind+";base64,"+base64.b64encode(path.read_bytes()).decode()
def img(path,n):
    return f'<img src="{uri(path)}" width="{n}" height="{n}" alt="{html.escape(path.name)}">'
def card(bg,fg,label,body):
    return f'<section style="background:{bg};color:{fg}"><h2>{label}</h2>{body}</section>'
assets=root/"docs/branding"
dark="#111318"
rows=[card(dark,"#E6E8EC","Phase 14.1 — historical side-view",img(old/"docs/branding/bowl-symbol.svg",144)),card(dark,"#E6E8EC","Phase 14.2 — overhead",img(assets/"bowl-symbol.svg",144)),card("#ffffff","#111318","Light variant",img(assets/"logo-light.svg",144)),card(dark,"#E6E8EC","White monochrome",img(assets/"logo-white.svg",144)),card("#ffffff","#111318","Dark monochrome",img(assets/"logo-black.svg",144))]
for bg,fg in [(dark,"#E6E8EC"),("#ffffff","#111318")]:
    rows.append(card(bg,fg,"Actual generated launcher PNGs",'<div class="samples">'+''.join(f'<div>{img(root/"src/assets"/f"bowl-{n}.png",n)}<small>{n}px</small></div>' for n in [16,20,24,32,48,64,128])+'</div>'))
body=''.join(rows)
css='body{font:16px system-ui;background:#171A20;color:#e6e8ec;margin:24px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}section{padding:16px;border:1px solid #303640;border-radius:8px;text-align:center}h1{font-size:24px}h2{font-size:15px;font-weight:600;margin:0 0 12px}small{display:block;margin-top:8px}.samples{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:nowrap}img{object-fit:contain}'
(out/"asset-sheet.html").write_text(f'<!doctype html><html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><style>{css}</style><h1>Bowl · generated artwork comparison</h1><main>{body}</main></html>')
# Render the actual first README section and image using its source markup, not recreated text.
readme=(root/"README.md").read_text()
header=readme.split("[![MIT license]",1)[0]  # Stop before external badge resources.
import re
header=re.sub(r'<img src="([^"]+)"',lambda m:'<img src="'+uri(root/m[1])+'"',header)
# Existing README text is Markdown; use Python-Markdown installed by the CI visual job.
import markdown
body=markdown.markdown(header)
(out/"browser-readme.html").write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><style>body{font:17px system-ui;max-width:900px;margin:40px auto;color:#24292f}img{max-width:100%}a{color:#246B55}</style>'+body)
large = ''.join(img(root/'src/assets'/f'bowl-{n}.png', n) for n in (256,512))
(out/'launcher.html').write_text(f'<!doctype html><meta charset="utf-8"><style>{css}</style><h1>Generated launcher icons · 256 and 512 px</h1>{large}')
