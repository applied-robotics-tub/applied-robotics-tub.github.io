---
titel: "Schachroboter"

bild: ""
bild_alt: "Roboterarm aus 3D-gedruckten Teilen an einem Schachbrett"

kurzbeschreibung: "Ein Roboterarm setzt die Züge eines Online-Gegners auf einem echten Schachbrett um: Die Partie läuft auf Lichess, der Arm greift die Figuren und zieht sie physisch. Das Projekt verbindet Mechanik, Ansteuerung von Servomotoren und Programmierung und eignet sich gut zum Einsteigen, weil sich jeder Teilschritt einzeln testen lässt."

technologien:
  - "SO-101 Roboterarm (LeRobot)"
  - "Feetech-Servos, 3D-Druck"
  - "Python, python-chess"
  - "Lichess Board-API"

status: "in Arbeit"

reihenfolge: 1

titel_en: "Chess robot"
kurzbeschreibung_en: "A robot arm plays an online opponent's moves on a real chessboard: the game runs on Lichess, the arm picks up the pieces and moves them physically. The project combines mechanics, servo control and programming, and is a good entry point because every step can be tested on its own."
bild_alt_en: "Robot arm made of 3D-printed parts at a chessboard"
status_en: "in progress"

# ---------- Projektseite (/projekte/schachroboter/) ----------
# Zeichnung oben auf der Projektseite: "arm" (Roboterarm),
# "linienfolger" (Simulation) oder leer
zeichnung: "arm"
seite_de: "/projekte/schachroboter/"
seite_en: "/en/projects/chess-robot/"

# Systemskizze: wie die Teile zusammenhängen (von links nach rechts)
system:
  - titel: "Lichess"
    text: "Online-Partie im Browser"
    text_en: "online game in the browser"
  - titel: "Board-API"
    text: "liefert jeden Zug des Gegners"
    text_en: "delivers every opponent move"
  - titel: "python-chess"
    text: "prüft den Zug, zerlegt ihn in Greifen und Absetzen"
    text_en: "checks the move, splits it into pick and place"
  - titel: "Kinematik"
    text: "Feld → x, y, z in mm → Gelenkwinkel"
    text_en: "square → x, y, z in mm → joint angles"
  - titel: "Servos"
    text: "6 × Feetech STS3215 über USB"
    text_en: "6 × Feetech STS3215 via USB"

# Arbeitsraum-Zeichnung (Draufsicht). Zahlen aus der Brett-Analyse
# (demos/demo_schach.py, Ergebnis in outputs/planung/schach_analyse.json).
#   ring_innen, ring_aussen: Abstand von der Drehachse in mm, in dem der
#                            Greifer senkrecht von oben greifen kann
#   brett_abstand:           Drehachse bis zur nahen Brettkante in mm
#   greifhoehe:              Höhe der Greiferspitze beim Greifen in mm
#   groessen:                je Feldgröße (mm) die Zahl senkrecht greifbarer
#                            Felder und der Anstellwinkel am schlechtesten
#                            Feld (-90 wäre senkrecht von oben)
# Abschnitt ausblenden: den ganzen Block "arbeitsraum:" löschen.
arbeitsraum:
  ring_innen: 80
  ring_aussen: 260
  brett_abstand: 90
  greifhoehe: 25
  schlechtestes_feld: "a8"
  groessen:
    - feld: 30
      erreichbar: 44
      winkel: -66.2
      empfohlen: true
    - feld: 35
      erreichbar: 36
      winkel: -50.9
    - feld: 40
      erreichbar: 30
      winkel: -30.6
  hinweis: "Deshalb planen wir mit einem kleinen Brett: Ein Turnierbrett mit 50 mm Feldern ist für diesen Arm zu groß."
  hinweis_en: "That is why we are planning with a small board: a tournament board with 50 mm squares is too large for this arm."

# Datenblatt: Bezeichnung und Wert
datenblatt:
  - bezeichnung: "Arm"
    bezeichnung_en: "Arm"
    wert: "SO-101 (LeRobot), Teile 3D-gedruckt aus PETG-CF"
    wert_en: "SO-101 (LeRobot), 3D-printed parts in PETG-CF"
  - bezeichnung: "Gelenke"
    bezeichnung_en: "Joints"
    wert: "5 Drehgelenke und ein Greifer"
    wert_en: "5 revolute joints and a gripper"
  - bezeichnung: "Antrieb"
    bezeichnung_en: "Actuators"
    wert: "6 × Feetech STS3215, 12 V, 30 kg·cm"
    wert_en: "6 × Feetech STS3215, 12 V, 30 kg·cm"
  - bezeichnung: "Reichweite"
    bezeichnung_en: "Reach"
    wert: "ca. 35 cm bis zur Greiferspitze"
    wert_en: "approx. 35 cm to the gripper tip"
  - bezeichnung: "Steuerung"
    bezeichnung_en: "Control"
    wert: "Servo-Board über USB, Python mit LeRobot"
    wert_en: "servo board via USB, Python with LeRobot"
  - bezeichnung: "Kamera"
    bezeichnung_en: "Camera"
    wert: "OV2720 über USB"
    wert_en: "OV2720 via USB"
  - bezeichnung: "Software"
    bezeichnung_en: "Software"
    wert: "python-chess, Lichess Board-API, eigene Vorwärts- und inverse Kinematik"
    wert_en: "python-chess, Lichess Board API, own forward and inverse kinematics"

# Meilensteine: status ist "erledigt", "laeuft" oder "offen"
meilensteine:
  - titel: "Lichess-Anbindung: Züge live mitlesen, Testarm gibt sie aus"
    titel_en: "Lichess connection: read moves live, a test arm prints them"
    status: "erledigt"
  - titel: "Arm bauen, kalibrieren, erste Bewegung"
    titel_en: "Build the arm, calibrate, first movement"
    status: "erledigt"
  - titel: "Greifen lernen durch Vormachen (Imitation Learning)"
    titel_en: "Learn to grasp by demonstration (imitation learning)"
    status: "erledigt"
  - titel: "Koordinaten und inverse Kinematik"
    titel_en: "Coordinates and inverse kinematics"
    status: "laeuft"
  - titel: "Brett vermessen: jedes Feld in Armkoordinaten"
    titel_en: "Measure the board: every square in arm coordinates"
    status: "offen"
  - titel: "Erste vollständige Partie gegen einen Online-Gegner"
    titel_en: "First complete game against an online opponent"
    status: "offen"
  - titel: "Kamera erkennt die eigenen Züge am Brett"
    titel_en: "Camera recognises our own moves on the board"
    status: "offen"
---
