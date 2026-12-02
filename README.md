# Guardian — IEI CA1 Group 02 · Animated Presentation

Open `index.html` in Chrome, Edge, Firefox or Safari. It works offline: no server, backend, API key or internet connection is needed.

## Controls
| Action | Keys / input |
|---|---|
| Next slide | → · ↓ · Space · PageDown · Enter · swipe left · Next button |
| Previous slide | ← · ↑ · Shift+Space · PageUp · swipe right · Prev button |
| First / last | Home / End |
| Fullscreen | F or the fullscreen button |
| Jump to slide | add `#n` to the URL, e.g. `index.html#11` |
| Journey map focus | Slide 11: click a stage or cell to spotlight that stage; click it again to clear |

The controls fade in when you move the mouse and hide again during presenting. If the OS has reduced motion turned on, the deck switches to short fades only.

## Files
```
index.html            slides (all content)
css/style.css         design system: tokens, type scale, layouts, motion, print rules
js/deck.js            navigation, scaling, counters, transitions, journey interaction
assets/fonts/         Manrope (variable, OFL)
assets/img/           product photography taken from the original deck
presentation.pdf      static 16:9 version, one slide per page, final animation states
presentation.pptx     PowerPoint version of the PDF (one full-slide image per slide, slide text in speaker notes)
tools/export_pdf.py   regenerates presentation.pdf with Playwright
tools/export_pptx.py  regenerates presentation.pptx from the slide PNGs
```

## Rebuild the PDF
```
pip install playwright
python -m playwright install chromium
python tools/export_pdf.py
```
To rebuild the PowerPoint (needs `pip install python-pptx`):
```
python tools/export_pdf.py --png build/png
python tools/export_pptx.py build/png
```
To get a static version of every slide in the browser, open `index.html?print` (you can also print that page to PDF).
