"""Export the deck to presentation.pdf (and optional per-slide PNG previews).

Usage:
    python tools/export_pdf.py            # writes presentation.pdf
    python tools/export_pdf.py --png out  # also writes out/slide-01.png ...

Requires: pip install playwright && python -m playwright install chromium
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri() + "?print"


def main():
    png_dir = None
    if "--png" in sys.argv:
        png_dir = Path(sys.argv[sys.argv.index("--png") + 1])
        png_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.goto(URL, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(400)

        # sanity check: nothing may overflow its slide
        report = page.evaluate(
            """() => [...document.querySelectorAll('.slide')].map((s, i) => {
                const r = s.getBoundingClientRect(); const bad = [];
                s.querySelectorAll('*').forEach(el => {
                  if (el.closest('.art, .bg, .bottle, .glow, .visual, svg')) return;
                  const b = el.getBoundingClientRect();
                  if (!b.width || !b.height) return;
                  if (b.right > r.right + 1 || b.bottom > r.bottom + 1 || b.left < r.left - 1 || b.top < r.top - 1)
                    bad.push((el.className || el.tagName) + ' ' + Math.round(b.bottom - r.top));
                });
                return { slide: i + 1, overflow: bad.slice(0, 5) };
            })"""
        )
        for row in report:
            if row["overflow"]:
                print("overflow", row)

        if png_dir:
            n = page.evaluate("document.querySelectorAll('.slide').length")
            for i in range(n):
                el = page.locator(".slide").nth(i)
                el.screenshot(path=str(png_dir / f"slide-{i + 1:02d}.png"))

        page.emulate_media(media="print")
        page.pdf(
            path=str(ROOT / "presentation.pdf"),
            width="1920px",
            height="1080px",
            print_background=True,
            prefer_css_page_size=True,
            margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
        )
        browser.close()
    print("wrote", ROOT / "presentation.pdf")


if __name__ == "__main__":
    main()
