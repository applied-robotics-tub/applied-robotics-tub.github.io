/* Läuft im Kopf der Startseite, vor dem ersten Zeichnen: Wird der 3D-Arm
   voraussichtlich geladen, die 2D-Zeichnung gar nicht erst zeigen (sonst
   blitzt sie kurz auf). Ohne JavaScript bleibt sie stehen; scheitert 3D,
   holt arm3d-lader.js sie zurück. */
(function () {
  try {
    var netz = navigator.connection;
    if ("WebGLRenderingContext" in window && !(netz && netz.saveData))
      document.documentElement.classList.add("arm3d-erwartet");
  } catch (e) {}
})();
