# 3D-Roboterarm (Labor)

Baut `assets/js/arm3d.js` für die Seite `/labor/arm-3d/` und erzeugt das
Modell `assets/modell/so101.glb`. Der Ordner wird nicht mitveröffentlicht
(`exclude` in `_config.yml`).

## Skript bauen

    cd werkzeuge/arm3d
    npm install
    npm run bauen

esbuild bündelt `quelle/arm3d.js` mit Three.js (r160) zu einer Datei. So
braucht die Seite weder Import-Map noch fremde Server, und die
Content-Security-Policy bleibt unverändert.

## Modell erzeugen

Quelle: URDF und STL des SO-101 (TheRobotStudio/SO-ARM100, Apache 2.0),
liegt auch im Schachroboter-Repo unter `modell_urdf/so101/`.

    python export_glb.py <pfad>/so101_new_calib.urdf so101-voll.glb 10000000
    npx gltfpack@0.22.0 -i so101-voll.glb -o so101.glb -si 0.04 -kn -km

`export_glb.py` braucht `trimesh`, `numpy<2` und `fast-simplification==0.1.7`.
Knoten im Modell: `gelenk__<name>` dreht um seine lokale z-Achse,
`link__gripper_frame_link` ist die Greiferspitze. Keine Meshopt-Kompression
(`-cc`): Deren Decoder braucht WebAssembly, das die CSP verbietet.

## Wie es rechnet

Inverse Kinematik numerisch (gedämpfte kleinste Quadrate) über den
Szenengraphen: Position der Greiferspitze exakt, Anfahrrichtung möglichst
senkrecht. Über weit entfernten Feldern wird die Fahrhöhe auf das
Erreichbare begrenzt. Gelenkwinkel werden wie bei der 2D-Zeichnung
geglättet. Gemessen: Abweichung der Greiferspitze höchstens 1,5 mm,
keine verlorenen Figuren.
