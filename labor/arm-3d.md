---
# ------------------------------------------------------------------
#  LABOR – 3D-Roboterarm (Prototyp)
#  Nicht im Menü verlinkt, für Suchmaschinen gesperrt (noindex).
#  Das Skript wird aus werkzeuge/arm3d/ gebaut (siehe README).
# ------------------------------------------------------------------
layout: seite
permalink: /labor/arm-3d/
lang: de
titel: "Labor: Roboterarm in 3D"
noindex: true
einleitung: "Prototyp. Der Arm spielt sechs Mattbilder im Wechsel nach: Narrenmatt, Schäfermatt, Seekadettenmatt, Blackburne-Shilling-Gambit, Grundreihenmatt und ersticktes Matt. Ziehen mit der Maus dreht die Ansicht, das Mausrad zoomt; auf dem Handy mit zwei Fingern."
---

<div class="arm3d" data-arm3d data-modell="{{ '/assets/modell/so101.glb' | relative_url }}">
  <div class="zeichnung__rahmen arm3d__rahmen">
    <div class="arm3d__ersatz" data-arm3d-ersatz>{% include arm.html statisch=true id="arm-labor" %}</div>
    <div class="arm3d__flaeche" data-arm3d-flaeche hidden></div>
    <p class="zeichnung__kopf" aria-hidden="true"><span>AR-01</span><span>SO-101</span><span data-arm3d-zug>–</span></p>
  </div>
  <div class="arm3d__bedienung" data-arm3d-bedienung hidden>
    <dl class="messwerte" aria-hidden="true">
      <div><dt>Basis</dt><dd data-arm3d-wert="0">0°</dd></div>
      <div><dt>Schulter</dt><dd data-arm3d-wert="1">0°</dd></div>
      <div><dt>Ellbogen</dt><dd data-arm3d-wert="2">0°</dd></div>
      <div><dt>Handgelenk</dt><dd data-arm3d-wert="3">0°</dd></div>
    </dl>
    <div class="arm3d__knoepfe" role="group" aria-label="Darstellung">
      <button type="button" class="knopf-rahmen" data-arm3d-stil="kontur" aria-pressed="true">Kontur</button>
      <button type="button" class="knopf-rahmen" data-arm3d-stil="matt" aria-pressed="false">Matt</button>
      <button type="button" class="knopf-rahmen" data-arm3d-stil="linien" aria-pressed="false">Linien</button>
      <button type="button" class="knopf-rahmen" data-arm3d-abspielen data-start="Abspielen" data-pause="Anhalten" aria-pressed="true">Anhalten</button>
    </div>
  </div>
</div>
<script src="{{ '/assets/js/arm3d.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

## Zum Modell

3D-Modell: SO-101 von TheRobotStudio
([SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100)), Lizenz
[Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0), für die Website
vereinfacht (etwa 10 % der Dreiecke). Gelenkwinkel werden live im Browser
berechnet (inverse Kinematik über die Gelenkkette des URDF-Modells).
