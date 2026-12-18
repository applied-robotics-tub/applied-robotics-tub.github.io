# Design-Richtung

Stand: umgesetzt am 08.11.2026, erweitert am 28.11.2026 (Zeichnungen,
Projektseiten, Werkstatt, Stand).

## Idee

Die Seite ist eine Werkstattseite, keine Landingpage. Vorbilder sind das
Datenblatt eines Bauteils und die Beschriftung an einer Industriemaschine:
eine schmale Spalte mit Bezeichnungen links, Inhalte rechts davon,
Haarlinien statt Kästen, eine einzige Signalfarbe. Das Signalrot nimmt das
Rot des Logos auf und kennt man von Not-Halt-Schaltern und Warnmarkierungen.
Es ist die einzige Farbe auf der Seite, alles andere ist Graphit.

Seit 05.12.2026 ist das Standard-Design hell (Hellblau) und der 3D-Arm dunkel
(`arm_3d_stil: "dunkel"`). Das Logo (`logo: "kopf"`) ist seit 13.12.2026 ein neu
gezeichneter runder Roboterkopf mit Antenne und seitlichen Ohren: alles aus Kreisen,
keine Kante, leicht geneigt, Augen unterschiedlich groß. Der vorherige kantige Kopf
wurde ersetzt, weil er wie ein Wettkampf- oder E-Sport-Zeichen wirkte und damit das
Gegenteil dessen aussagte, was die Gruppe ist. Alle Dateien entstehen aus einer
Quelle: `python3 werkzeuge/logo/erzeuge.py` schreibt SVG, PNG und Favicon.
Die TU-Arm-Fassung liegt weiter in assets/logo/.

## Farben

| Rolle               | Standard          | alt. Hell | Verwendung |
|---------------------|-------------------|-----------|------------|
| Hintergrund         | `#d9dadb`         | `#f4f4f1` | Seitenfläche. Hellgrau, neutral (seit 07.12.2026; davor Neutralgrau `#cecfd0`, Hellblau `#dbe9f8`/`#eef4fb`, Nachtblau `#18243a`, `#141412`) |
| Fläche              | `#cbcccf`         | `#e9e8e2` | abgesetzte Zeilen, Fußbereich, Bildflächen |
| Linie               | `#b4b5b8`         | `#cfcdc3` | Haarlinien zwischen Zeilen und Abschnitten |
| Text                | `#1b1d21`         | `#171611` | Fließtext und Überschriften |
| Text leise          | `#3d4148`         | `#5a584e` | Bezeichnungen, Metadaten |
| Signal (Akzent)     | `#d62839`         | `#d62839` | Primär-Knopf, Fokusrahmen, Linkunterstreichung, aktiver Menüpunkt, Linie über Abschnittstiteln und Steckbrief; in Zeichnungen Gelenke, Zielkreuz, Fahrspur, „läuft“ |
| Signal-Text         | `#951424`         | –         | Rot für kleine Schrift: Projektstatus, Begriffe in „Was du lernst“ (5,8:1) |
| Platzhalter         | `#ff7a93`         | `#b0123a` | gestrichelte Markierung fehlender Inhalte (verschwindet mit den Inhalten) |

Das Signalrot nimmt das Rot des Logos auf, ist aber aufgehellt: Das
Logo-Rot `#A90C18` hat auf dem dunklen Hintergrund nur 2,4:1 Kontrast und
wäre als Unterstreichung kaum zu erkennen. `#d62839` kommt auf 3,1:1 gegen
den Hintergrund und trägt weißen Text mit 5,0:1.

Rot wird als Textfarbe nur in der hellen Fassung `#ff6b78` und nur für
kurze Auszeichnungen verwendet (Status, Begriffe). Links sind textfarben mit roter
Unterstreichung, so funktionieren sie in beiden Modi. Text auf Rot ist
immer Weiß.

## Schrift

Eine Familie mit zwei Rollen: **Archivo**, eine Grotesk mit Breitenachse,
ursprünglich für technische Drucksachen und Tabellen gedacht. Sie wird
selbst gehostet, nicht über Google Fonts geladen. Damit bleibt die
Datenschutzerklärung unverändert.

- **Anzeige:** Archivo schmal (`font-stretch` ca. 70 %), Gewicht 700, für H1
  und H2. Wirkt wie Maschinenbeschriftung, ohne Großbuchstaben-Sperrung.
- **Text:** Archivo normal breit, 400 / 600. Zahlen in Terminen
  tabellarisch (`font-variant-numeric: tabular-nums`).

Kein Monospace mehr als Deko.

| Stufe   | Größe (mobil → Desktop) | Verwendung |
|---------|-------------------------|------------|
| Anzeige | 44 → 88 px, Zeilenhöhe 0,95 | H1 Startseite |
| H1      | 36 → 56 px              | H1 Unterseiten |
| H2      | 26 → 34 px              | Abschnittstitel |
| H3      | 18 px, 600              | Zeilentitel |
| Text    | 17 px, Zeilenhöhe 1,55  | Fließtext |
| Klein   | 14 px                   | Bezeichnungen, Metadaten, Fuß |

## Layout

- **Linksbündig, asymmetrisch.** Ab Tablet-Breite ein 12er-Raster:
  Abschnittstitel in Spalte 1–3, Inhalt in 4–12 (Datenblatt-Prinzip).
  Mobil steht der Titel über dem Inhalt.
- **Startseite:** links Überschrift, Einleitung und Mail-Knopf (Spalten 1–5),
  rechts die Arm-Zeichnung (6–12). Darunter der Steckbrief als waagerechte
  Leiste über die volle Breite.
- **Technische Zeichnungen statt Fotos**, solange es keine eigenen Fotos gibt:
  Linien in Textfarbe auf dem Seitengrund, Raster gepunktet, Maßketten,
  Eckmarken am Rahmen wie bei einem Zeichnungsblatt. Sie zeigen echte
  Projektdaten (Gliedlängen aus dem URDF, Messwerte live), keine Deko.
- **Projektseiten:** Zeichnung bzw. Simulation oben, dann „So funktioniert es“
  als nummerierte Kette, Datenblatt (Zeilen), Fortschritt (Balken aus
  Segmenten + Liste), Baujournal (Datum | Text).
- **Tabellen und Zeilen statt Karten**, wo Inhalte tabellarisch sind:
  Termine (Datum | Zeit | Ort | Was), Vorstand (Funktion | Name | Aufgaben),
  Lernbereiche (Begriff | Erklärung), Abgrenzungen als einfache Liste.
- **Karten nur für Projekte**, weil ein Projekt ein abgegrenztes Objekt mit
  Bild ist. Ohne Rahmen und ohne Schatten: Bild, darunter Text, Trennlinie.
- **Schritte** auf „Mitmachen“ sind eine echte Reihenfolge und bleiben
  nummeriert, aber als normale Ziffern („1“), nicht „01“.

## Radius, Schatten, Linien

- Radius: 0 für Struktur, Bilder und Tabellen. 2 px nur für Knöpfe.
- Schatten: keine.
- Linien: 1 px Haarlinie zwischen Zeilen, 2 px Textfarbe über einem
  Abschnittstitel. Keine farbigen Seitenränder.

## Abstände

Grundeinheit 8 px, gestaffelt statt überall gleich:
Zeilen innerhalb einer Liste 12–16 px, zwischen Blöcken eines Abschnitts
32 px, zwischen Abschnitten 80–112 px (Desktop) bzw. 56 px (mobil).
Dichte Inhalte wie Termine und Vorstand stehen enger.

## Bewegung

Grundsatz: Bewegung nur, wenn sie etwas erklärt.

- **Bedienelemente:** nur als Reaktion auf eine Nutzeraktion, nur
  `transform` und `opacity`, 120–160 ms `ease-out`. Knopf beim Drücken 1 px
  nach unten, Unterstreichung beim Hover.
- **Zeichnungen dürfen sich selbst bewegen**, weil die Bewegung der Inhalt
  ist: Der Arm setzt Figuren um, der Linienfolger fährt. Beides pausiert,
  sobald es nicht im Bild ist.
- **Systemkette** baut sich einmal auf, wenn sie ins Bild kommt (Linien
  ziehen sich, ca. 500 ms). Sonst keine Einblend-Animationen beim Scrollen.
- Ein einziges Dauersignal: der pulsierende Punkt bei „läuft“.
- Bei `prefers-reduced-motion`: kein Demo-Programm, kein Aufbauen, kein
  Pulsieren; die Simulation startet erst auf Knopfdruck.

## Abgleich mit typischen KI-Mustern

- Keine Systemschrift-only, kein Inter, keine Serifen-Headline.
- Kein Creme/Terrakotta, kein Lila/Indigo, kein Neon-Cyan mit Glow, kein
  reines Schwarz/Weiß.
- Nichts zentriert, kein Badge über der Headline, kein Knopf-Paar,
  keine 3-Feature-Karten.
- Keine Karten außer bei Projekten, keine einheitlichen Radien/Schatten,
  keine farbigen Kartenränder.
- Keine Icons über Überschriften, keine Zahlenreihen, keine Scroll-Animationen
  außer dem einmaligen Aufbau der Systemkette.
- Keine Partikel-/Sternenhintergründe, keine KI-Bilder, keine 3D-Renderings
  als Dekoration: Wo Fotos fehlen, stehen Zeichnungen mit echten Daten.
  Einzige Ausnahme ist der eigene Arm als 3D-Modell (siehe „3D-Bühne“).

## Selbstkontrolle nach der Umsetzung

Die drei generischsten Stellen nach dem ersten Durchgang und was geändert wurde:

1. **Abschluss-Block „Vorbeikommen“ mit zweitem Signalknopf** am Ende der
   Startseite – das klassische Landingpage-Schlussbanner. Entfernt; der
   Mail-Link steht jetzt als Textlink direkt unter dem nächsten Termin, wo die
   Frage „wie komme ich hin?“ tatsächlich entsteht.
2. **Fünf gleich gebaute Abschnitte hintereinander** (Titel links, Inhalt
   rechts, gleicher Abstand). „Was wir nicht sind“ ist jetzt Teil von „Für
   wen“ als schmale Nebenspalte, dadurch ist die Seite dichter und weniger
   gleichförmig.
3. **Einleitungssatz unter „Was du lernst“**, der nur die Überschrift
   wiederholte („Praktische Grundlagen in vier Bereichen …“). Gestrichen.

## Selbstkontrolle Erweiterung 28.11.2026

1. **Arm-Zeichnung zweimal auf der Startseite** (Bühne und Projektkarte).
   Bewusst so gelassen, bis ein Foto des Arms da ist: Die Karte zeigt dann
   automatisch das Foto. Die Karte ist ein Standbild ohne Maße.
2. **Senkrechte Maßzahl „z“ in der Zeichnung** überdeckte die Figuren.
   Entfernt; z steht nur noch in der Messwertzeile darunter.
3. **Einblenden der Zeitleiste „Stand“** am Seitenende: Sie lag so tief, dass
   der Auslöser nicht zuverlässig griff. Die Zeitleiste steht jetzt ohne
   Animation da.

## 3D-Bühne (03.12.2026)

Auf der Startseite steht der eigene Arm als 3D-Modell in Bewegung. Das ist die
eine Stelle, an der die Seite ein Schaustück zeigt statt einer Zeichnung. Damit
es zur Seite gehört und nicht wie ein eingebettetes Fremdteil wirkt:

- **Echtes Objekt, echte Rechnung.** Modell des SO-101 aus den Originaldaten,
  Gelenkwinkel aus derselben inversen Kinematik wie im Projekt. Die
  Bildunterschrift sagt, dass es eine Simulation ist.
- **Kein Kasten.** Die 3D-Fläche ist durchsichtig und größer als der Rahmen.
  Der Boden ist nur ein Lichtkegel mit Punktraster, der ausläuft; der Arm darf
  über den Rahmen hinausragen. Rahmen, Eckmarken und Kopfzeile bleiben wie bei
  den Zeichnungen.
- **Farben der Seite.** Druckteile im Hell der Schrift, Servos und Brett in
  Graphit, Rot nur für die markierten Felder. Kein Leuchten, keine
  Farbverläufe, keine Nachbearbeitung.
- **Nichts am Arm.** Keine Marken, keine Schilder: Die Winkel stehen nur in der
  Messwertzeile unter dem Bild, der Name des Mattbilds und der laufende Zug in
  der Kopfzeile.
- **Kurze Geschichten statt einer Schleife.** Der Arm spielt sechs bekannte
  Mattbilder im Wechsel nach: vier Kurzpartien ab der Grundstellung
  (Narrenmatt, Schäfermatt, Seekadettenmatt, Blackburne-Shilling-Gambit) und
  zwei Stellungen mit wenigen Figuren (Grundreihenmatt, ersticktes Matt). Nach
  dem Matt bleibt die Stellung kurz stehen, dann folgt das nächste. Er spielt
  keine Züge rückwärts.
- **Erkennbare Figuren.** Die Figuren sind schlicht gedrechselt, aber
  gegenständlich: Der Springer hat einen Pferdekopf.
- **Bewegung.** Der Arm fährt ruckarm und mit runden Ecken; die Kamera pendelt
  langsam. Das Mausrad scrollt die Seite, gedreht wird durch Ziehen. Bei
  `prefers-reduced-motion` steht das Bild still.
- **Rückfall.** Erst steht die 2D-Zeichnung da, dann blendet das 3D-Bild über.
  Ohne WebGL, ohne JavaScript oder im Datensparmodus bleibt die Zeichnung.
  Schalter: `arm_3d` und `arm_3d_stil` in `_config.yml`.

## Offenes Layout (05.12.2026)

Rückmeldung: Die Seite wirkte zu „kastenmäßig“. Seitdem gibt es keine Rahmen
und Haarlinien mehr (auch nicht um den 3D-Arm und in der Steckbrief-Leiste).
Abschnittstitel stehen groß über dem Inhalt statt links daneben, darüber eine
kurze rote Marke (2,5 rem × 3 px). Gliederung entsteht durch Abstand und
Schriftgröße. Einzige Ausnahme: „Was du lernst“ steht als vier weiche Kacheln
(Fläche, 18 px Radius), damit die Seite nicht gleichförmig wird. Umgesetzt als
eigener Block am Ende von `assets/css/style.css`.

## Hell (05.12.2026)

Rückmeldung: Dunkel gefiel nicht. Grund jetzt Hellblau `#dbe9f8` (zuerst `#eef4fb`, war Oskar zu weiß) mit
dunkelblauer Schrift, Rot bleibt Akzent. Der 3D-Arm steht dunkel (Carbon-Look),
weil der weiße Arm auf hellem Grund verschwimmt. Das Logo hat eine dunkle
Fassung: Die hellgrauen Teile („T“, Gelenke) sind dunkelblau.

## Netz im Hintergrund (05.12.2026)

Auf Wunsch (Vorbild robotum.info) treibt hinter der ganzen Seite ein blasses
Netz aus Knoten und Linien (`assets/js/netz.js`, Schalter `hintergrund_netz`).
Bewusste Ausnahme von „keine Partikelhintergründe“. Regeln: sehr blass, damit
Text lesbar bleibt (erste Fassung war zu anstrengend); höchstens 45 Knoten;
steht bei „Bewegung reduzieren“ still; pausiert im Hintergrund-Tab; hinter
der 3D-Bühne ruhiger Grund.

## Grau (05.12.2026)

Hellblau wirkte Oskar zu bläulich. Grund jetzt neutrales Grau `#cecfd0` (zuerst `#e7e8ea`, dann `#dcdee1`, beides zu hell),
Schrift fast schwarz `#1b1d21`, Netzknoten grau, blauer Farbschein durch einen
weißen Lichtschein ersetzt, Logo-Dunkelteile `#1b1d21`. Projektkarten weiß.

## Helleres Grau, ohne Netz (07.12.2026)

Das bewegte Netz im Hintergrund ist aus (`hintergrund_netz: false`), am Handy hat es
beim Scrollen gewackelt. Ein festes Leiterbahn-Muster war zu viel, darum kein Muster.
Grund jetzt ein helleres neutrales Grau `#d9dadb` (Fläche `#cbcccf`, Linie `#b4b5b8`),
luftiger als das dunklere `#cecfd0` (warmes Steingrau `#dad7d1` verworfen).

## Platine im Hintergrund (18.12.2026)

Nach Punkten und stehendem Netz als Vorschläge: blasses Platinenmuster
(`assets/bilder/platine.svg`, Kachel 1600 × 1200 px, mittig). Bauteile und dichte
Bahnbündel nur am Rand, damit die Textmitte frei bleibt; steht still (kein Wackeln am
Handy), scrollt mit. Am Handy links statt mittig ausgerichtet, sonst sähe man nur die leere Mitte. Erzeugt per Skript (zufällige Bündel mit 45°-Knicken, nahtlos
kachelbar). Die erste Leiterbahn-Fassung (07.12., 260-px-Kachel) war zu viel.
