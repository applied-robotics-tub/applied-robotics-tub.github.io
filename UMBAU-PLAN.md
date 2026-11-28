# Umbau-Plan: lebendig ohne Fotos

Stand: 28.11.2026. Umgesetzt: A, B, C, D, E, F, G. Offen: H (Domain,
Vorschaubild), Fotos (Abschnitt 4).

## 1. Recherche

Angeschaut (Startseite, Desktop): RoboTUM, ETH Robotics Club, Project MARCH,
Delft Hyperloop, B-Human, CMU Roboclub, AMZ Racing, Swissloop, TUfast, WARR,
Tethys Robotics, ARIS, RoboTeam Twente.

### Was beeindruckend und seriös wirkt

| Muster | Beispiel | Warum es wirkt |
|---|---|---|
| Die Maschine selbst als Held, groß und technisch | Delft Hyperloop (CAD-Rendering des Pods), Tethys (Drohne aus der Luft) | Zeigt sofort: hier wird wirklich gebaut |
| Daten statt Werbesätze | Delft Hyperloop: Balkenvergleich Zug / Flug / Hyperloop; AMZ: „0–100 in 0,956 s“ | Prüfbar, konkret, wirkt kompetent |
| Termin mit Countdown | Delft Hyperloop „Design Reveal“ | Signalisiert Aktivität, gibt einen Grund wiederzukommen |
| Ein Satz, der den Zweck sagt | Project MARCH: „… stand up and walk again.“ | Klarer Sinn statt Buzzwords |
| Echte Menschen | RoboTeam Twente, B-Human, ETH Robotics | Vertrauen, Zugehörigkeit (kommt bei uns mit den Fotos) |
| Konkrete Einstiegswege | CMU Roboclub: „How to Join“, „Club Calendar“, „Location“ | Senkt die Hürde für Neue, genau unser Ziel |
| Nüchterne Typografie, eine Akzentfarbe | Delft Hyperloop, Tethys | Wirkt ingenieurhaft statt werblich |

### Was billig oder generisch wirkt

- Sternenhimmel-/Partikel-Hintergrund mit Verlaufsknopf (RoboTUM) – Stock-Tech-Ästhetik.
- Ladespinner vor dem Inhalt (Project MARCH), Karussells (WARR, Swissloop).
- Cookie-Banner über dem ersten Eindruck (AMZ, WARR, Tethys). Wir haben
  kein Tracking und damit keinen Banner – das ist ein Vorteil.
- Zahlenreihen, die klein ausfallen („1 Projekt, 3 Mitglieder“). Zahlen nur,
  wenn sie etwas aussagen.
- Sponsorenwände ohne Sponsoren, Headline-Effekte, die Text unleserlich machen (ETH).

### Glaubwürdigkeit (Stanford Web Credibility Guidelines, Fogg 2002)

Die zehn Leitlinien, auf uns angewendet: echte Organisation zeigen (Status,
Impressum, Vorstand ✓), Kompetenz zeigen (technische Tiefe der Projekte –
fehlt noch), Kontakt einfach (✓), regelmäßig aktualisieren (fehlt sichtbar),
Zurückhaltung bei Werbesprache (✓), keine Fehler, Design passend zum Zweck.

**Die Lücke ist also nicht die Optik, sondern sichtbare Aktivität und technische Tiefe.**

## 2. Idee

Statt Fotos zeigt die Seite die Technik selbst: als Zeichnung, als Daten
und als Fortschritt. Alles beruht auf echten Projektdaten, nichts ist Deko.
Wenn die Fotos kommen, ergänzen sie das, statt es zu ersetzen.

## 3. Bausteine

### A. Startseite: interaktiver Roboterarm (Kernstück)

Eine Linienzeichnung des SO-101-Arms im Stil einer technischen Zeichnung
(Haarlinien, Gelenkkreise, Maßketten, Gelenkwinkel als Live-Zahlen). Der Arm
zieht in einer Schleife eine Figur auf einem angedeuteten Schachbrett. Mit
der Maus (bzw. Finger) über der Fläche folgt die Greiferspitze dem Zeiger,
berechnet per inverser Kinematik – das ist genau das, woran wir im
Schachroboter-Projekt arbeiten.

- SVG + ca. 150 Zeilen JS, keine Bibliothek, keine externen Ressourcen.
- Bei `prefers-reduced-motion`: Standbild.
- Gliedlängen und Winkelgrenzen aus den echten Armmaßen.
- Darunter klein: „Inverse Kinematik, live im Browser gerechnet. Derselbe
  Ansatz steuert unseren Schachroboter.“ Link zum Projekt.

### B. Gründungsstand als Fortschrittsleiste

Aus „in Gründung“ wird ein ehrlicher, sichtbarer Prozess:

13.11.2026 Gründungsversammlung ✓ → 28.11.2026 Anmeldung bei der TU
eingereicht ✓ → Bestätigung ausstehend → erstes offenes Treffen.

Gepflegt in `_data/meilensteine.yml`. Wirkt aktiv und ist zugleich die
korrekte Statusangabe.

### C. Projektseiten mit Tiefe

Jedes Projekt bekommt eine eigene Seite (`/projekte/schachroboter/`):

- **Systemskizze** als SVG: Lichess → Python (python-chess) → Kinematik →
  Servos → Brett. Verständlich auch ohne Vorwissen.
- **Datenblatt**: Achsen, Servos, Reichweite, Steuerung, Software
  (nur bestätigte Werte).
- **Meilensteine** mit Status (erledigt / läuft / offen) als Fortschrittsbalken.
- **Baujournal**: kurze, datierte Einträge („Greifer-Kalibrierung läuft“).
  Das ist das „regelmäßig aktualisieren“, mit einem Satz pro Eintrag pflegbar.
- **Mitmachen-Einstieg**: „Was du hier lernst / womit du anfangen kannst“.
- Bildfläche oben: solange kein Foto da ist, die Systemskizze; später Foto oder Video.

### D. „Zuletzt in der Werkstatt“ auf der Startseite

Die drei neuesten Baujournal-Einträge aller Projekte, mit Datum. Ersetzt die
Frage „Gibt es die überhaupt noch?“.

### E. Nächster Termin mit Countdown

Wie bei Delft Hyperloop, aber nüchtern: „Offenes Treffen · Mi 13.01. ·
in 46 Tagen“ plus Kalenderdatei (.ics) zum Herunterladen. Erscheint nur,
wenn ein echter Termin eingetragen ist.

### F. Linienfolger: Simulation statt Foto

Kleine Draufsicht-Simulation: ein Wagen mit zwei Sensoren folgt einer Strecke,
ein Regler (P-Anteil) lässt sich per Schieberegler einstellen – zu klein
schwingt er, zu groß fliegt er raus. Erklärt das Projekt besser als ein Foto
und ersetzt das fremde Wikimedia-Bild.

### G. Bewegung, sparsam

- Systemskizzen zeichnen sich einmal beim ersten Sichtbarwerden (Linien
  „ziehen“ sich, ca. 600 ms). Ändert die Regel „keine Scroll-Animationen“ in
  DESIGN.md auf: „nur technische Zeichnungen, einmalig“.
- Sonst bleibt es bei Bewegung nur auf Nutzeraktion.

### H. Seriositäts-Grundlagen

- **Eigene Domain** (z. B. appliedrobotics-berlin.de, ca. 1 €/Monat) und
  eine Adresse dazu statt Gmail. Wirkt deutlich seriöser als *.github.io.
- Vorstand mit Fotos, sobald vorhanden; bis dahin bewusst ohne Avatare.
- Vorschaubild für Links mit dem Arm aus Baustein A.
- Seite „Für Unternehmen und Lehrstühle“ erst, wenn es etwas anzubieten gibt.

### Bewusst nicht

Kein 3D-Robotermodell (WebGL, schwer, wirkt schnell wie Showreel), keine
Partikel, kein Video ohne echtes Material, keine Zahlenleiste, keine KI-Bilder.

## 4. Vorbereitung für die Fotos

Bildplätze mit festem Seitenverhältnis (Startseite 16:9, Projekt 3:2,
Vorstand 4:5) und Duotone-Filter auf Graphit/Rot, damit Handyfotos
einheitlich wirken. Fotos dann nur noch in den Ordner legen und eintragen.

## 5. Reihenfolge

1. Gründungsleiste (B) und Termin-Countdown (E) – klein, sofort wirksam.
2. Projektseiten mit Systemskizze, Datenblatt, Meilensteinen, Baujournal (C, D).
3. Roboterarm auf der Startseite (A).
4. Linienfolger-Simulation (F).
5. Domain (H), Vorschaubild, DESIGN.md und ANLEITUNG.md nachziehen.

## 6. Was dafür gebraucht wird

- Armmaße / bestätigte technische Daten des SO-101-Aufbaus
- 3–5 echte Baujournal-Einträge zum Schachroboter (Datum + ein Satz)
- Meilensteine des Schachroboters mit Status
- Entscheidung zur Domain
