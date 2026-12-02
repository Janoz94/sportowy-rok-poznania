"""Accessibility checks for the published web page (site/index.html).

Runs the axe-core WCAG 2.1 AA audit (axe-core loaded from jsDelivr) in light and dark colour scheme, at desktop and
phone width, with all data tables expanded; also checks that the page never scrolls horizontally.

Run: uv run python -I tools/check_page.py   (exit 1 when a check fails)
"""
import functools
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
AXE_URL = "https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js"
AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]


def serve() -> int:
    """Serve site/ on a random local port."""
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT / "site"))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_address[1]


def main() -> None:
    port = serve()
    ok = True
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        for scheme in ("light", "dark"):
            for name, viewport in (("desktop", {"width": 1280, "height": 900}), ("phone", {"width": 375, "height": 800})):
                page = browser.new_page(viewport=viewport, color_scheme=scheme)
                page.goto(f"http://127.0.0.1:{port}/index.html")
                page.wait_for_load_state("networkidle")
                page.evaluate("document.querySelectorAll('details').forEach((d) => { d.open = true; })")
                page.add_script_tag(url=AXE_URL)
                violations = page.evaluate(
                    """(tags) => axe.run(document, {runOnly: {type: 'tag', values: tags}}).then((r) => r.violations
                        .map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}x), e.g. ${v.nodes[0].target}`))""",
                    AXE_TAGS)
                horizontal_scroll = page.evaluate("document.documentElement.scrollWidth > innerWidth")
                passed = not violations and not horizontal_scroll
                ok &= passed
                print(f"{scheme:5} {name:7}: {'OK' if passed else 'FAIL'}"
                      + ("; horizontal scroll" if horizontal_scroll else ""))
                for v in violations:
                    print("   ", v)
                page.close()
        browser.close()
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
