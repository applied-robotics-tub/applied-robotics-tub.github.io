---
# ------------------------------------------------------------------
#  STARTSEITE
#  Alle Texte stehen hier oben. Nur den Text in Anführungszeichen
#  bzw. hinter "text: |" ändern, Einrückung beibehalten.
#  Termine:  _data/termine.yml
#  Projekte: Ordner _projekte/
# ------------------------------------------------------------------
layout: start
permalink: /
ref: start
lang: de
titel: "Start"

titel_gross: "Wir bauen Roboter."
einleitung: "Wir treffen uns regelmäßig und entwickeln zusammen robotische Systeme, für Anwendungen im Alltag und für spielerische Projekte. Was du dafür brauchst, lernst du bei uns am Projekt."
knopf_mail: "Schreib uns eine Mail"

# Kurzsteckbrief neben der Einleitung (Bezeichnung + Wert)
steckbrief:
  - bezeichnung: "Status"
    wert: "Studentische Vereinigung in Gründung"
  - bezeichnung: "Gegründet"
    wert: "November 2026"
  - bezeichnung: "Für"
    wert: "Studierende Berliner Hochschulen"
  - bezeichnung: "Vorerfahrung"
    wert: "nicht nötig"
  - bezeichnung: "Beitrag"
    wert: "keiner"

fuer_wen:
  titel: "Für wen"
  text: |
    Für Studierende der TU Berlin und anderer Berliner Hochschulen, die
    Robotik ausprobieren wollen und nicht wissen, wo sie anfangen sollen.

    Du musst weder löten noch programmieren können, und du musst nichts
    Technisches studieren. Genau diese Grundlagen erarbeiten wir zusammen.
    Wenn du dich fragst, ob du genug kannst: Die Gruppe ist für dich gedacht.

lernen:
  titel: "Was du lernst"
  bereiche:
    - titel: "Mechanik"
      text: "Teile entwerfen, bauen und so zusammensetzen, dass sie sich bewegen, wie sie sollen."
    - titel: "Elektronik"
      text: "Motoren, Sensoren und Steuerungen anschließen und verstehen, was dabei passiert."
    - titel: "Programmierung"
      text: "Software schreiben, die Sensoren ausliest und Bewegungen steuert."
    - titel: "Systemgestaltung"
      text: "Alles zu einem System zusammenbringen, das zuverlässig eine Aufgabe erfüllt."

abgrenzung:
  titel: "Was wir nicht sind"
  punkte:
    - "Kein Wettbewerbsteam. Es gibt keinen Leistungsdruck und keine Auswahl."
    - "Kein Forschungslabor. Wir bauen, um zu lernen."
    - "Keine Einrichtung der TU Berlin, sondern eine Initiative von Studierenden."

# Satz unter dem nächsten Termin
treffen_hinweis: "Den genauen Ort nennen wir per Mail."
treffen_link: "Mail schreiben"

# Abschnitt „Aus der Werkstatt“ (neueste Einträge aus _data/journal.yml)
# auf der Startseite zeigen? true = ja, false = nein
werkstatt_zeigen: false

# Abschnitt „Was wir nicht sind“ neben „Für wen“ zeigen? true = ja, false = nein
abgrenzung_zeigen: false
# Zeitleiste „Stand“ (Gründungsschritte aus _data/gruendung.yml) zeigen?
stand_zeigen: false
# Info-Leiste (Status, Gegründet, …) unter der Animation zeigen?
steckbrief_zeigen: false

projekte:
  titel: "Projekte"
  link: "Alle Projekte ansehen"

---
