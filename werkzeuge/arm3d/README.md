# 3D-Roboterarm (Startseite und Labor)

Baut `assets/js/arm3d.js` und erzeugt das Modell `assets/modell/so101.glb`.
Verwendet wird beides auf der Startseite (Bühne, `_includes/arm3d.html`) und
auf `/labor/arm-3d/`. Der Ordner wird nicht mitveröffentlicht (`exclude` in
`_config.yml`).

## Skript bauen

    cd werkzeuge/arm3d
    npm install
    npm run bauen

esbuild bündelt `quelle/arm3d.js` mit Three.js (r160) zu einer Datei. So
braucht die Seite weder Import-Map noch fremde Server, und die
Content-Security-Policy bleibt unverändert.

Die Quellen:

| Datei | Inhalt |
|---|---|
| `quelle/arm3d.js` | Einstieg: Modell laden, Mattbilder und Zugfolge, Kamera, Schleife |
| `quelle/buehne.js` | Renderer, Licht, Umgebung für Spiegelungen, Boden, Brett |
| `quelle/figuren.js` | Schachfiguren aus Drehprofilen, Springer mit Pferdekopf |
| `quelle/kinematik.js` | Vorwärts- und inverse Kinematik, Bahnen mit runden Ecken |

## Einbinden

Startseite: `{% include arm3d.html %}`, ein- und ausgeschaltet über `arm_3d`
in `_config.yml`, Farbe über `arm_3d_stil` (`hell` oder `dunkel`). Das große
Skript lädt `assets/js/arm3d-lader.js` erst nach, wenn die Seite steht und der
Browser WebGL kann. Bis dahin und sonst bleibt die 2D-Zeichnung.

Im HTML steuern Attribute das Verhalten:

- `data-arm3d="buehne"`: große Fassung ohne Zoom. Die 3D-Fläche
  (`data-arm3d-flaeche`) darf größer sein als der Rahmen, das Bild richtet sich
  am Element mit `data-arm3d-anker` aus.
- `data-arm3d` ohne Wert: Labor, mit Zoom und Stilknöpfen.
- `data-stil`: `matt` (hell), `studio` (dunkel), `kontur`, `linien`.
- `data-figuren`: Buchstaben für König, Dame, Turm, Läufer, Springer in der
  Zuganzeige (`KDTLS`, englisch `KQRBN`). `data-szenen`: Namen der
  Mattbilder für die Kopfzeile, mit `|` getrennt.
- `data-arm3d-ersatz` wird versteckt, `data-arm3d-zeigen` gezeigt, sobald das
  3D-Bild steht.

## Modell erzeugen

Quelle: URDF und STL des SO-101 (TheRobotStudio/SO-ARM100, Apache 2.0, Ordner
`Simulation/SO101`), liegt auch im Schachroboter-Repo unter `modell_urdf/so101/`.

    python export_glb.py <pfad>/so101_new_calib.urdf so101-voll.glb 10000000
    npx gltfpack@0.22.0 -i so101-voll.glb -o so101.glb -si 0.10 -kn -km

`export_glb.py` braucht `trimesh`, `scipy`, `numpy<2` und
`fast-simplification==0.1.7`. Knoten im Modell: `gelenk__<name>` dreht um seine
lokale z-Achse, `link__gripper_frame_link` ist die Greiferspitze. Keine
Meshopt-Kompression (`-cc`): Deren Decoder braucht WebAssembly, das die CSP
verbietet.

Zur Größe: `-si 0.10` ergibt rund 33 000 Dreiecke und 394 KB. Mit `0.04`
(14 000 Dreiecke, 176 KB) wirken die Teile aus der Nähe zerknittert, `0.16`
(614 KB) ist im Bild nicht von `0.10` zu unterscheiden. Die Flächennormalen
rechnet das Skript beim Laden neu (ebene Flächen eben, Rundungen glatt), die
Normalen aus der Datei werden nicht benutzt.

## Wie es rechnet

Inverse Kinematik numerisch (gedämpfte kleinste Quadrate) über den
Szenengraphen: Position der Greiferspitze exakt, Anfahrrichtung möglichst
senkrecht. Über weit entfernten Feldern wird die Fahrhöhe auf das
Erreichbare begrenzt. Gelenkwinkel werden wie bei der 2D-Zeichnung
geglättet.

Die Greiferspitze fährt jeden Weg in einem Zug: abheben, hinüber, absenken,
mit ausgerundeten Ecken und ruckarmem Geschwindigkeitsprofil (Minimum-Jerk).
Jede Figur hat auf 62 % ihrer Höhe einen Bund, an dem gegriffen wird.

## Was gespielt wird

Sechs Mattbilder im Wechsel (`SZENEN` in `quelle/arm3d.js`), jedes mit
Stellung (Figurenteil einer FEN) und Zugfolge in Feldschreibweise
(`e2e4`, Schlagen `f3xe5`, Schach/Matt `+`/`#` angehängt):

- Narrenmatt: 1. f3 e5 2. g4 Dh4#, die kürzeste mögliche Partie.
- Schäfermatt: 1. e4 e5 2. Lc4 Sc6 3. Dh5 Sf6 4. Dxf7#.
- Seekadettenmatt: 1. e4 e5 2. Sf3 d6 3. Lc4 Lg4 4. Sc3 g6 5. Sxe5 Lxd1
  6. Lxf7+ Ke7 7. Sd5#.
- Blackburne-Shilling-Gambit: 1. e4 e5 2. Sf3 Sc6 3. Lc4 Sd4 4. Sxe5 Dg5
  5. Sxf7 Dxg2 6. Tf1 Dxe4+ 7. Le2 Sf3#.
- Grundreihenmatt: 1. Txd7 Te1#. Weiß holt sich einen Bauern und gibt die
  Grundreihe frei.
- Ersticktes Matt: 1. … Dg1+ 2. Txg1 Sf2#. Damenopfer, dann setzt der Springer
  matt.

Alle Zugfolgen sind mit python-chess auf Legalität und Matt geprüft. Die
Ablage neben dem Brett hat Platz für vier geschlagene Figuren.

Jeder Besuch beginnt mit einem zufälligen, danach geht es reihum.
Schwarz sitzt auf der Seite des Arms, damit das Matt vorn bei der Kamera fällt
(`feldMitte` in `quelle/buehne.js`). Beim Schlagen trägt der Arm erst die
geschlagene Figur auf die Ablage neben dem Brett (`ablage`). Nach dem Matt
bleibt die Stellung stehen, dann tauchen die Figuren ab und das nächste
Mattbild taucht auf. Es gibt einen Satz von 32 Figuren; was eine Stellung nicht
braucht, bleibt unsichtbar.

Für ein weiteres Mattbild: einen Eintrag in `SZENEN` und einen Namen in
`arm3d_szenen` (`_data/texte.yml`, beide Sprachen) ergänzen. Rochade,
Umwandlung und Schlagen im Vorbeigehen kann die Zugfolge nicht, und der Arm
erreicht die Eckfelder der fernen Reihe nur knapp über Figurenhöhe.

Der Springer ist ein Pferdekopf auf gedrechseltem Sockel (`pferdekopf` in
`quelle/figuren.js`: Umriss von der Seite, als Keil mit runden Kanten). Die
Springer stehen quer und schauen zur Kamera. So zeigen sie ihr Profil, und der
Greifer, dessen Backen in Armrichtung schließen, fasst sie an den flachen
Seiten.

Schwache Geräte: Liegt in den ersten Sekunden mehr als die Hälfte der Bilder
unter 26 pro Sekunde, schaltet das Skript Schatten ab und rechnet mit einfacher
Auflösung weiter. Ein Browser im Energiesparmodus, der nur 30 Bilder pro
Sekunde zeichnet, zählt nicht als schwach.
