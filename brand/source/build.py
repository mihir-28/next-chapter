"""Builds every file in brand/ from one place: logos, banners, web icons, brand book.
The app screens in brand/screens/ are real screenshots, taken with made-up books.

Run: python brand/source/build.py
Needs: pip install fonttools playwright pillow, and Google Chrome.
"""
import base64, io, re, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent.parent

PLUM, VIOLET, LILAC, PAGE, GOLD = "#1B0F2E", "#5E32E4", "#BBA2FF", "#F8F3FF", "#FFD25A"
RAISED, LINE, SOFT = "#281A40", "#3E2D5C", "#C3B5DB"
LATE, SOON, OK = "#FF7A85", "#FF9E5E", "#6FDBA8"

# ---------- the mark: an N whose last stroke is a bookmark, level with the N top and bottom ----------
MX, MY, MW, MH = 8, 4, 84, 82


def DRAW(b, r):
    return f'<path fill="{b}" d="M14 4H30.5A7 7 0 0 1 36.4 7.3L64 50.5V86H58.5A7 7 0 0 1 52.6 82.7L32 50.5V80A6 6 0 0 1 26 86H14A6 6 0 0 1 8 80V10A6 6 0 0 1 14 4Z"/><path fill="{r}" d="M68 4H86A6 6 0 0 1 92 10V86L80 75 68 86Z"/>'


def wrap(box, body, attr=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(f"{v:g}" for v in box)}" role="img" aria-label="Next Chapter" {attr}>{body}</svg>'


def font(path):
    cache = Path(tempfile.gettempdir()) / ("nc-" + path.split("/")[0] + ".ttf")
    if not cache.exists():
        cache.write_bytes(urllib.request.urlopen("https://raw.githubusercontent.com/google/fonts/main/ofl/" + path).read())
    return TTFont(io.BytesIO(cache.read_bytes()))


def outline(text, height, track=-0.032):
    """Name as real outlines, so logos work without the font. `height` = cap height."""
    f = instantiateVariableFont(font("literata/Literata%5Bopsz,wght%5D.ttf"), {"opsz": 36, "wght": 800})
    upm, cap, gs, cmap = f["head"].unitsPerEm, f["OS/2"].sCapHeight, f.getGlyphSet(), f.getBestCmap()
    s, x, d = height / cap, 0, []
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        d.append(pen.getCommands())
        x += (gs[g].width + track * upm) * s
    return "".join(d), x - track * upm * s


WORD, WORD_W = outline("Next Chapter", 46)


def mark(b, r, attr=""):
    return wrap((MX, MY, MW, MH), DRAW(b, r), attr)


def lockup(b, r, t, attr=""):
    # caps share the N's baseline, so symbol and name sit on one line
    gap, base = 24, MY + 65
    return wrap((MX, MY, MW + gap + WORD_W, MH), DRAW(b, r) + f'<path fill="{t}" transform="translate({MX + MW + gap:g} {base:g})" d="{WORD}"/>', attr)


def stacked(b, r, t, attr=""):
    s = 0.62
    w = WORD_W * s
    return wrap((0, 0, w, MH + 58), f'<g transform="translate({(w - MW) / 2 - MX:.2f} {-MY})">{DRAW(b, r)}</g><path fill="{t}" transform="translate(0 {MH + 46:g}) scale({s})" d="{WORD}"/>', attr)


def app_icon(size=512, scale=3.05, rx=0, bg=VIOLET, b=PAGE, r=GOLD, attr=""):
    tx, ty = size / 2 - (MX + MW / 2) * scale, size / 2 - (MY + MH / 2) * scale
    return wrap((0, 0, size, size), f'<rect width="{size}" height="{size}" rx="{rx}" fill="{bg}"/><g transform="translate({tx:.2f} {ty:.2f}) scale({scale})">{DRAW(b, r)}</g>', attr)


SCHEMES = {  # background: body, ribbon, text
    "on-plum": (PLUM, PAGE, GOLD, PAGE), "on-violet": (VIOLET, PAGE, GOLD, PAGE),
    "on-page": (PAGE, PLUM, VIOLET, PLUM), "on-gold": (GOLD, PLUM, VIOLET, PLUM),
    "white": (PLUM, "#fff", "#fff", "#fff"), "black": ("#fff", "#000", "#000", "#000"),
}


def contrast(a, b):
    def lum(h):
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        c = [v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4 for v in c]
        return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


FONTS = '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Literata:opsz,wght@7..72,800&display=block" rel="stylesheet">'
BASE = f"*{{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact}}svg{{display:block}}body{{font:22px/1.5 Inter,sans-serif;color:{PLUM}}}h1,h2,h3,.lit{{font-family:Literata,serif;font-weight:800;letter-spacing:-.03em;line-height:1.08;font-variant-numeric:lining-nums}}"


def icon(name, size=24, color="currentColor", sw=2):  # Lucide outlines, as used in the app
    p = {"home": '<path d="M3 10.500 12 3l9 7.500V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>', "book": '<path d="M12 7v14M3 18V4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v14h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3Z"/>',
         "plus": '<path d="M12 5v14M5 12h14"/>', "gear": '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', "search": '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
         "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', "check": '<path d="m5 12.500 4.500 4.500L19 7.500"/>', "pen": '<path d="M4 20h4L19 9l-4-4L4 16Z"/>', "back": '<path d="m15 5-7 7 7 7"/>', "note": '<path d="M6 3h9l4 4v14H6ZM9 12h7M9 16h5"/>', "cols": '<path d="M5 4v16M12 4v11M19 4v7"/>'}[name]
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">{p}</svg>'


# ---------- made-up books ----------
ART = {
    "sun": '<circle cx="50" cy="62" r="27"/>', "arch": '<path d="M24 110V66a26 26 0 0 1 52 0v44Z"/>', "moon": '<path d="M58 34a26 26 0 1 0 17 40 22 22 0 0 1-17-40Z"/>',
    "hills": '<path d="M0 88c20-26 38-26 54-6s30 14 46-8v76H0Z"/>', "bars": '<path d="M14 46h72v9H14ZM14 64h72v9H14ZM14 82h72v9H14Z"/>', "leaf": '<path d="M50 34c30 18 30 48 0 66-30-18-30-48 0-66Z"/>',
}
BOOKS = {
    "salt": ("The Salt Orchard", "Ines Marlowe", "#0F5C5B", "#F3B49B", "#FDF1E4", "sun"), "glass": ("A Map of Glass Rivers", "T. K. Adair", "#F2B8C6", "#9C1F4B", "#4A0E26", "hills"),
    "lamp": ("Lamplighter’s Daughter", "Orla Finch", "#22305E", "#F7D774", "#FFF7DF", "arch"), "wolves": ("Quiet Wolves", "Daniel Osei", "#D9E3DC", "#2F5D46", "#16352A", "moon"),
    "tenth": ("The Tenth Summer", "Mara Lindqvist", "#E8673C", "#FFE3B8", "#FFF6E8", "bars"), "ivy": ("Ivy, After Dark", "R. Castellan", "#3A1F4D", "#A7D08C", "#F0F7E8", "leaf"),
}


def cover(k, w):
    t, a, bg, art, ink, shape = BOOKS[k]
    lines = t.split(" ")
    return f'<div style="width:{w}px;height:{w * 1.5:.0f}px;flex:none;border-radius:{max(4, w * .05):.0f}px;background:{bg};color:{ink};position:relative;overflow:hidden"><svg style="position:absolute;inset:0;width:100%;height:100%" viewBox="0 0 100 150" fill="{art}"><g transform="translate(0 {0 if shape in ("hills", "arch") else 16})">{ART[shape]}</g></svg><b class="lit" style="position:absolute;left:9%;right:6%;top:6%;font-size:{w * .128:.1f}px;line-height:1.05">{t}</b><span style="position:absolute;left:9%;bottom:5%;font-size:{w * .072:.1f}px;font-weight:600;color:{bg if shape == "hills" else ink}">{a}</span></div>'




def screen(name, css=""):
    data = base64.b64encode((OUT / "screens" / f"{name}.png").read_bytes()).decode()
    return f'<img class="sh" style="{css}" src="data:image/png;base64,{data}" alt="">'


# ---------- banners ----------
FEATURES = (("book", "Track your ARCs"), ("clock", "See what’s due"), ("pen", "Follow each review"), ("note", "Keep your notes"))


def banner(w, h, feats, k):
    return f'''<div style="width:{w}px;height:{h}px;background:{VIOLET};color:{PAGE};position:relative;overflow:hidden"><div style="position:absolute;right:{70 * k}px;top:0;height:{412 * k}px">{mark(PAGE, GOLD, f'style="height:100%;margin-top:{-18 * k}px"')}</div><div style="position:absolute;left:{72 * k}px;top:{64 * k}px">{lockup(PAGE, GOLD, PAGE, f'height="{46 * k}"')}</div><h1 style="position:absolute;left:{72 * k}px;top:{(192 if feats else 196) * k}px;font-size:{(84 if feats else 76) * k}px;line-height:1.02">Read. Review.<br><span style="color:{GOLD}">Next chapter.</span></h1><p style="position:absolute;left:{74 * k}px;top:{(392 if feats else 372) * k}px;font-size:{27 * k}px;font-weight:500">Know which advance copy to read next.</p>''' + (f'<div style="position:absolute;left:{72 * k}px;right:{72 * k}px;bottom:{50 * k}px;display:flex;justify-content:space-between;font-size:{21 * k}px;font-weight:600">' + "".join(f'<span style="display:flex;gap:{13 * k}px;align-items:center">{icon(i, 27 * k, GOLD)}{t}</span>' for i, t in FEATURES) + '</div>' if feats else "") + '</div>'


# ---------- brand book ----------
def sec(cls, body): return f'<section class="{cls}">{body}</section>'
def sw(c, name, note, ink, cls="", css=""): return f'<div class="sw {cls}" style="{css}background:{c};color:{ink}"><b class="lit">{name}</b><span>{c}<br>{", ".join(str(int(c[i:i + 2], 16)) for i in (1, 3, 5))}</span><p>{note}</p></div>'


CSS_B = f"""@page{{size:1600px 900px;margin:0}}section{{width:1600px;height:900px;padding:84px 100px;position:relative;overflow:hidden;break-after:page}}section:last-child{{break-after:auto}}.plum{{background:{PLUM};color:{PAGE}}}.page{{background:{PAGE}}}.vio{{background:{VIOLET};color:{PAGE}}}.gold{{background:{GOLD}}}.lil{{background:{LILAC}}}.gold .sh,.lil .sh{{box-shadow:none}}h1{{font-size:96px}}h2{{font-size:60px;margin-bottom:30px}}h3{{font-size:30px;margin:20px 0 6px}}.lead{{font-size:28px;line-height:1.45;max-width:27em}}.two{{display:grid;grid-template-columns:1fr 1fr;gap:90px;align-items:center}}dt{{font-weight:700;font-size:24px;margin-top:20px}}.g3{{display:grid;grid-template-columns:repeat(3,1fr);gap:40px}}.g4{{display:grid;grid-template-columns:repeat(4,1fr);gap:24px 28px}}.box{{border-radius:22px;display:grid;place-items:center;height:360px}}.six .box{{height:262px}}.six{{gap:28px}}.ol{{box-shadow:inset 0 0 0 2px #DCD0EE}}figcaption{{font-weight:600;margin-top:10px}}.sw{{border-radius:20px;padding:26px 28px;display:flex;flex-direction:column}}.sw b{{font-size:36px}}.sw span{{font-size:18px;line-height:1.4;margin-top:6px}}.sw p{{margin-top:auto;font-size:20px;line-height:1.35}}.pal{{display:grid;grid-template-columns:1.6fr 1fr 1fr;grid-template-rows:1fr 1fr;gap:20px;height:620px}}.pal .big{{grid-row:span 2}}.pal .big b{{font-size:84px}}.pairs div{{height:292px;border-radius:20px;padding:24px;display:flex;flex-direction:column}}.pairs b{{font-size:46px}}.pairs span{{margin-top:auto;font-weight:600;line-height:1.35}}.vt p{{display:grid;grid-template-columns:1fr 1fr;gap:60px;padding:17px 0;border-bottom:1.5px solid {LINE};font-size:26px}}.vt s{{color:{SOFT};text-decoration-thickness:2px}}.sh{{border-radius:40px;display:block;width:100%;box-shadow:0 0 0 2px {LINE}}}.page .sh{{box-shadow:0 0 0 2px #DCD0EE}}.wall{{display:grid;grid-template-columns:repeat(4,1fr);gap:36px;padding:70px 90px;align-items:center}}.app{{display:grid;grid-template-columns:1fr 350px 350px;gap:48px;align-items:center;padding-top:70px;padding-bottom:70px}}.app ul,.ban ul{{padding-left:1.1em}}.app ul{{margin-top:30px}}li{{margin-bottom:12px}}.comp{{display:grid;grid-template-columns:1fr 1fr;gap:44px;align-content:center}}.comp h2{{grid-column:1/-1;margin:0}}.comp .sh{{border-radius:20px}}.ban{{display:grid;grid-template-columns:1.45fr 1fr;gap:56px;padding-top:80px}}.ban img{{width:100%;border-radius:18px;display:block}}.ban p{{margin-top:12px}}.ban li{{margin-bottom:8px;font-size:21px;line-height:1.4}}.ht p{{padding:20px 0;border-bottom:2px solid #DCD0EE}}.ht p:last-child{{border:0}}.ht small{{display:block;font-size:19px;color:#62527C}}"""


def book():
    bad = [("Don’t change the colours", mark("#E0523F", "#4FA8E0", "height=130")), ("Don’t stretch it", mark(PAGE, GOLD, 'width="220" height="100" preserveAspectRatio="none"')), ("Don’t tilt it", mark(PAGE, GOLD, 'height=130 style="transform:rotate(-16deg)"')),
           ("Don’t colour the N gold", mark(GOLD, PAGE, "height=130")), ("Don’t use one without the other", wrap((MX, MY, MW, MH), DRAW(PAGE, "none"), "height=130")), ("Don’t outline it", wrap((MX - 2, MY - 2, MW + 4, MH + 4), f'<g stroke="{LILAC}" stroke-width="2">{DRAW("none", "none")}</g>', "height=130")),
           ("Don’t retype the name", f'<span style="display:flex;gap:16px;align-items:center;color:{PAGE};font:600 29px Arial">{mark(PAGE, GOLD, "height=58")}Next Chapter</span>'), ("Don’t use low contrast", f'<div style="background:{LILAC};width:100%;height:100%;display:grid;place-items:center">{mark("#A78BF5", GOLD, "height=130")}</div>')]
    pairs = [(PAGE, PLUM, "Main text"), (SOFT, RAISED, "Quiet text on cards"), (PLUM, LILAC, "Buttons"), (GOLD, PLUM, "What’s next"), (PAGE, VIOLET, "Welcome and banners"), (GOLD, VIOLET, "Highlights on violet"), (VIOLET, PAGE, "Links on light"), (PLUM, GOLD, "Highlights")]
    ratio = MH / (MW + 24 + WORD_W)
    clear = 655 * ratio / (1 + ratio) / 2  # half the symbol height, in a 655 px column
    p = [
        sec("vio", f'<div style="position:absolute;right:110px;top:-26px">{mark(PAGE, GOLD, "height=730")}</div>{lockup(PAGE, GOLD, PAGE, "height=74")}<div style="position:absolute;left:100px;bottom:84px"><h1 style="font-size:124px">Brand<br>book</h1><p style="margin-top:22px;font-size:26px">Logo, colour, type and voice. January 2027</p></div>'),
        sec("gold", f'<h1>A pile of books.<br>One comes next.</h1><p class="lead" style="margin-top:30px;max-width:25em">Reviewers get advance copies faster than they can read them, and each one has a date. Next Chapter looks at the pile and points at one book.</p><div style="position:absolute;left:100px;right:100px;bottom:0;display:flex;gap:30px;align-items:flex-end;height:330px;overflow:hidden">' + "".join(f'<div style="position:relative;margin-bottom:{m}px">{cover(k, 208)}{r}</div>' for k, m, r in (("lamp", -90, ""), ("ivy", -90, ""), ("salt", 18, f'<svg style="position:absolute;right:20px;top:0" width="36" height="112" viewBox="0 0 24 74"><path fill="{VIOLET}" d="M0 0h24v74L12 63 0 74Z"/></svg>'), ("wolves", -90, ""), ("tenth", -90, ""), ("glass", -90, ""))) + '</div>'),
        sec("plum two", f'<div><h2>The logo</h2><p class="lead">An N for Next. Its last stroke is a bookmark, holding your place.</p><dl><dt>The N</dt><dd>The books you have. Steady and solid.</dd><dt style="color:{GOLD}">The bookmark</dt><dd>The one to read next. Level with the N, top and bottom.</dd><dt>The gap</dt><dd>Always empty, so the background shows through.</dd></dl></div><div style="justify-self:center">{mark(PAGE, GOLD, "height=600")}</div>'),
        sec("page", f'<h2>Three versions</h2><div class="g3"><div><div class="box" style="background:{PLUM}">{lockup(PAGE, GOLD, PAGE, "width=350")}</div><h3>Horizontal</h3><p>First choice. Website, documents, banners.</p></div><div><div class="box" style="background:{PLUM}">{stacked(PAGE, GOLD, PAGE, "height=210")}</div><h3>Stacked</h3><p>Square or narrow spaces, such as social posts.</p></div><div><div class="box" style="background:{PLUM}">{mark(PAGE, GOLD, "height=190")}</div><h3>Symbol</h3><p>App icon, favicon, or anywhere the name is already shown.</p></div></div>'),
        sec("page", '<h2>On every background</h2><div class="g3 six">' + "".join(f'<div><div class="box {"ol" if bg in (PAGE, "#fff") else ""}" style="background:{bg}">{lockup(b, r, t, "width=330")}</div><figcaption>{n}</figcaption></div>' for (bg, b, r, t), n in zip(SCHEMES.values(), ("Plum", "Violet", "Page", "Gold", "One colour, white", "One colour, black"))) + '</div>'),
        sec("page two", f'<div><h2>Space and size</h2><p class="lead">Keep clear space on every side, half the height of the symbol.</p><dl><dt>Smallest symbol</dt><dd>16 px on screen, 5 mm in print.</dd><dt>Smallest horizontal logo</dt><dd>110 px wide on screen, 28 mm in print.</dd></dl><div style="display:flex;gap:44px;align-items:flex-end;margin-top:44px">' + "".join(f'<div style="text-align:center;font-size:18px">{mark(PLUM, VIOLET, f"height={s} style=margin:auto")}<p style="margin-top:10px">{s}</p></div>' for s in (96, 48, 32, 24, 16)) + f'</div></div><div style="background:#E4D8FA;padding:{clear:.1f}px;outline:2px dashed {VIOLET}"><div style="background:{PAGE}">{lockup(PLUM, VIOLET, PLUM, "width=100%")}</div></div>'),
        sec("page", '<h2>Please don’t</h2><div class="g4">' + "".join(f'<figure><div class="box" style="height:248px;overflow:hidden;background:{PLUM}">{x}</div><figcaption>{c}</figcaption></figure>' for c, x in bad) + '</div>'),
        sec("page", f'<h2>Colour</h2><div class="pal">{sw(VIOLET, "Violet", "The loud one. App icon, welcome screen and banners.", PAGE, "big")}{sw(PLUM, "Plum", "The app’s background, and dark text on light.", PAGE)}{sw(LILAC, "Lilac", "Anything you can tap in the dark theme.", PLUM)}{sw(GOLD, "Gold", "The bookmark, and the one book that comes next.", PLUM)}{sw(PAGE, "Page", "The N and text on dark. Background for documents.", PLUM, "ol")}</div>'),
        sec("plum", f'<h2>Colour in the app</h2><p class="lead" style="max-width:38em;margin-bottom:34px">Violet, lilac and gold never mean a deadline. Dates have three colours of their own, always shown with words. The light theme uses darker versions.</p><div class="g3" style="gap:20px">' + "".join(f'<div style="height:226px;display:grid;grid-template-columns:1.9fr 1fr">{sw(c, n, t, i, css="border-radius:20px 0 0 20px;")}<div style="background:{PAGE};border-radius:0 20px 20px 0;padding:26px 20px;display:flex;flex-direction:column"><span style="width:44px;height:44px;border-radius:50%;background:{l};box-shadow:0 0 0 2px #DCD0EE"></span><span style="margin-top:auto;font-size:17px;line-height:1.35;color:{PLUM}">Light<br>{l}</span></div></div>' for c, l, n, t, i in ((LATE, "#B3213A", "Late", "The review date has passed.", PLUM), (SOON, "#9C4300", "Soon", "Seven days or fewer.", PLUM), (OK, "#0F6B45", "On track", "More than a week left.", PLUM), (RAISED, "#FFFFFF", "Card", "Cards and round buttons.", PAGE), (LINE, "#E9DFFA", "Raised", "Menu bar and quiet buttons.", PAGE), (SOFT, "#5F4E7A", "Soft", "Less important text.", PLUM))) + '</div>'),
        sec("page", '<h2>Pairs that read well</h2><div class="g4 pairs">' + "".join(f'<div class="{"ol" if b == PAGE else ""}" style="background:{b};color:{f}"><b class="lit">{contrast(f, b):.1f}</b><span>{n}<br>{"Any size" if contrast(f, b) >= 4.5 else "24 px and up"}</span></div>' for f, b, n in pairs) + '</div><p style="margin-top:26px">The number is the contrast ratio. Small text needs 4.5 or more, large text needs 3.</p>'),
        sec("plum two", f'<div><div class="lit" style="font-size:210px;color:{GOLD};line-height:1">Aa</div><h2 style="margin:26px 0 14px">Literata</h2><p class="lead">ExtraBold. The name, titles, and the numbers that matter. It was drawn for reading books on screens.</p><p class="lit" style="font-size:29px;line-height:1.45;margin-top:34px;letter-spacing:-.01em">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789</p></div><div><div style="font-size:210px;font-weight:700;line-height:1;letter-spacing:-.04em">Aa</div><h2 style="margin:26px 0 14px;font-family:Inter;font-weight:700">Inter</h2><p class="lead">Regular to Bold. Everything else: buttons, lists, dates and longer text. The app already uses it.</p><p style="font-size:27px;font-weight:500;line-height:1.5;margin-top:34px">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789</p></div>'),
        sec("page two", '<div><h2>Type in use</h2><p class="lead">Big and few. One large title on a screen, then plain text.</p><p style="margin-top:28px;max-width:24em">Use normal sentence case. No all-caps labels, and nothing smaller than 13 px in the app.</p></div><div class="ht"><p><small>Screen title, Literata 36, tracking -3%</small><b class="lit" style="font-size:54px">The Salt Orchard</b></p><p><small>Section, Literata 21</small><b class="lit" style="font-size:32px">Reviews to write</b></p><p><small>List title, Inter Semibold 16</small><b style="font-size:25px;font-weight:600">Lamplighter’s Daughter</b></p><p><small>Text, Inter Regular 15</small><span style="font-size:23px">12% a day to finish in time</span></p><p><small>Button, Inter Bold 16</small><b style="font-size:25px">Update progress</b></p></div>'),
        sec("gold two", f'<div><h2>App icon</h2><p class="lead">Page and gold on violet. Android crops it to different shapes, so the symbol stays inside the middle.</p><p style="margin-top:24px;max-width:26em">Notifications and themed icons use the one-colour symbol, because Android adds its own colour.</p></div><div style="display:grid;grid-template-columns:auto auto;gap:44px;justify-content:center;align-items:center">{app_icon(rx=112, bg=PLUM, attr="width=270")}<div style="border-radius:50%;overflow:hidden;width:270px">{app_icon(attr="width=270")}</div><div style="background:{PAGE};border-radius:60px;width:270px;height:270px;display:grid;place-items:center">{app_icon(rx=112, attr="width=180")}</div><div style="background:{LILAC};border-radius:60px;width:270px;height:270px;display:grid;place-items:center">{mark(PLUM, PLUM, "height=150")}</div></div>'),
        sec("lil app", f'<div><h2>The welcome</h2><p class="lead">The symbol hangs from the top of the screen, the way a bookmark hangs in a book. Then one promise, and the ways in.</p><ul><li>Say what the app does before asking for anything.</li><li>Google first, then email.</li><li>Buttons near the thumb.</li></ul></div>{screen("01-welcome")}{screen("02-home")}'),
        sec("page app", f'<div><h2>In the app</h2><p class="lead">Spacious and big, with one book at the top of the screen.</p><ul><li>Gold marks the book to read next, and your star ratings.</li><li>Lilac is for what you tap. In the light theme, that is violet.</li><li>Cards have no borders or shadows. Corners are 28 px, buttons are fully round.</li><li>Main buttons are 64 px tall. Nothing you tap is under 44 px.</li></ul></div>{screen("02-home")}{screen("03-home-light")}'),
        sec("plum wall", "".join(screen(n) for n in ("04-library", "05-book", "06-add", "07-progress"))),
        sec("page wall", "".join(screen(n) for n in ("08-board", "09-settings", "10-library-light", "11-settings-light"))),
        sec("plum comp", f'<h2>On a computer</h2>{screen("12-computer")}{screen("13-computer-light")}<p class="lead" style="grid-column:1/-1;max-width:none;color:{SOFT}">The same pieces, side by side. The theme follows the device until someone chooses in Settings.</p>'),
        sec("page ban", f'<div><h2>Banners</h2><img src="data:image/png;base64,{base64.b64encode((OUT / "banners/link-preview-1200x630.png").read_bytes()).decode()}"><p>Link preview and README. Room for four features.</p></div><div><img src="data:image/png;base64,{base64.b64encode((OUT / "banners/play-feature-1024x500.png").read_bytes()).decode()}"><p>Google Play. No features: it is shown too small to read them.</p><h3>Rules</h3><ul><li>Headline left, symbol right, hanging from the top edge.</li><li>Only &ldquo;Next chapter.&rdquo; is gold.</li><li>Only claim what the app does.</li><li>No Google Play badge until the app is there.</li></ul></div>'),
        sec("plum", '<h2>Voice</h2><p class="lead" style="max-width:38em">A well-read friend who knows your week. Short, kind and exact. Never makes anyone feel guilty about the pile.</p><div class="vt" style="margin-top:30px">' + f'<p style="color:{GOLD};font-weight:700"><span>Say</span><span>Not</span></p>' + "".join(f'<p><span>{a}</span><s>{b}</s></p>' for a, b in (("Read next", "Prioritized item"), ("Reviews to write", "Pending review pipeline"), ("1 day late", "OVERDUE!"), ("12% a day to finish in time", "You’re falling behind"), ("Couldn’t save. Check your connection.", "An error occurred"), ("Add a book", "Create ARC entry"))) + '</div>'),
        sec("page", f'<h2>Files</h2><div class="g3" style="grid-template-columns:repeat(2,1fr);gap:20px 70px;max-width:1300px"><div><h3>logo/</h3><p>Horizontal, stacked and symbol as SVG, for plum, violet, page and gold, plus white and black. The name is drawn as shapes, so no font is needed.</p></div><div><h3>logo/app-icon.svg</h3><p>Full square. Also as a 512 px PNG for Google Play.</p></div><div><h3>banners/</h3><p>Link preview 1200 x 630, Google Play 1024 x 500, README 2400 x 1260.</p></div><div><h3>screens/</h3><p>Every screen in this book, from the real app.</p></div><div><h3>source/build.py</h3><p>Makes all of these files again.</p></div><div><h3>Fonts</h3><p>Literata and Inter. Both free under the SIL Open Font License, from Google Fonts.</p></div></div>'),
    ]
    return f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Next Chapter brand book</title>{FONTS}<style>{BASE}{CSS_B}</style></head><body>{"".join(p)}</body></html>'


def web_icons(shot):
    """Everything the website and installed app use, straight into public/."""
    pub = "../public"
    tile = lambda size, scale=3.05, **k: app_icon(attr=f'width="{size}"', scale=scale, **k)
    icon_shots = [
        (tile(192, 4.2, rx=112), "android-chrome-192x192.png", 192), (tile(512, 4.2, rx=112), "android-chrome-512x512.png", 512),
        (tile(192), "maskable-192x192.png", 192), (tile(512), "maskable-512x512.png", 512), (tile(180, 3.6), "apple-touch-icon.png", 180),
        (tile(16, 5, rx=96), "favicon-16x16.png", 16), (tile(32, 5, rx=96), "favicon-32x32.png", 32), (tile(48, 5, rx=96), "favicon-48x48.png", 48),
        # Android shows only the shape of this one, next to notifications.
        (app_icon(attr='width="96"', scale=5, bg="none", b="#fff", r="#fff"), "badge-96x96.png", 96),
    ]
    shot([(html, f"{pub}/{name}", size, size, 1) for html, name, size in icon_shots])
    from PIL import Image
    pics = [Image.open(OUT / pub / f"favicon-{n}x{n}.png") for n in (48, 32, 16)]
    pics[0].save(OUT / pub / "favicon.ico", sizes=[(48, 48), (32, 32), (16, 16)], append_images=pics[1:])
    (OUT / pub / "favicon-48x48.png").unlink()
    (OUT / pub / "icon.svg").write_text(app_icon(rx=112, scale=4.2), encoding="utf8")
    (OUT / pub / "og.png").write_bytes((OUT / "banners" / "link-preview-1200x630.png").read_bytes())


def android_icons():
    """Launcher, splash, notification and shortcut pictures, as Android vectors."""
    res = OUT.parent / "android" / "app" / "src" / "main" / "res" / "drawable"

    def vector(name, size, width, b, r, extra=""):
        # `width` of the symbol inside a picture of `size` dp
        k = width / MW
        x, y = size / 2 - (MX + MW / 2) * k, size / 2 - (MY + MH / 2) * k
        paths = re.sub(r'<path fill="([^"]+)" d="([^"]+)"/>', r'<path android:fillColor="\1" android:pathData="\2" />', DRAW(b, r))
        (res / f"{name}.xml").write_text(f'<?xml version="1.0" encoding="utf-8"?>\n<!-- Made by brand/source/build.py -->\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{size}" android:viewportHeight="{size}">\n    {extra}<group android:scaleX="{k:.4f}" android:scaleY="{k:.4f}" android:translateX="{x:.3f}" android:translateY="{y:.3f}">{paths}</group>\n</vector>\n', encoding="utf8")

    vector("ic_launcher_foreground", 108, 38, PAGE, GOLD)
    vector("ic_launcher_monochrome", 108, 38, "#FFFFFF", "#FFFFFF")
    vector("ic_splash", 288, 112, PAGE, GOLD)
    vector("ic_stat_next_chapter", 24, 20, "#FFFFFF", "#FFFFFF")


def main():
    android_icons()
    for d in ("logo", "banners"):
        (OUT / d).mkdir(exist_ok=True)
    for name, (_, b, r, t) in SCHEMES.items():
        for kind, svg in (("symbol", mark(b, r)), ("horizontal", lockup(b, r, t)), ("stacked", stacked(b, r, t))):
            (OUT / "logo" / f"{kind}-{name}.svg").write_text(svg, encoding="utf8")
    (OUT / "logo" / "app-icon.svg").write_text(app_icon(), encoding="utf8")
    shots = [
        (app_icon(attr='width="512"'), "logo/play-icon-512x512.png", 512, 512, 1),
        (banner(1200, 630, True, 1), "banners/link-preview-1200x630.png", 1200, 630, 1),
        (banner(1200, 630, True, 1), "banners/readme-banner-2400x1260.png", 1200, 630, 2),
        (banner(1024, 500, False, .86), "banners/play-feature-1024x500.png", 1024, 500, 1),
    ]
    with ThreadPoolExecutor(1) as pool:  # Playwright needs a thread of its own
        pool.submit(shoot, shots).result()
    (OUT / "next-chapter-brand-book.html").write_text(book(), encoding="utf8")
    with ThreadPoolExecutor(2) as pool:  # independent, so side by side
        for job in [pool.submit(pdf), pool.submit(web_icons, shoot)]:
            job.result()


def shoot(shots):
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        for html, path, w, h, scale in shots:
            pg = br.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale)
            pg.set_content(f"<!DOCTYPE html><meta charset=utf-8>{FONTS}<style>{BASE}</style>{html}", wait_until="load")
            load_fonts(pg)
            pg.screenshot(path=str(OUT / path), omit_background=True)
            pg.close()


def pdf():
    with sync_playwright() as p:
        pg = p.chromium.launch(channel="chrome").new_page(viewport={"width": 1600, "height": 900})
        pg.goto((OUT / "next-chapter-brand-book.html").as_uri(), wait_until="load")
        load_fonts(pg)
        pg.pdf(path=str(OUT / "next-chapter-brand-book.pdf"), width="1600px", height="900px", print_background=True)


def load_fonts(pg):
    ok = pg.evaluate("Promise.all(['800 40px Literata','400 16px Inter','700 16px Inter'].map(f => document.fonts.load(f))).then(async r => { await document.fonts.ready; return r.every(f => f.length) })")
    assert ok, "Fonts did not load. Check the connection."


if __name__ == "__main__":
    main()
