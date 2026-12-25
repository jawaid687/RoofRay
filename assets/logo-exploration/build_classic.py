"""The earlier sun, roof and panel logo, redrawn flat. Run: python3 build_classic.py"""
import pathlib, re, subprocess
HERE = pathlib.Path(__file__).parent
OUT = HERE / "svg"
LIGHT = ("#566f62", "#d98e04")   # sage, amber
DARK = ("#a3bcae", "#f4b63f")
PAPER = "#f7f6f1"

def mark(main, sun, simple=False):
    if simple:   # fewer, heavier parts for small sizes
        rays = "M16 2V5M7.5 5.5L10 8M24.5 5.5L22 8"
        ray_w, disc, ridge_w = 2.6, 5, 3
        cuts = '<path d="M16 14V28M9 22.5H23" stroke="#000" stroke-width="1.8"/>'
    else:
        rays = "M16 3V5.5M9.5 5.5L11.2 7.5M22.5 5.5L20.8 7.5M4.8 10.5L7.2 11.5M27.2 10.5L24.8 11.5"
        ray_w, disc, ridge_w = 1.75, 4.25, 2.2
        cuts = '<path d="M16 14V28M9 21.6H23M9 24.3H23" stroke="#000" stroke-width="1"/>'
    return f'''<defs><mask id="s" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><rect width="32" height="32" fill="#fff"/><path d="M2 23.2L16 11L30 23.2V32H2Z" fill="#000"/></mask>
<mask id="p" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><rect width="32" height="32" fill="#fff"/>{cuts}</mask></defs>
<circle cx="16" cy="11.5" r="{disc}" fill="{sun}" mask="url(#s)"/>
<path d="{rays}" stroke="{sun}" stroke-width="{ray_w}" stroke-linecap="round"/>
<path d="M8.5 21.5L16 15L23.500 21.5L22 28H10Z" fill="{main}" mask="url(#p)"/>
<path d="M4.5 21L16 11L27.5 21" fill="none" stroke="{main}" stroke-width="{ridge_w}" stroke-linecap="round" stroke-linejoin="round"/>'''

def save(name, body, tile=None):
    bg = f'<rect width="32" height="32" rx="7" fill="{tile}"/>' if tile else ""
    inner = f'<g transform="translate(16 16) scale(.86) translate(-16 -15.5)">{body}</g>' if tile else body
    (OUT / f"classic-{name}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="512" height="512">{bg}{inner}</svg>')

VARIANTS = [
    ("two", "Two colours", "The old drawing with flat sage for the roof and panel and amber for the sun.", False, False),
    ("one", "One colour", "The same drawing in sage only.", True, False),
    ("simple", "Two colours, simplified", "Three heavier rays and fewer panel lines, so it survives at small sizes.", False, True),
]
sections = ""
for key, title, text, mono, simple in VARIANTS:
    pick = lambda c: (c[0], c[0] if mono else c[1])
    save(f"{key}-light", mark(*pick(LIGHT), simple))
    save(f"{key}-dark", mark(*pick(DARK), simple))
    save(f"{key}-icon", mark(PAPER, PAPER if mono else DARK[1], simple), tile=LIGHT[0])
    def img(n, size): return f'<img src="svg/classic-{key}-{n}.svg" width="{size}" height="{size}" alt="">'
    word = (OUT / "roofline-mark.svg").read_text()
    word = re.sub(r'width="\d+" height="\d+"', 'width="150" height="51"', word, count=1)
    sections += f'''<section><h2>{title}</h2><p>{text}</p>
<div class="pair"><div class="stage">{img("light", 180)}</div><div class="stage dark">{img("dark", 180)}</div></div>
<div class="sizes">{"".join(img("icon", n) for n in (16, 32, 64, 128))}</div>
<div class="sizes" style="align-items:center;gap:10px">{img("light", 56)}<span>{word}</span></div></section>'''

old = subprocess.run(["git", "show", "6c51c17:public/solar-favicon.svg"], cwd=HERE, capture_output=True, text=True, check=True).stdout
(OUT / "classic-original.svg").write_text(old)
style = (HERE / "template.html").read_text().split("<style>")[1].split("</style>")[0]
(HERE / "classic.html").write_text(f'''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>RoofRay classic logo, flat</title>
<style>{style}</style><main><h1>The earlier logo, flat</h1><p>Original for comparison. The last row of each version pairs it with the wordmark.</p>
<div class="sizes"><img src="svg/classic-original.svg" width="128" height="128" alt="Original logo"><img src="svg/classic-original.svg" width="32" height="32" alt=""><img src="svg/classic-original.svg" width="16" height="16" alt=""></div>{sections}</main></html>''')
