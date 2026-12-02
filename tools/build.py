"""Build both outputs from the shared content (site/js/content.js + site/data/sport_year.json).

1. Web page – templates/page.html rendered in Chrome and saved as static HTML to site/index.html
   (accessible article: headings, text, charts with descriptions, hover values and data tables; works without JS).
   Published on GitHub Pages (the site/ folder).
2. Facebook materials – templates/slides.html rendered in Chrome, written to materials/facebook/ (in the repository,
   not on the web page; file names are Polish – they are deliverables for a Polish audience):
     slajd_01.png … slajd_10.png      1080×1350 slides, in upload order
     aktywnosc_miesiaca_YYYY-MM.png   separate "activity of the month" image for the monthly post
     sportowy_rok_poznania.pdf        tagged PDF printed from the HTML (real text, readable by screen readers)
     post.md                          post text + alternative text (ALT) of every image
   Slide 1 is also copied to site/img/og-image.png (link preview image of the web page).

Run:    uv run python -I tools/build.py
Fails (exit 1) on browser errors or when content overflows a slide. Requires Google Chrome (Playwright channel="chrome").
"""
import functools
import http.server
import json
import pathlib
import shutil
import sys
import threading

from playwright.sync_api import TimeoutError as PlaywrightTimeout
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "materials/facebook"
PDF_NAME = "sportowy_rok_poznania.pdf"
OG_IMAGE = ROOT / "site/img/og-image.png"

# Post template (Polish – content for residents).
POST_TEMPLATE = """# Post na Facebooka – Sportowy rok Poznania

## Wersja długa
Poznań nie robi sobie przerwy od sportu – zmienia tylko dyscyplinę. 🚴
Od wiosny do jesieni jeździmy na rowerach: {bikes_sentence}. Lipiec i sierpień to {summer_pools_share}% sezonu basenów letnich. Od jesieni do wiosny pływamy pod dachem, a szczyt przypada na październik. Zimą przesiadamy się na łyżwy: grudzień i styczeń to ponad połowa sezonu lodowisk.
Przejrzyj karuzelę, a na stronie sprawdź, co Poznań trenuje w Twoim ulubionym miesiącu: [link]
#Poznań #BadamPoznań #DaneMiejskie #SportowyPoznań #PoznańWLiczbach

## Wersja krótka
Poznań ćwiczy cały rok – zmienia tylko dyscyplinę. Maj: {bikes_short} przejazdów rowerem. Lipiec–sierpień: baseny letnie. Październik: pływalnie. Grudzień–styczeń: łyżwy. Cały sportowy rok: [link] #Poznań #BadamPoznań

## Teksty alternatywne (Facebook → Edytuj zdjęcie → Tekst alternatywny)
"""
MONTHS_LOCATIVE = ["styczniu", "lutym", "marcu", "kwietniu", "maju", "czerwcu", "lipcu", "sierpniu", "wrześniu",
                   "październiku", "listopadzie", "grudniu"]


def plural_passes(n: float, forms=("przejazd", "przejazdy", "przejazdów")) -> str:
    """Polish noun form after an integer (1 / 2–4 except 12–14 / 5+)."""
    n = abs(round(n))
    if n == 1:
        return forms[0]
    return forms[1] if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else forms[2]


def in_month(period: str) -> str:
    """'2026-05' -> 'w maju 2026' ('we' before 'wrześniu')."""
    year, month = period[:4], int(period[5:])
    return f"{'we' if month == 9 else 'w'} {MONTHS_LOCATIVE[month - 1]} {year}"


def serve() -> int:
    """Serve the repo root on a random local port (fetch() of the JSON does not work over file://)."""
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_address[1]


def open_template(browser, port: int, template: str, errors: list[str], viewport: dict):
    """Open a build template from templates/ and wait until its renderer sets body[data-ready]."""
    page = browser.new_page(viewport=viewport, device_scale_factor=1)
    page.on("console", lambda m: errors.append(m.text)
            if m.type == "error" and not m.text.startswith("Failed to load resource") else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}")
            if r.status >= 400 and not r.url.endswith("favicon.ico") else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda r: errors.append(f"request failed: {r.url}"))
    page.goto(f"http://127.0.0.1:{port}/templates/{template}")
    try:
        page.wait_for_selector("body[data-ready='1']", timeout=15000)
    except PlaywrightTimeout:
        sys.exit(f"{template} did not render. Errors:\n  " + "\n  ".join(errors))
    page.wait_for_load_state("networkidle")
    return page


def render_slides(browser, port: int, errors: list[str]) -> tuple[list[dict], str]:
    """Screenshot every <section class="slide"> and print the carousel to a tagged PDF."""
    OUT.mkdir(parents=True, exist_ok=True)
    for old in [*OUT.glob("slajd_*.png"), *OUT.glob("aktywnosc_miesiaca_*.png")]:
        old.unlink()
    page = open_template(browser, port, "slides.html", errors, {"width": 1200, "height": 1500})
    overflow = page.evaluate("document.body.dataset.overflow")
    slides = []
    for el in page.query_selector_all("section.slide"):
        name, alt, extra = (el.get_attribute(a) for a in ("data-name", "data-alt", "data-extra"))
        file = OUT / f"{name}.png"
        el.screenshot(path=str(file))
        slides.append({"file": file, "alt": alt, "extra": bool(extra)})
    # tagged PDF straight from the HTML: real, selectable text and document structure (the print CSS of
    # slides.html gives one 1080×1350 page per slide and leaves out the monthly image)
    page.pdf(path=str(OUT / PDF_NAME), prefer_css_page_size=True, print_background=True, tagged=True, outline=True)
    page.close()
    return slides, overflow


def build_page(browser, port: int, errors: list[str]) -> None:
    """Render templates/page.html and save it as static HTML (no build script, no <base>) to site/index.html."""
    page = open_template(browser, port, "page.html", errors, {"width": 1280, "height": 900})
    html = page.evaluate("""() => {
        document.querySelectorAll('[data-build]').forEach((el) => el.remove());
        // drop the template's build comment from <head>
        [...document.head.childNodes].filter((n) => n.nodeType === Node.COMMENT_NODE).forEach((n) => n.remove());
        delete document.body.dataset.ready;
        return '<!doctype html>\\n' + document.documentElement.outerHTML;
    }""")
    (ROOT / "site/index.html").write_text(html + "\n")
    page.close()


def build_post(data: dict, slides: list[dict]) -> str:
    """Facebook post (long + short version) and the ALT text of every image, all numbers from the JSON."""
    bikes = data["bikes_best_month_of_year"]
    summer_pools_share = round(data["profile"]["summer_pools"][6] + data["profile"]["summer_pools"][7])
    count = f"{bikes['value']:,.0f}".replace(",", " ")
    text = POST_TEMPLATE.format(
        bikes_sentence=f"{in_month(bikes['period'])} liczniki zarejestrowały {count} {plural_passes(bikes['value'])} – "
                       "najlepszy miesiąc od początku roku",
        bikes_short=f"{bikes['value'] / 1e6:.2f}".replace(".", ",") + " mln",
        summer_pools_share=summer_pools_share)
    return text + "".join(f"\n**{s['file'].name}**  \n{s['alt']}\n" for s in slides)


def main() -> None:
    errors: list[str] = []
    port = serve()
    data = json.loads((ROOT / "site/data/sport_year.json").read_text())
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        slides, overflow = render_slides(browser, port, errors)
        post = build_post(data, slides)
        (OUT / "post.md").write_text(post)
        shutil.copy2(OUT / "slajd_01.png", OG_IMAGE)
        build_page(browser, port, errors)
        browser.close()

    carousel = [s for s in slides if not s["extra"]]
    print(f"{len(carousel)} slides + {len(slides) - len(carousel)} extra -> {OUT.relative_to(ROOT)}; page -> site/index.html")
    if errors:
        print("BROWSER ERRORS:", *errors, sep="\n  ")
    if overflow:
        print(f"WARNING – content overflows the slide: {overflow}")
    if errors or overflow:
        sys.exit(1)


if __name__ == "__main__":
    main()
