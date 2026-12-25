"""Second round of logo ideas. Run: python3 build_round2.py"""
import math, pathlib, runpy
HERE = pathlib.Path(__file__).parent
g = runpy.run_path(str(HERE / "build.py"))
SAGE, PAPER, NIGHT_SAGE, svg, strokes = g["SAGE"], g["PAPER"], g["NIGHT_SAGE"], g["svg"], g["strokes"]
T = math.tan(math.radians(23.8))

stair = ('<path fill-rule="evenodd" d="M6 6H58V58H6Z M14 14H30L50 34V50H34L14 30Z M14 14H30V30H14Z"/>')
ro = ('<path d="M7 7H57V16H57V50H47V16H7Z"/>'
      '<path d="M50 14L17 30L50 46" fill="none" stroke="currentColor" stroke-width="8.5" stroke-linejoin="miter"/>'
      '<circle cx="24" cy="54" r="5.5"/>')
pair = strokes("M13 29V56 M13 39L32 30.6L51 39 M51 29V56", 10)
def module(x, y): return f"M{x} {y}h13v13h-13Z"
def slant(x, y): return f"M{x} {y}L{x+13} {y-13*T:.2f}v13L{x} {y+13}Z"
tiles = f'<path d="{module(11,12)}{module(11,28)}{module(11,44)}{slant(27,24)}{slant(43,16.95)}"/>'
sun_o = g["WORD"] + '<circle cx="112" cy="60" r="25"/>'

ITEMS = [  # key, name, idea, caution, mark, favicon
 ("stair-shadow", "Stair-room shadow", "A flat Dhaka roof seen from above: the chilekotha and the shadow it throws.",
  "The most specific to the product. It needs a sentence of explanation.", stair, stair),
 ("bangla-ro", "Bangla \u09b0", "The first letter of \u09b0\u09c1\u09ab\u09b0\u09c7, with its dot as the sun.",
  "Ties to the Bangla side of the product. A Bangla reader should check the letter shape.", ro, ro),
 ("two-r", "Two r's, one roof", "The wordmark's r and its mirror image meet to make a pitched roof.",
  "Easy to grasp, but close to the common house icon.", pair, pair),
 ("module-r", "Module r", "The r laid out as panels, the arm tilted at 23.8 degrees.",
  "Pairs well with the wordmark as its icon. Gaps soften at 16px.", tiles, tiles),
 ("sun-o", "Sun in the name", "The wordmark you chose, with the second o filled as the sun.",
  "A small change to what is live now. The favicon stays the r.", sun_o, g["R_SMALL"]),
]

sections = ""
for key, name, idea, caution, mark, fav in ITEMS:
    word = key == "sun-o"
    box, size = ("0 0 322 110", (322, 110)) if word else ("0 0 64 64", (64, 64))
    light, dark = svg(mark, SAGE, box, size=size), svg(mark, NIGHT_SAGE, box, size=size)
    icon = svg(fav, PAPER, bg=SAGE, scale=0.84, size=(64, 64), rx=10)
    for suffix, body in (("mark", light), ("favicon", icon)):
        (HERE / "svg" / f"{key}-{suffix}.svg").write_text(body)
    sizes = "".join(icon.replace('width="64" height="64"', f'width="{n}" height="{n}"', 1) for n in (16, 32, 64, 128))
    cls = "stage wide" if word else "stage"
    sections += f'''<section><h2>{name}</h2><p>{idea}</p><p class="muted">{caution}</p>
<div class="pair"><div class="{cls}">{light}</div><div class="{cls} dark">{dark}</div></div>
<div class="sizes">{sizes}</div></section>'''

style = (HERE / "template.html").read_text().split("<style>")[1].split("</style>")[0]
(HERE / "round2.html").write_text(f'''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>RoofRay logos, round two</title>
<style>{style}</style><main><h1>RoofRay logos, round two</h1>
<p>Five more ideas. The app still uses the Roofline wordmark. <a href="index.html">Round one</a></p>{sections}</main></html>''')
