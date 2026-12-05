/* ==================================================================
   Hintergrund: langsam treibendes Netz aus Knoten und feinen Linien
   (wie ein neuronales Netz). Das Netz gehört zur Seite und scrollt mit:
   Die Knoten liegen über die ganze Seitenhöhe verteilt, gezeichnet wird
   nur der sichtbare Ausschnitt (Leinwand in Fenstergröße, fest).
   - Farben aus den CSS-Variablen (--text, --signal)
   - "Bewegung reduzieren": Netz treibt nicht, scrollt aber mit
   - Tab im Hintergrund: Animation pausiert
   - Handy/Touch: kein Netz
   Ein- und ausschalten: hintergrund_netz in _config.yml.
   ================================================================== */
(function () {
  "use strict";

  // Nicht auf Handys und Touch-Tablets: Dort hinkt das Neuzeichnen beim Scrollen
  // hinterher und das Netz wackelt.
  if (window.matchMedia && matchMedia("(max-width: 48rem), (hover: none) and (pointer: coarse)").matches) return;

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
  var HELLBLAU = "120,124,132";   // zweite Knotenfarbe: mittleres Grau

  var REICHWEITE = 150;          // ab diesem Abstand keine Linie mehr (px)
  var DICHTE = 30000;            // ein Knoten je so viele Quadratpixel
  var knoten = [], breite = 0, hoehe = 0, seite = 0, dpr = 1;

  function neuerKnoten(y) {
    var z = Math.random();
    return {
      x: Math.random() * breite, y: y,
      vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9,   // px pro Sekunde
      r: 1.2 + Math.random() * 1.6,
      farbe: z < 0.08 ? ROT : z < 0.28 ? HELLBLAU : BLAU,
      leuchtet: z < 0.28
    };
  }

  function seitenhoehe() {
    return Math.max(document.documentElement.scrollHeight, window.innerHeight);
  }

  // Leinwand an das Fenster anpassen; Knoten nur neu verteilen, wenn sich die Breite ändert
  function baue(neu) {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    breite = window.innerWidth; hoehe = window.innerHeight;
    flaeche.width = Math.round(breite * dpr); flaeche.height = Math.round(hoehe * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (neu) knoten = [];
    passeHoeheAn();
  }

  // Seite länger geworden (Bilder, 3D geladen): unten Knoten ergänzen, sonst überzählige entfernen
  function passeHoeheAn() {
    var h = seitenhoehe();
    var soll = Math.round(breite * h / DICHTE);
    if (h > seite) for (var i = knoten.length; i < soll; i++) knoten.push(neuerKnoten(seite + Math.random() * (h - seite)));
    seite = h;
    knoten = knoten.filter(function (k) { return k.y <= seite + 20; });
  }

  function zeichne() {
    var oben = window.scrollY || window.pageYOffset || 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, breite, hoehe);
    ctx.translate(0, -oben);
    // nur Knoten im sichtbaren Ausschnitt (plus Linienreichweite)
    var sicht = [], von = oben - REICHWEITE, bis = oben + hoehe + REICHWEITE, i, j, a, b, dx, dy, d;
    for (i = 0; i < knoten.length; i++) if (knoten[i].y > von && knoten[i].y < bis) sicht.push(knoten[i]);
    ctx.lineWidth = 1;
    for (i = 0; i < sicht.length; i++) {
      a = sicht[i];
      for (j = i + 1; j < sicht.length; j++) {
        b = sicht[j];
        dx = a.x - b.x; dy = a.y - b.y;
        if (dx > REICHWEITE || dx < -REICHWEITE || dy > REICHWEITE || dy < -REICHWEITE) continue;
        d = Math.sqrt(dx * dx + dy * dy);
        if (d < REICHWEITE) {
          ctx.strokeStyle = "rgba(" + BLAU + "," + (0.08 * (1 - d / REICHWEITE)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (i = 0; i < sicht.length; i++) {
      a = sicht[i];
      if (a.leuchtet) {
        ctx.fillStyle = "rgba(" + a.farbe + ",0.06)";
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r * 3.2, 0, 6.2832); ctx.fill();
      }
      ctx.fillStyle = "rgba(" + a.farbe + "," + (a.leuchtet ? 0.4 : 0.22) + ")";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
    }
  }

  var zuletzt = 0, laeuft = false, angefordert = false;
  function schritt(t) {
    if (!laeuft) return;
    var dt = zuletzt ? Math.min(0.05, (t - zuletzt) / 1000) : 0;
    zuletzt = t;
    for (var i = 0; i < knoten.length; i++) {
      var k = knoten[i];
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.x < -20) k.x = breite + 20; else if (k.x > breite + 20) k.x = -20;
      if (k.y < -20) k.y = seite + 20; else if (k.y > seite + 20) k.y = -20;
    }
    zeichne();
    requestAnimationFrame(schritt);
  }
  function start() { if (ruhig || laeuft) return; laeuft = true; zuletzt = 0; requestAnimationFrame(schritt); }
  function stopp() { laeuft = false; }

  // Ohne laufende Animation (Bewegung reduziert) beim Scrollen neu zeichnen
  function spaeterZeichnen() {
    if (laeuft || angefordert) return;
    angefordert = true;
    requestAnimationFrame(function () { angefordert = false; zeichne(); });
  }

  baue(true); zeichne(); start();
  window.addEventListener("scroll", spaeterZeichnen, { passive: true });
  document.addEventListener("visibilitychange", function () { if (document.hidden) stopp(); else start(); });
  var warte;
  window.addEventListener("resize", function () {
    clearTimeout(warte);
    warte = setTimeout(function () {
      var breiter = Math.abs(window.innerWidth - breite) > 40;
      if (breiter) seite = 0;
      baue(breiter); zeichne();
    }, 200);
  });
  // Seitenhöhe ändert sich nach dem Laden (Schrift, Bilder, 3D-Bühne)
  if (window.ResizeObserver) new ResizeObserver(function () { passeHoeheAn(); spaeterZeichnen(); }).observe(document.body);
  window.addEventListener("load", function () { passeHoeheAn(); spaeterZeichnen(); });
})();
