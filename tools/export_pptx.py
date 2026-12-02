"""Build presentation.pptx: one full-bleed 16:9 image per slide, slide text in speaker notes.

    python tools/export_pdf.py --png build/png   # renders slide-01.png ... slide-22.png
    python tools/export_pptx.py build/png        # writes presentation.pptx (needs python-pptx, playwright)
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from pptx import Presentation
from pptx.util import Emu

ROOT = Path(__file__).resolve().parent.parent


def main():
    png = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "build" / "png")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        page = b.new_page(viewport={"width": 1920, "height": 1080})
        page.goto((ROOT / "index.html").as_uri() + "?print")
        texts = page.eval_on_selector_all(".slide", "els => els.map(e => e.innerText)")
        b.close()
    pres = Presentation()
    pres.slide_width, pres.slide_height = Emu(12192000), Emu(6858000)  # 13.333 x 7.5 in
    blank = pres.slide_layouts[6]
    for i, raw in enumerate(texts):
        slide = pres.slides.add_slide(blank)
        pic = slide.shapes.add_picture(str(png / f"slide-{i + 1:02d}.png"), 0, 0,
                                       pres.slide_width, pres.slide_height)
        text = "\n".join(l.strip() for l in raw.splitlines() if l.strip())
        pic._element.nvPicPr.cNvPr.set("descr", " ".join(text.split())[:1000])
        slide.notes_slide.notes_text_frame.text = text
    pres.core_properties.title = "Guardian - IEI CA1 Group 02"
    pres.save(ROOT / "presentation.pptx")
    print("wrote presentation.pptx,", len(pres.slides), "slides")


if __name__ == "__main__":
    main()
