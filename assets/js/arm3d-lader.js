/* ==================================================================
   Lädt den 3D-Roboterarm der Startseite nach.
   Das 3D-Skript ist groß (Three.js). Es wird nur dort geholt, wo es
   etwas bringt: Der Browser muss WebGL können, und der Datensparmodus
   darf nicht an sein. arm3d-vorab.js hat die 2D-Zeichnung in diesem Fall
   schon vor dem ersten Zeichnen ausgeblendet, damit sie nicht kurz
   aufblitzt. Klappt 3D nicht (kein WebGL, Ladefehler, nach 8 s noch
   nicht fertig), bekommt die Bühne die Klasse arm3d--ersatz und die
   2D-Zeichnung erscheint wieder.
   ================================================================== */
(function () {
  "use strict";

  var box = document.querySelector("[data-arm3d][data-skript]");
  if (!box) return;

  function ersatz() {
    if (!box.classList.contains("arm3d--bereit")) box.classList.add("arm3d--ersatz");
  }

  var netz = navigator.connection;
  if (netz && netz.saveData) return ersatz();

  try {
    var probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return ersatz();
  } catch (e) { return ersatz(); }

  var skript = document.createElement("script");
  skript.src = box.dataset.skript;
  skript.onerror = ersatz;
  document.head.appendChild(skript);
  setTimeout(ersatz, 8000);
})();
