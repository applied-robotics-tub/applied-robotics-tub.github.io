/* ==================================================================
   Lädt den 3D-Roboterarm der Startseite nach.
   Das 3D-Skript ist groß (Three.js). Es wird deshalb erst geholt, wenn
   die Seite fertig geladen ist, und nur dort, wo es etwas bringt: Der
   Browser muss WebGL können, und der Datensparmodus darf nicht an sein.
   Sonst bleibt die 2D-Zeichnung stehen.
   ================================================================== */
(function () {
  "use strict";

  var box = document.querySelector("[data-arm3d][data-skript]");
  if (!box) return;

  var netz = navigator.connection;
  if (netz && netz.saveData) return;

  try {
    var probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
  } catch (e) { return; }

  function lade() {
    var skript = document.createElement("script");
    skript.src = box.dataset.skript;
    document.head.appendChild(skript);
  }
  if (document.readyState === "complete") lade();
  else window.addEventListener("load", lade);
})();
