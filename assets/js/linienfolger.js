/* ==================================================================
   Linienfolger-Simulation (Projektseite)
   Draufsicht, Maße in mm. Zwei Infrarotsensoren links und rechts der
   Linie, eine einfache Regel (Bang-Bang): Linie links → nach links
   lenken, Linie rechts → nach rechts. Ist zu viel Tempo im Spiel,
   fliegt der Wagen aus der Kurve.
   ================================================================== */
(function () {
  "use strict";

  var box = document.querySelector("[data-sim]");
  if (!box) return;
  var canvas = box.querySelector("canvas");
  var ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;

  var ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = box.dataset.lang === "en" ? "en-GB" : "de-DE";
  var zahl1 = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var zahl2 = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------- Strecke ---------- */
  var BREITE = 1600, HOEHE = 930;          // Fläche in mm
  var BAND = 19;                           // Klebeband-Breite in mm
  // Strecke aus Geraden und Kreisbögen, wie mit Klebeband auf den Boden geklebt
  // ["S", Länge] = gerade, ["R"/"L", Radius, Winkel] = Kurve rechts/links
  var TEILE = [["S", 900], ["R", 180, 90], ["S", 330], ["R", 180, 90], ["S", 200], ["R", 150, 90],
               ["L", 150, 90], ["S", 100], ["L", 150, 90], ["R", 150, 90], ["R", 180, 90], ["S", 330], ["R", 180, 90]];
  var strecke = [];
  (function () {
    var x = 370, y = 120, h = 0, SCHRITT = 6;
    TEILE.forEach(function (s) {
      var n, i;
      if (s[0] === "S") {
        n = Math.max(1, Math.round(s[1] / SCHRITT));
        for (i = 0; i < n; i++) { strecke.push({ x: x, y: y }); x += Math.cos(h) * s[1] / n; y += Math.sin(h) * s[1] / n; }
      } else {
        var r = s[1], winkel = s[2] * Math.PI / 180, sg = s[0] === "R" ? 1 : -1;
        n = Math.max(1, Math.round(r * winkel / SCHRITT));
        for (i = 0; i < n; i++) {
          strecke.push({ x: x, y: y });
          var cx = x - Math.sin(h) * r * sg, cy = y + Math.cos(h) * r * sg;
          var a = Math.atan2(y - cy, x - cx) + winkel / n * sg;
          x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; h += winkel / n * sg;
        }
      }
    });
  })();
  var N = strecke.length;

  // Nächster Streckenpunkt: Abstand und Index (Suche in der Nähe des letzten Treffers)
  function naechster(x, y, start) {
    var bester = Infinity, idx = 0, von = 0, bis = N;
    if (start !== undefined) { von = Math.floor(start) - 60; bis = von + 121; }
    for (var j = von; j < bis; j++) {
      var k = ((j % N) + N) % N;
      var p = strecke[k], q = strecke[(k + 1) % N];
      var dx = q.x - p.x, dy = q.y - p.y;
      var u = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)));
      var ex = p.x + u * dx - x, ey = p.y + u * dy - y;
      var d = ex * ex + ey * ey;
      if (d < bester) { bester = d; idx = k + u; }
    }
    return { d: Math.sqrt(bester), i: idx };
  }

  /* ---------- Wagen ---------- */
  var SENSOR_VOR = 62, SENSOR_SEITE = 14, SPUR = 96, RAUS = 85;
  var wagen, spur, rundenStart, letzteRunde, bestzeit = null, fortschritt, idxAlt, ausZeit, simZeit = 0;

  function start() {
    var p = strecke[0], q = strecke[3];
    wagen = { x: p.x, y: p.y, w: Math.atan2(q.y - p.y, q.x - p.x), raus: false };
    spur = [];
    rundenStart = null; letzteRunde = null;
    fortschritt = 0; idxAlt = 0; ausZeit = 0;
    status("");
  }

  var tempo = box.querySelector("[data-sim-tempo]");
  var lenkung = box.querySelector("[data-sim-lenkung]");
  var tempoWert = box.querySelector("[data-sim-tempo-wert]");
  var lenkWert = box.querySelector("[data-sim-lenkung-wert]");
  var rundeEl = box.querySelector("[data-sim-runde]");
  var bestEl = box.querySelector("[data-sim-best]");
  var statusEl = box.querySelector("[data-sim-status]");
  function status(t) { if (statusEl.textContent !== t) statusEl.textContent = t; }

  function regler() {
    tempoWert.textContent = zahl2.format(Number(tempo.value)) + " m/s";
    lenkWert.textContent = zahl1.format(Number(lenkung.value)) + " rad/s";
  }
  tempo.addEventListener("input", regler);
  lenkung.addEventListener("input", regler);
  box.querySelector("[data-sim-neustart]").addEventListener("click", function () { start(); wecke(); });
  box.querySelector("[data-sim-regler]").hidden = false;
  regler();

  function sensor(seite) {
    var sx = wagen.x + Math.cos(wagen.w) * SENSOR_VOR - Math.sin(wagen.w) * SENSOR_SEITE * seite;
    var sy = wagen.y + Math.sin(wagen.w) * SENSOR_VOR + Math.cos(wagen.w) * SENSOR_SEITE * seite;
    return { x: sx, y: sy, an: naechster(sx, sy, idxAlt).d < BAND / 2 };
  }

  function schritt(dt) {
    if (wagen.raus) {
      ausZeit += dt;
      if (ausZeit > 2.2) start();
      return;
    }
    var v = Number(tempo.value) * 1000;      // mm/s
    var k = Number(lenkung.value);           // rad/s
    // Sensoren: seite -1 = links (in Fahrtrichtung), +1 = rechts. Canvas-y zeigt nach unten.
    var links = sensor(-1), rechts = sensor(1);
    var omega = 0;
    // Keiner sieht die Linie: geradeaus (mittig über der Linie, oder schon verloren)
    if (links.an && !rechts.an) omega = -k;
    else if (rechts.an && !links.an) omega = k;
    // Begrenzte Haftung: bei hohem Tempo rutscht der Wagen in der Kurve nach außen
    var quer = v * Math.abs(omega);
    var schlupf = Math.max(0, (quer - 5200) / quer || 0);
    wagen.w += omega * dt * (1 - schlupf * 0.7);
    wagen.x += Math.cos(wagen.w) * v * dt;
    wagen.y += Math.sin(wagen.w) * v * dt;

    var n = naechster(wagen.x, wagen.y, idxAlt);
    var di = n.i - idxAlt;
    if (di < -N / 2) di += N;
    if (di > N / 2) di -= N;
    fortschritt += di;
    idxAlt = n.i;

    spur.push(wagen.x, wagen.y);
    if (spur.length > 600) spur.splice(0, 2);

    simZeit += dt;
    var jetzt = simZeit;
    if (rundenStart === null && fortschritt > 2) rundenStart = jetzt;
    if (fortschritt >= N) {
      fortschritt -= N;
      letzteRunde = jetzt - rundenStart;
      rundenStart = jetzt;
      if (bestzeit === null || letzteRunde < bestzeit) bestzeit = letzteRunde;
    }

    if (n.d > RAUS) {
      wagen.raus = true;
      ausZeit = 0;
      rundenStart = null;
      status(box.dataset.textRaus);
    }
  }

  /* ---------- Zeichnen ---------- */
  var farben = {};
  function leseFarben() {
    var cs = getComputedStyle(document.documentElement);
    farben.flaeche = cs.getPropertyValue("--flaeche").trim() || "#1d1c19";
    farben.linie = cs.getPropertyValue("--linie").trim() || "#33322c";
    farben.text = cs.getPropertyValue("--text").trim() || "#ebeae3";
    farben.leise = cs.getPropertyValue("--text-leise").trim() || "#a29f93";
    farben.signal = cs.getPropertyValue("--signal").trim() || "#d62839";
  }

  var skala = 1, dpr = 1;
  function groesse() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var b = canvas.clientWidth || 960;
    var h = b * HOEHE / BREITE;
    canvas.width = Math.round(b * dpr);
    canvas.height = Math.round(h * dpr);
    skala = canvas.width / BREITE;
  }

  function zeichne() {
    var W = canvas.width, H = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = farben.flaeche;
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(skala, 0, 0, skala, 0, 0);

    // Raster 100 mm
    ctx.strokeStyle = farben.linie;
    ctx.lineWidth = 1 / skala;
    ctx.beginPath();
    for (var x = 100; x < BREITE; x += 100) { ctx.moveTo(x, 0); ctx.lineTo(x, HOEHE); }
    for (var y = 100; y < HOEHE; y += 100) { ctx.moveTo(0, y); ctx.lineTo(BREITE, y); }
    ctx.stroke();

    // Klebeband
    ctx.strokeStyle = farben.text;
    ctx.lineWidth = BAND;
    ctx.lineJoin = "round";
    ctx.beginPath();
    strecke.forEach(function (p, j) { if (j) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.closePath();
    ctx.stroke();

    // Startlinie
    var p0 = strecke[0], p1 = strecke[1];
    var nw = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
    ctx.strokeStyle = farben.leise;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p0.x - Math.cos(nw) * 40, p0.y - Math.sin(nw) * 40);
    ctx.lineTo(p0.x + Math.cos(nw) * 40, p0.y + Math.sin(nw) * 40);
    ctx.stroke();

    // Fahrspur
    if (spur.length > 4) {
      ctx.strokeStyle = farben.signal;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(spur[0], spur[1]);
      for (var s = 2; s < spur.length; s += 2) ctx.lineTo(spur[s], spur[s + 1]);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Wagen
    ctx.save();
    ctx.translate(wagen.x, wagen.y);
    ctx.rotate(wagen.w);
    ctx.fillStyle = farben.flaeche;
    ctx.strokeStyle = wagen.raus ? farben.signal : farben.text;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.rect(-48, -40, 110, 80);
    ctx.fill(); ctx.stroke();
    // Räder
    ctx.fillStyle = farben.text;
    ctx.fillRect(-26, -SPUR / 2 - 9, 44, 12);
    ctx.fillRect(-26, SPUR / 2 - 3, 44, 12);
    // Sensorträger und Sensoren
    ctx.strokeStyle = farben.leise;
    ctx.beginPath();
    ctx.moveTo(40, 0); ctx.lineTo(SENSOR_VOR, 0);
    ctx.moveTo(SENSOR_VOR, -SENSOR_SEITE - 4); ctx.lineTo(SENSOR_VOR, SENSOR_SEITE + 4);
    ctx.stroke();
    [-1, 1].forEach(function (seite) {
      var an = seite < 0 ? sensorStand.links : sensorStand.rechts;
      ctx.beginPath();
      ctx.arc(SENSOR_VOR, SENSOR_SEITE * seite, 6, 0, Math.PI * 2);
      ctx.fillStyle = an ? farben.signal : farben.flaeche;
      ctx.fill();
      ctx.strokeStyle = an ? farben.signal : farben.text;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });
    ctx.restore();

    rundeEl.textContent = rundenStart !== null && !wagen.raus
      ? zahl1.format(simZeit - rundenStart) + " s"
      : (letzteRunde !== null ? zahl1.format(letzteRunde) + " s" : "–");
    bestEl.textContent = bestzeit !== null ? zahl1.format(bestzeit) + " s" : "–";
  }

  var sensorStand = { links: false, rechts: false };

  /* ---------- Schleife ---------- */
  var laeuft = false, sichtbar = false, zuletzt = 0;
  function bild(jetzt) {
    if (!laeuft) return;
    var dt = Math.min(0.05, (jetzt - (zuletzt || jetzt)) / 1000);
    zuletzt = jetzt;
    // In kleinen Teilschritten rechnen, damit schnelle Wagen keine Linie überspringen
    var teile = 4;
    for (var j = 0; j < teile; j++) schritt(dt / teile);
    if (!wagen.raus) {
      sensorStand.links = sensor(-1).an;
      sensorStand.rechts = sensor(1).an;
    }
    zeichne();
    requestAnimationFrame(bild);
  }
  function wecke() {
    if (laeuft || !sichtbar || document.hidden || ruhig && !gestartet) return;
    laeuft = true; zuletzt = 0;
    requestAnimationFrame(bild);
  }
  function schlafe() { laeuft = false; }

  // Bei reduzierter Bewegung startet die Simulation erst auf Knopfdruck
  var gestartet = !ruhig;
  if (ruhig) {
    box.querySelector("[data-sim-neustart]").addEventListener("click", function () { gestartet = true; wecke(); });
  }

  canvas.hidden = false;
  leseFarben();
  groesse();
  start();
  zeichne();
  window.addEventListener("resize", function () { groesse(); zeichne(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      sichtbar = e[0].isIntersecting;
      if (sichtbar) wecke(); else schlafe();
    }).observe(canvas);
  } else { sichtbar = true; wecke(); }
  document.addEventListener("visibilitychange", function () { if (document.hidden) schlafe(); else wecke(); });
})();
