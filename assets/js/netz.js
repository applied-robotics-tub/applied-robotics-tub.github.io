/* ==================================================================
   Hintergrund: langsam treibendes Netz aus Knoten und feinen Linien
   (wie ein neuronales Netz). Liegt fest hinter der ganzen Seite.
   - Farben aus den CSS-Variablen (--text, --signal)
   - "Bewegung reduzieren": Netz steht still
   - Tab im Hintergrund: Animation pausiert
   Ein- und ausschalten: hintergrund_netz in _config.yml.
   ================================================================== */
(function () {
  "use strict";

  var flaeche = document.createElement("canvas");
  flaeche.className = "netz";
  flaeche.setAttribute("aria-hidden", "true");
  document.body.insertBefore(flaeche, document.body.firstChild);
  var ctx = flaeche.getContext("2d");
  if (!ctx) return;

  var ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = getComputedStyle(document.documentElement);
  function rgb(name, fallback) {
    var probe = document.createElement("span");
    probe.style.color = (css.getPropertyValue(name) || fallback).trim();
    document.body.appendChild(probe);
    var c = getComputedStyle(probe).color.match(/\d+/g) || [0, 0, 0];
    probe.remove();
    return c.slice(0, 3).join(",");
  }
  var BLAU = rgb("--text", "#12223a");
  var ROT = rgb("--signal", "#d62839");
  var HELLBLAU = "70,130,220";

  var REICHWEITE = 150;          // ab diesem Abstand keine Linie mehr (px)
  var knoten = [], breite = 0, hoehe = 0, dpr = 1;

  function baue() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    breite = window.innerWidth; hoehe = window.innerHeight;
    flaeche.width = Math.round(breite * dpr); flaeche.height = Math.round(hoehe * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var anzahl = Math.max(14, Math.min(45, Math.round(breite * hoehe / 30000)));
    knoten = [];
    for (var i = 0; i < anzahl; i++) {
      var z = Math.random();
      knoten.push({
        x: Math.random() * breite, y: Math.random() * hoehe,
        vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9,   // px pro Sekunde
        r: 1.2 + Math.random() * 1.6,
        farbe: z < 0.08 ? ROT : z < 0.28 ? HELLBLAU : BLAU,
        leuchtet: z < 0.28
      });
    }
  }

  function zeichne() {
    ctx.clearRect(0, 0, breite, hoehe);
    var i, j, a, b, dx, dy, d;
    for (i = 0; i < knoten.length; i++) {
      a = knoten[i];
      for (j = i + 1; j < knoten.length; j++) {
        b = knoten[j];
        dx = a.x - b.x; dy = a.y - b.y;
        if (dx > REICHWEITE || dx < -REICHWEITE || dy > REICHWEITE || dy < -REICHWEITE) continue;
        d = Math.sqrt(dx * dx + dy * dy);
        if (d < REICHWEITE) {
          ctx.strokeStyle = "rgba(" + BLAU + "," + (0.08 * (1 - d / REICHWEITE)).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (i = 0; i < knoten.length; i++) {
      a = knoten[i];
      if (a.leuchtet) {
        ctx.fillStyle = "rgba(" + a.farbe + ",0.06)";
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r * 3.2, 0, 6.2832); ctx.fill();
      }
      ctx.fillStyle = "rgba(" + a.farbe + "," + (a.leuchtet ? 0.4 : 0.22) + ")";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
    }
  }

  var zuletzt = 0, laeuft = false;
  function schritt(t) {
    if (!laeuft) return;
    var dt = zuletzt ? Math.min(0.05, (t - zuletzt) / 1000) : 0;
    zuletzt = t;
    for (var i = 0; i < knoten.length; i++) {
      var k = knoten[i];
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.x < -20) k.x = breite + 20; else if (k.x > breite + 20) k.x = -20;
      if (k.y < -20) k.y = hoehe + 20; else if (k.y > hoehe + 20) k.y = -20;
    }
    zeichne();
    requestAnimationFrame(schritt);
  }
  function start() { if (ruhig || laeuft) return; laeuft = true; zuletzt = 0; requestAnimationFrame(schritt); }
  function stopp() { laeuft = false; }

  baue(); zeichne(); start();
  document.addEventListener("visibilitychange", function () { if (document.hidden) stopp(); else start(); });
  var warte;
  window.addEventListener("resize", function () {
    clearTimeout(warte);
    warte = setTimeout(function () {
      // Nur bei echter Größenänderung neu verteilen (mobile Adressleiste ändert nur die Höhe wenig)
      if (Math.abs(window.innerWidth - breite) > 40 || Math.abs(window.innerHeight - hoehe) > 160) { baue(); zeichne(); }
    }, 200);
  });
})();
