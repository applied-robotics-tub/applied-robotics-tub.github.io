# Website Applied Robotics TU Berlin

Statische Website der studentischen Vereinigung Applied Robotics TU Berlin
(in Gründung). Gebaut mit Jekyll, das GitHub Pages ohne eigenes Build-Setup
direkt ausführt.

**Inhalte bearbeiten:** siehe [ANLEITUNG.md](ANLEITUNG.md), gedacht für
Leute ohne Programmierkenntnisse.

## Aufbau

```
_config.yml           Name, E-Mail, URL
_data/
  termine.yml         regelmäßiges Treffen + Einzeltermine
  vorstand.yml        Vorstand (Veröffentlichung pro Person schaltbar)
  navigation.yml      Menüs je Sprache
  texte.yml           Status, Mail-Vorlage, UI-Beschriftungen je Sprache
  journal.yml         Baujournal („Aus der Werkstatt“), Einträge mit Projektbezug
  gruendung.yml       Gründungsstand (Zeitleiste auf der Startseite)
_projekte/            eine Datei pro Projekt: Karte + Inhalte der Projektseite
projekte/             je Projekt eine kleine Seite, die Adresse und Projekt verbindet
index.md, ueber-uns.md, projekte.md, mitmachen.md
en/                   englische Seiten (index, about, projects, join, projects/…)
termine.ics           Kalenderdatei, wird aus termine.yml erzeugt
impressum.md, datenschutz.md, 404.md
_layouts/             Seitenvorlagen (HTML + Liquid)
_includes/            Bausteine: Kopf, Fuß, Projektkarte, Termin, Mailbox,
                      arm.html (Arm-Zeichnung), linienfolger-sim.html, journaleintrag.html
assets/css/style.css  gesamtes Styling; Farben als Variablen oben
assets/js/seite.js    Farbschema, Termine, Countdown, Mail kopieren, Einblenden
assets/js/arm.js      Roboterarm: inverse Kinematik, Demo-Programm, Maus/Touch
assets/js/linienfolger.js  Linienfolger-Simulation (Canvas)
```

Seiteninhalte stehen im Front Matter bzw. Markdown-Teil der Seiten, die
Layouts enthalten keine Texte. Fehlende Inhalte beginnen mit `PLATZHALTER`
und werden automatisch rosa markiert (`_includes/text.html` für
Datenfelder, `{: .platzhalter}` für Absätze in Markdown).

## Veröffentlichen

**GitHub Pages (empfohlen):** Repository anlegen, Dateien hochladen,
unter *Settings → Pages* „Deploy from a branch“, Branch `main`, Ordner `/`
wählen. Liegt die Seite nicht unter `<name>.github.io`, sondern unter
`<name>.github.io/<repo>/`, in `_config.yml` `baseurl: "/<repo>"` setzen.
Danach `url` eintragen.

**Netlify:** Repository verbinden, `netlify.toml` übernimmt die Einstellungen.

## Lokale Vorschau (optional)

Benötigt Ruby ≥ 3.0 (z. B. `brew install ruby`).

```sh
bundle install
bundle exec jekyll serve
# → http://localhost:4000
```

## Zweisprachigkeit (DE/EN)

- Deutsche Seiten im Hauptordner, englische in `en/` mit `lang: en`.
  Seiten mit gleicher `ref:` sind Übersetzungen voneinander; daraus entstehen
  der Sprachumschalter (`_includes/kopf.html`) und die
  `<link rel="alternate" hreflang>`-Tags (`_layouts/default.html`).
- UI-Texte, Status, Haftungshinweis und Mail-Vorlage je Sprache in
  `_data/texte.yml`, Menüs in `_data/navigation.yml`.
- Termine, Vorstand und Projekte sind eine Datei für beide Sprachen;
  `_includes/feld.html` nimmt auf englischen Seiten `feld_en` und fällt
  sonst auf das deutsche Feld zurück.
- Impressum und Datenschutzerklärung nur auf Deutsch, im englischen Fuß
  als „(German)“ verlinkt.
- Weitere Sprache: Block in `texte.yml`/`navigation.yml`, Ordner mit
  Seiten gleicher `ref`, Felder `_<sprache>` in den Daten.

## Gestaltungsgrundsätze

- Keine Logos, Wappen, Farben oder Schriften der TU Berlin. Der Hinweis im
  Fuß („keine Einrichtung der TU Berlin“) bleibt stehen.
- Schrift (Archivo) liegt selbst unter assets/fonts/, keine extern geladenen Ressourcen. Details in DESIGN.md. Das hält auch die
  Datenschutzerklärung schlank. Wer externe Schriften, Videos oder Analyse
  einbaut, muss `datenschutz.md` anpassen.
- Kontraste mindestens WCAG AA, alle Funktionen per Tastatur erreichbar,
  Seite funktioniert ohne JavaScript.

## Roboterarm und Simulation

Die Arm-Zeichnung (`_includes/arm.html`, `assets/js/arm.js`) ist eine
Seitenansicht des SO-101 in Millimetern. Die Gliedlängen (Schulter→Ellbogen
116 mm, Ellbogen→Handgelenk 135 mm, Handgelenk→Greiferspitze 159 mm) und die
Gelenkanschläge stammen aus dem URDF-Modell, das auch die Kinematik des
Schachroboters nutzt. Gerechnet wird planar (2D) mit analytischer inverser
Kinematik; bevorzugt greift der Arm senkrecht von oben und neigt den Greifer
nur, wenn ein Punkt anders nicht erreichbar ist. Ohne JavaScript bleibt die
Zeichnung als Standbild stehen, bei `prefers-reduced-motion` läuft kein
Demo-Programm.

Die Steuerung mit Maus und Finger ist abgeschaltet (`arm_interaktiv: false` in
`_config.yml`), der Arm läuft nur als Animation. Mit `true` sind Zielkreuz,
Greifen per Klick und Bedienhinweis wieder da.

CSS und Skripte werden mit `?v=<Bauzeit>` eingebunden, damit Browser nach
jedem Push sofort die neue Fassung laden.

Die Linienfolger-Simulation (`assets/js/linienfolger.js`) rechnet in mm,
Draufsicht, mit zwei Infrarotsensoren und Bang-Bang-Regelung. Die Strecke ist
aus Geraden und Kreisbögen zusammengesetzt (`TEILE`). Bei zu hoher
Querbeschleunigung rutscht der Wagen, so fliegt er bei zu viel Tempo raus.

Beide Skripte pausieren, wenn sie nicht sichtbar sind, und laden nur auf den
Seiten, die sie brauchen. Externe Ressourcen gibt es keine; die
Content-Security-Policy in `default.html` bleibt unverändert.

## Labor: Roboterarm in 3D

Prototyp unter `/labor/arm-3d/` (nicht verlinkt, `noindex`). Quellcode und
Modell-Pipeline in `werkzeuge/arm3d/` (dort README). Ohne WebGL bleibt die
2D-Zeichnung stehen, bei „reduzierte Bewegung“ startet der Arm erst auf
Knopfdruck.
