"""Erzeugt alle Logo-Dateien aus einer Quelle.

    python3 werkzeuge/logo/erzeuge.py

Schreibt nach assets/logo/ (SVG + PNG) und assets/bilder/favicon.png.
Das Vorschaubild wird daraus separat gebaut (assets/bilder/vorschau-quelle.html).
"""
from __future__ import annotations

import pathlib
import subprocess
import sys

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
WURZEL = pathlib.Path(__file__).resolve().parents[2]
LOGO = WURZEL / "assets" / "logo"
BILDER = WURZEL / "assets" / "bilder"

ROT, WEISS, SCHWARZ = "#d62839", "#ffffff", "#141412"
BOX = "4 -2 92 92"

KOPF = ("M42 28 H58 A26 26 0 0 1 84 54 V60 A26 26 0 0 1 58 86 H42 A26 26 0 0 1 16 60 V54 "
        "A26 26 0 0 1 42 28 Z")
AUGEN = ("M36 55 m-8.5 0 a8.5 8.5 0 1 0 17 0 a8.5 8.5 0 1 0 -17 0 Z "
         "M63 57 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z")
OHREN = ('<rect x="8" y="50" width="10" height="18" rx="5"/>'
         '<rect x="82" y="50" width="10" height="18" rx="5"/>')


def svg(farbe: str) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{BOX}" role="img" aria-label="Applied Robotics TU Berlin">
  <title>Applied Robotics TU Berlin</title>
  <g transform="rotate(-9 50 58)" fill="{farbe}">
    <path d="M50 30 C50 20 58 18 61.5 12.5" fill="none" stroke="{farbe}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="64" cy="9" r="6.5"/>
    {OHREN}
    <path fill-rule="evenodd" d="{KOPF} {AUGEN}"/>
  </g>
</svg>
'''


def png(quelle: pathlib.Path, ziel: pathlib.Path, groesse: int, hintergrund: str | None = None):
    """Rendert eine SVG-Datei in fester Größe; ohne hintergrund mit Transparenz."""
    rand = "0" if hintergrund is None else "8%"
    flaeche = "transparent" if hintergrund is None else hintergrund
    html = (f'<!doctype html><meta charset="utf-8"><style>html,body{{margin:0}}'
            f'body{{width:{groesse}px;height:{groesse}px;background:{flaeche};'
            f'display:flex;align-items:center;justify-content:center}}'
            f'img{{width:calc(100% - 2*{rand});height:auto}}</style>'
            f'<img src="{quelle.name}">')
    tmp = quelle.with_name("_render.html")
    tmp.write_text(html)
    befehl = [CHROME, "--headless", "--disable-gpu", "--hide-scrollbars",
              f"--screenshot={ziel}", f"--window-size={groesse},{groesse}",
              "--virtual-time-budget=3000"]
    if hintergrund is None:
        befehl.append("--default-background-color=00000000")
    befehl.append(f"file://{tmp}")
    subprocess.run(befehl, capture_output=True)
    tmp.unlink(missing_ok=True)
    if not ziel.exists():
        sys.exit(f"Rendern fehlgeschlagen: {ziel}")
    print(f"  {ziel.relative_to(WURZEL)}  {groesse}px")


LOGO.mkdir(parents=True, exist_ok=True)
(LOGO / "logo.svg").write_text(svg(ROT))
(LOGO / "logo-weiss.svg").write_text(svg(WEISS))
(LOGO / "logo-schwarz.svg").write_text(svg(SCHWARZ))
print("SVG geschrieben")

print("PNG:")
for groesse in (1024, 192, 96):
    name = "logo.png" if groesse == 1024 else f"logo-{groesse}.png"
    png(LOGO / "logo.svg", LOGO / name, groesse)
png(LOGO / "logo-weiss.svg", LOGO / "logo-weiss.png", 1024)
png(LOGO / "logo-schwarz.svg", LOGO / "logo-schwarz.png", 1024)
png(LOGO / "logo.svg", BILDER / "favicon.png", 180, hintergrund="#141412")
print("fertig")
