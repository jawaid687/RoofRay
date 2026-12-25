"""Round three: six fresh concepts for the original brief. Run: python3 build_round3.py"""
import json, pathlib, re, runpy
HERE = pathlib.Path(__file__).parent
g = runpy.run_path(str(HERE / "build.py"))
svg = g["svg"]
SAGE, PAPER, NIGHT_SAGE = g["SAGE"], g["PAPER"], g["NIGHT_SAGE"]
AMBER, NIGHT_AMBER = "#d98e04", "#f4b63f"

def line(d, w, color="currentColor"):
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linejoin="round"/>'

corner = '<path d="M6 6H20V44H58V58H6Z"/><path d="M26 6A32 32 0 0 1 58 38H26Z" fill="ACCENT"/>'
block_r = ('<path d="M8 6H23V58H8Z M27 44H42L56 58H41Z"/>'
           '<path d="M27 6H37A17 17 0 0 1 37 40H27Z" fill="ACCENT"/>')
skyline = ('<mask id="sky" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">'
           '<rect width="64" height="64" fill="#fff"/><path d="M12 64V37H25V23H39V43H52V64Z" fill="#000"/></mask>'
           '<circle cx="32" cy="32" r="28" mask="url(#sky)"/>')
iso = ('<path d="M32 4L57 18L32 32L7 18Z" fill="ACCENT"/><path d="M7 23L30 36V62L7 49Z"/>'
       '<path d="M34 36L57 23V30L34 43Z M34 49L57 36V43L34 56Z"/>')
def R(x): return f"M{x+6} 70V16H{x+22}A13 13 0 0 1 {x+22} 42H{x+6} M{x+20} 42L{x+36} 70"
LENS = '<path d="M99 19.8A24 24 0 0 1 99 60.2A24 24 0 0 1 99 19.8Z" fill="ACCENT"/>'
caps = (LENS + line(R(12) + " M62 40a24 24 0 1 0 48 0a24 24 0 1 0 -48 0 M88 40a24 24 0 1 0 48 0a24 24 0 1 0 -48 0"
        " M152 70V16H180 M152 42H176" + R(188) + " M236 71L257 14L278 71 M244 51H270"
        " M284 11L303 41L322 11 M303 41V70", 12))
oo = ('<path d="M32 17.6A18 18 0 0 1 32 46.400A18 18 0 0 1 32 17.6Z" fill="ACCENT"/>'
      + line("M3 32a18 18 0 1 0 36 0a18 18 0 1 0 -36 0 M25 32a18 18 0 1 0 36 0a18 18 0 1 0 -36 0", 6))
bill = ('<path d="M6 9H58V23H6Z M6 39H30V53H6Z"/><circle cx="46" cy="46" r="12" fill="ACCENT"/>')

CONCEPTS = [
 ("r3-corner", "Sun in the corner", "Minimal geometric symbol",
  "A quarter sun set into the corner of a parapet. Two primitives on one grid.", corner, corner),
 ("r3-block-r", "Three-block R", "Custom lettermark",
  "An R assembled from a post, a half sun and a slanted leg, with even gaps between the parts.", block_r, block_r),
 ("r3-skyline", "City in the sun", "Negative space",
  "Rooftops of different heights are cut out of the sun. The neighbours that cast shade are the empty space.", skyline, skyline),
 ("r3-block", "Lit and shaded", "Product-inspired abstract",
  "One building as the 3D model sees it: a sunlit roof, a solid face and a face broken up by shade.", iso, iso),
 ("r3-oo", "Meeting O's", "Typographic wordmark",
  "Heavy drawn capitals whose two O's overlap. The lens they share is the light on the roof.", caps, oo),
 ("r3-bill", "Smaller bill", "Conceptual symbol",
  "Two bill lines, this month and with solar, with the sun filling what was saved.", bill, bill),
]

data = []
for key, name, kind, idea, mark, fav in CONCEPTS:
    word = key == "r3-oo"
    box, size = ("4 0 330 80", (330, 80)) if word else ("0 0 64 64", (64, 64))
    def paint(body, main, accent, **kw):
        return svg(body.replace("ACCENT", accent), main, **kw)
    files = {
        "mark": paint(mark, SAGE, AMBER, box=box, size=size),
        "mark-on-dark": paint(mark, NIGHT_SAGE, NIGHT_AMBER, box=box, size=size),
        "mark-black": paint(mark, "#000000", "#000000", box=box, size=size),
        "mark-white": paint(mark, "#ffffff", "#ffffff", box=box, size=size),
        "app-icon": paint(fav, PAPER, NIGHT_AMBER, bg=SAGE, scale=0.66, size=(512, 512)),
        "favicon": paint(fav, PAPER, NIGHT_AMBER, bg=SAGE, scale=0.84, size=(64, 64), rx=10),
    }
    for f, s in files.items():
        (HERE / "svg" / f"{key}-{f}.svg").write_text(s)
    data.append(dict(key=key, name=name, kind=kind, idea=idea, word=word, svg=files))

# originality, memorability, simplicity, scalability, relevance, balance, consistency
SCORES = {"r3-corner":[3,4,5,5,3,4,5],"r3-block-r":[3,4,4,4,3,4,4],"r3-skyline":[3,4,4,4,4,4,4],
          "r3-block":[2,3,3,3,4,4,4],"r3-oo":[3,3,3,3,2,3,4],"r3-bill":[4,3,4,3,3,3,4]}
PICKS = [
 "<b>Sun in the corner (29).</b> Two shapes, easy to draw from memory, clear at 16px. Weakness: it can read as a letter L, and the roof idea needs a sentence.",
 "<b>City in the sun (27).</b> Shows neighbouring buildings, which is what sets RoofRay apart. Weakness: skyline-in-a-circle marks are common.",
 "<b>Three-block R (26).</b> Carries the initial and the sun together and reads as an R. Weakness: geometric block letters are a well-used style."]
VERDICT = "<b>My pick is Sun in the corner</b> for the icon. City in the sun is the better choice if the mark has to say shading."
html = (HERE / "template.html").read_text()
html = html.replace("/*DATA*/[]", json.dumps(data)).replace("RoofRay logo exploration", "RoofRay logos, round three")
html = html.replace("Six directions in the Morning mist palette. Nothing here is wired into the app.",
                    "Six fresh directions in sage with one amber accent. The app still uses the Roofline wordmark.")
html = re.sub(r"const scores=\{.*?\};", lambda m: f"const scores={json.dumps(SCORES)};", html, count=1)
html = re.sub(r"const picks=\[.*?\];", lambda m: f"const picks={json.dumps(PICKS)};", html, count=1, flags=re.S)
html = re.sub(r"<p><b>My pick is Tilt</b>.*?</p>\n", lambda m: f"<p>{VERDICT}</p>\n", html, count=1, flags=re.S)
html = html.replace("(s)=>c.word", "(s)=>c.word").replace("scores[c.key].map", "(scores[c.key]||[]).map").replace("sum(scores[c.key])", "sum(scores[c.key]||[])")
(HERE / "round3.html").write_text(html)
