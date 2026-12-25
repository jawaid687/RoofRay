"""Builds the RoofRay logo exploration: svg/ files and index.html. Run: python3 build.py"""
import json, math, pathlib

OUT = pathlib.Path(__file__).parent
(OUT / "svg").mkdir(exist_ok=True)
SAGE, INK, PAPER, NIGHT, NIGHT_SAGE = "#566f62", "#2b342f", "#f7f6f1", "#252c29", "#a3bcae"

def poly(pts):
    return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + "Z"

def clip(rect, a, b, c):
    """Part of polygon rect where a*x + b*y <= c."""
    out = []
    for i, p in enumerate(rect):
        q = rect[(i + 1) % len(rect)]
        fp, fq = a*p[0] + b*p[1] - c, a*q[0] + b*q[1] - c
        if fp <= 0: out.append(p)
        if fp * fq < 0:
            t = fp / (fp - fq)
            out.append((p[0] + t*(q[0]-p[0]), p[1] + t*(q[1]-p[1])))
    return out

# 1 Tilt: 23.8 degrees is Dhaka's latitude, the usual starting tilt for a panel rack.
rise = 52 * math.tan(math.radians(23.8))
def tilt():
    base = lambda off: [(6, 58-off), (58, 58-rise-off)]
    wedge = [(6, 58), (58, 58), (58, 58-rise)]
    slab = base(10) + base(21)[::-1]
    return f'<path d="{poly(wedge)}{poly(slab)}"/>'

# 2 R: stem, half-round sun bowl, detached leg as a ray.
R = ('<path d="M9 7H35A17 17 0 0 1 35 41H22V30H35A6 6 0 0 0 35 18H22V57H9Z"/>'
     '<path d="M26 44H41L55 57H40Z"/>')

# 3 Beam: the cut-out is the ray; what remains is a neighbour and a roof.
BEAM = '<path d="M6 6H34L18 42H34L46 18H58V58H6Z"/>'

# 4 Shade line: one straight shadow edge across a 3 x 3 panel layout.
def shade():
    d = ""
    for x in (6, 25, 44):
        for y in (6, 25, 44):
            p = clip([(x, y), (x+15, y), (x+15, y+15), (x, y+15)], 0.8, 1, 78)
            if len(p) > 2: d += poly(p)
    return f'<path d="{d}"/>'

# 6 Analemma: noon sun position across a year (NOAA series), east-west widened 3x to read small.
def analemma_points():
    raw = []
    for day in range(365):
        g = 2*math.pi*day/365
        eot = 229.18*(0.000075+0.001868*math.cos(g)-0.032077*math.sin(g)
                      -0.014615*math.cos(2*g)-0.040849*math.sin(2*g))
        dec = (0.006918-0.399912*math.cos(g)+0.070257*math.sin(g)-0.006758*math.cos(2*g)
               +0.000907*math.sin(2*g)-0.002697*math.cos(3*g)+0.00148*math.sin(3*g))
        raw.append((eot*0.25*3, math.degrees(dec)))
    xs, ys = [p[0] for p in raw], [p[1] for p in raw]
    k = 50 / (max(ys)-min(ys))
    return [(32 + (x-(max(xs)+min(xs))/2)*k, 32 - (y-(max(ys)+min(ys))/2)*k) for x, y in raw]
A = poly(analemma_points()[::3])
def analemma(w=6):
    return f'<path d="{A}" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linejoin="round"/>'

# 5 Wordmark: drawn letters; both r arms and the y tail are straight pitches, no curved shoulders.
def strokes(d, w=10):
    return f'<path d="{d}" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linejoin="round"/>'
def o(cx): return f"M{cx-20} 60A20 20 0 1 0 {cx+20} 60A20 20 0 1 0 {cx-20} 60Z"
def r(x): return f"M{x} 35V85 M{x} 54L{x+23} {54-23*math.tan(math.radians(23.8)):.2f}"
WORD = strokes(r(8) + o(60) + o(112) + "M148 85V30A14 14 0 0 1 162 16H168 M136 40H166 "
               + r(184) + o(238) + "M258 35V85" + "M274 38L295 82 M313 38L283 103")
R_SMALL = strokes(f"M21 8V58 M21 30L49 {30-28*math.tan(math.radians(23.8)):.2f}", 13)

# key, name, idea, mark, favicon mark, scores (originality, memorability, simplicity, scalability,
# relevance, balance, brand consistency), note
CONCEPTS = [
 ("tilt", "Tilt", "Minimal geometric symbol",
  "A panel lifted off a roof at 23.8 degrees, Dhaka's latitude. Two shapes, one angle.",
  tilt(), tilt()),
 ("ray-r", "Sun-bowl R", "Custom lettermark",
  "An R with a half-round bowl for the sun and a detached leg that reads as a ray leaving it.",
  R, R),
 ("beam", "Between buildings", "Negative space",
  "The empty shape is a ray reaching a roof past a neighbouring block. That gap is what RoofRay measures.",
  BEAM, BEAM),
 ("shade-line", "Shade line", "Product-inspired abstract",
  "A panel layout cut by one shadow edge: whole modules in sun, sliced or missing in shade.",
  shade(), shade()),
 ("roofline", "Roofline wordmark", "Typographic wordmark",
  "Drawn lowercase letters. Each r arm is a straight pitch at the same 23.8 degrees as a Dhaka panel, and the y's tail runs on as a ray.",
  WORD, R_SMALL),
 ("analemma", "Year of noons", "Conceptual symbol",
  "The figure eight the noon sun traces over a year (an analemma), computed, not sketched. East to west is widened three times so it reads when small.",
  analemma(6), analemma(8)),
]

def svg(body, color, box="0 0 64 64", bg=None, scale=1.0, size=None, rx=14):
    wh = f' width="{size[0]}" height="{size[1]}"' if size else ""
    tile = f'<rect width="64" height="64" rx="{rx}" fill="{bg}"/>' if bg else ""
    t = f' transform="translate(32 32) scale({scale}) translate(-32 -32)"' if scale != 1 else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"{wh} fill="currentColor" '
            f'color="{color}">{tile}<g{t}>{body}</g></svg>')

data = []
for key, name, kind, idea, mark, fav in CONCEPTS:
    word = key == "roofline"
    box = "0 0 322 110" if word else "0 0 64 64"
    size = (322, 110) if word else (64, 64)
    files = {
        "mark": svg(mark, SAGE, box, size=size),
        "mark-on-dark": svg(mark, NIGHT_SAGE, box, size=size),
        "mark-black": svg(mark, "#000000", box, size=size),
        "mark-white": svg(mark, "#ffffff", box, size=size),
        "app-icon": svg(fav, PAPER, bg=SAGE, scale=0.66, size=(512, 512)),
        "favicon": svg(fav, PAPER, bg=SAGE, scale=0.84, size=(64, 64), rx=10),
    }
    for f, s in files.items():
        (OUT / "svg" / f"{key}-{f}.svg").write_text(s)
    data.append(dict(key=key, name=name, kind=kind, idea=idea, word=word, svg=files))

template = (OUT / "template.html").read_text()
(OUT / "index.html").write_text(template.replace("/*DATA*/[]", json.dumps(data)))
