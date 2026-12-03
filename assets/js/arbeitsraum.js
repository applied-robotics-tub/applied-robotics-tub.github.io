/* ==================================================================
   Arbeitsraum-Zeichnung (Projektseite Schachroboter), Draufsicht
   Zeigt, welche Felder der Arm senkrecht von oben greifen kann: Das
   geht nur in einem Ring um die Drehachse. Der Arm fährt die 64 Felder
   einmal ab, danach lässt sich die Feldgröße umschalten und der Arm
   mit Maus oder Finger auf ein Feld richten.
   Ring, Brettlage und Feldgrößen kommen aus dem Front Matter des
   Projekts (arbeitsraum:), die Gliedlängen sind dieselben wie in arm.js.
   Koordinaten wie im Projekt: Ursprung in der Drehachse, x nach vorn,
   y nach links, alles in mm. In der Zeichnung ist vorn oben.
   ================================================================== */
(function () {
  "use strict";

  var wurzel = document.querySelector("[data-raum]");
  if (!wurzel) return;
  var svg = wurzel.querySelector("[data-raum-bild]");
  if (!svg || !svg.getScreenCTM || !svg.createSVGPoint) return;

  var NS = "http://www.w3.org/2000/svg";
  var ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Daten aus dem Front Matter ---------- */
  var d = wurzel.dataset;
  var RING_INNEN = Number(d.ringInnen), RING_AUSSEN = Number(d.ringAussen);
  var ABSTAND = Number(d.abstand);            // Drehachse bis nahe Brettkante
  var GREIF_Z = Number(d.greifhoehe);         // Höhe der Greiferspitze beim Greifen
  var groessen = (d.groessen || "").split(";").map(function (g) {
    var p = g.split(":");
    return { feld: Number(p[0]), erreichbar: Number(p[1]), winkel: Number(p[2]) };
  }).filter(function (g) { return g.feld > 0 && !isNaN(g.erreichbar) && !isNaN(g.winkel); });
  if (!groessen.length || !(RING_AUSSEN > RING_INNEN) || isNaN(ABSTAND) || isNaN(GREIF_Z)) return;

  /* ---------- Geometrie des Arms (wie arm.js, aus dem URDF) ---------- */
  var S = { x: 30.4, z: 119.0 };              // Schulterachse
  var L1 = 116.0, L2 = 135.0, L3 = 159.4;
  // Größter Abstand Schulter–Handgelenk. So gewählt, dass senkrechtes Greifen
  // genau am äußeren Ringrand endet; die Zeichnung passt damit zur Analyse.
  var REICH = Math.sqrt(Math.pow(RING_AUSSEN - S.x, 2) + Math.pow(GREIF_Z + L3 - S.z, 2));
  var TEMPO = 13;                             // Felder pro Sekunde beim Abfahren
  var UMSCHALTEN = 700;                       // ms für den Wechsel der Feldgröße

  function grad(r) { return r * 180 / Math.PI; }
  function rund(n) { return Math.round(n * 10) / 10; }
  function weich(t) { return t * t * (3 - 2 * t); }

  var sprache = d.lang === "en" ? "en-GB" : "de-DE";
  var ganz = new Intl.NumberFormat(sprache, { maximumFractionDigits: 0 });
  var zehntel = new Intl.NumberFormat(sprache, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  function f(n) { return ganz.format(Math.round(n)).replace("-", "−"); }
  function f1(n) { return zehntel.format(n).replace("-", "−"); }

  /* Stellung des Arms für eine Greiferspitze im Abstand rho von der Drehachse.
     Im Ring steht der Greifer senkrecht, weiter außen so steil wie möglich.
     Liefert die Abstände von Ellbogen und Handgelenk zur Drehachse (Draufsicht). */
  function stellung(rho) {
    var phi = -Math.PI / 2;
    function weite(p) {
      return Math.sqrt(Math.pow(rho - L3 * Math.cos(p) - S.x, 2) + Math.pow(GREIF_Z - L3 * Math.sin(p) - S.z, 2));
    }
    if (weite(phi) > REICH) {
      var steil = phi, flach = Math.atan2(GREIF_Z - S.z, rho - S.x);
      for (var n = 0; n < 24; n++) {
        var halb = (steil + flach) / 2;
        if (weite(halb) > REICH) steil = halb; else flach = halb;
      }
      phi = flach;
    }
    var hx = rho - L3 * Math.cos(phi), hz = GREIF_Z - L3 * Math.sin(phi);
    var dx = hx - S.x, dz = hz - S.z;
    var r = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - 1, Math.sqrt(dx * dx + dz * dz)));
    var a1 = Math.atan2(dz, dx) + Math.acos((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r));
    return { ellbogen: S.x + L1 * Math.cos(a1), hand: hx };
  }

  /* ---------- Brett aufbauen ---------- */
  var brett = svg.querySelector("[data-raum-brett]");
  var arm = svg.querySelector("[data-raum-arm]");
  var oberarm = svg.querySelector("[data-raum-oberarm]");
  var unterarm = svg.querySelector("[data-raum-unterarm]");
  var hand = svg.querySelector("[data-raum-hand]");
  var detailOberarm = svg.querySelector("[data-raum-detail-oberarm]");
  var detailUnterarm = svg.querySelector("[data-raum-detail-unterarm]");
  var achseEllbogen = svg.querySelector("[data-raum-achse-ellbogen]");
  var achseHand = svg.querySelector("[data-raum-achse-hand]");
  var zielkreuz = svg.querySelector("[data-raum-ziel]");
  if (!brett || !arm || !oberarm || !unterarm || !hand || !zielkreuz) return;

  function neu(name, klasse) {
    var e = document.createElementNS(NS, name);
    if (klasse) e.setAttribute("class", klasse);
    brett.appendChild(e);
    return e;
  }

  while (brett.firstChild) brett.removeChild(brett.firstChild);   // Standbild für Besucher ohne JavaScript

  // Feld 0 ist a1, die Reihen laufen von der Armseite nach hinten. k ist die
  // Reihenfolge beim Abfahren: Reihe 1 von a nach h, Reihe 2 zurück und so weiter.
  var felder = [], reihenfolge = [];
  (function () {
    for (var i = 0; i < 8; i++) {
      for (var j = 0; j < 8; j++) {
        var dunkel = (i + j) % 2 === 0;
        var klasse = "raum__feld raum__feld--" + (dunkel ? "dunkel" : "hell");
        var feld = {
          i: i, j: j, k: 8 * i + (i % 2 ? 7 - j : j), dunkel: dunkel, klasse: klasse,
          name: "abcdefgh".charAt(j) + (i + 1), el: neu("rect", klasse), zustand: ""
        };
        felder.push(feld);
        reihenfolge[feld.k] = feld;
      }
    }
  })();
  var schraffur = neu("path", "raum__schraffur");
  var rand = neu("rect", "raum__brettrand");
  var buchstaben = [], ziffern = [];
  (function () {
    for (var n = 0; n < 8; n++) {
      var b = neu("text", "raum__name"); b.textContent = "abcdefgh".charAt(n); buchstaben.push(b);
      var z = neu("text", "raum__name"); z.textContent = String(n + 1); ziffern.push(z);
    }
  })();
  var massLinie = neu("path", "raum__mass");
  var massText = neu("text", "raum__name raum__name--links");
  massText.textContent = f(ABSTAND);

  function mitte(feld, s) { return { x: ABSTAND + (feld.i + 0.5) * s, y: (3.5 - feld.j) * s }; }
  function imRing(x, y) {
    var r = Math.sqrt(x * x + y * y);
    return r >= RING_INNEN && r <= RING_AUSSEN;
  }

  /* ---------- Anzeigen neben und unter der Zeichnung ---------- */
  var zahl = wurzel.querySelector("[data-raum-zahl]");
  var status = wurzel.querySelector("[data-raum-status]");
  var werte = {};
  Array.prototype.forEach.call(wurzel.querySelectorAll("[data-raum-wert]"), function (e) { werte[e.dataset.raumWert] = e; });
  var knoepfe = Array.prototype.slice.call(wurzel.querySelectorAll("[data-raum-feld]"));
  var zeilen = Array.prototype.slice.call(wurzel.querySelectorAll("[data-raum-zeile]"));
  var greifer = wurzel.querySelector("[data-raum-greifer]");
  var bogen = wurzel.querySelector("[data-raum-bogen]");
  var winkelText = wurzel.querySelector("[data-raum-winkel]");

  function setze(e, text) { if (e && e.textContent !== text) e.textContent = text; }

  /* ---------- Zustand ---------- */
  var SCHLECHTESTES = felder[56];             // a8, die hintere Ecke
  var wahl = 0;                               // gewählte Feldgröße
  var feld = groessen[0].feld, feldVon = feld, feldZeit = 1;
  var winkel = groessen[0].winkel, winkelVon = winkel;
  var abtast = ruhig ? 63 : 0;                // Stelle auf dem Weg über das Brett (0 … 63)
  var gepruft = ruhig ? 64 : 0;               // so viele Felder sind schon abgefahren
  var ziel = SCHLECHTESTES;                   // Feld, auf das der Arm nach dem Abfahren zeigt
  var spitze = mitte(ruhig ? SCHLECHTESTES : reihenfolge[0], feld);
  var gezeichnet = { feld: null, pfad: null };

  /* ---------- Zeichnen ---------- */
  function schraffurPfad(u, v, s) {
    var p = "", schritt = s / 3;
    for (var n = 1; n <= 5; n++) {
      var c = n * schritt;
      p += c <= s
        ? "M" + rund(u) + " " + rund(v + c) + "L" + rund(u + c) + " " + rund(v)
        : "M" + rund(u + c - s) + " " + rund(v + s) + "L" + rund(u + s) + " " + rund(v + c - s);
    }
    return p;
  }

  function zeichne() {
    var s = feld, n = 0, pfad = "", neueGroesse = s !== gezeichnet.feld;

    felder.forEach(function (fe) {
      var u = (fe.j - 4) * s, v = -(ABSTAND + (fe.i + 1) * s), m = mitte(fe, s);
      if (neueGroesse) {
        fe.el.setAttribute("x", rund(u)); fe.el.setAttribute("y", rund(v));
        fe.el.setAttribute("width", rund(s)); fe.el.setAttribute("height", rund(s));
      }
      var zustand = fe.k < gepruft ? (imRing(m.x, m.y) ? "ist-greifbar" : "ist-fern") : "";
      if (zustand === "ist-greifbar") n++;
      if (zustand !== fe.zustand) {
        fe.zustand = zustand;
        fe.el.setAttribute("class", fe.klasse + (zustand ? " " + zustand : ""));
      }
      if (zustand === "ist-fern" && fe.dunkel) pfad += schraffurPfad(u, v, s);
    });
    if (pfad !== gezeichnet.pfad) { schraffur.setAttribute("d", pfad); gezeichnet.pfad = pfad; }

    if (neueGroesse) {
      var links = -4 * s, hinten = -(ABSTAND + 8 * s);
      rand.setAttribute("x", rund(links)); rand.setAttribute("y", rund(hinten));
      rand.setAttribute("width", rund(8 * s)); rand.setAttribute("height", rund(8 * s));
      for (var k = 0; k < 8; k++) {
        buchstaben[k].setAttribute("x", rund((k - 3.5) * s)); buchstaben[k].setAttribute("y", rund(hinten - 9));
        ziffern[k].setAttribute("x", rund(links - 12)); ziffern[k].setAttribute("y", rund(-(ABSTAND + (k + 0.5) * s) + 4));
      }
      // Maß von der Drehachse bis zur nahen Brettkante, rechts neben dem Brett
      var mx = rund(4 * s + 18);
      massLinie.setAttribute("d", "M" + rund(4 * s + 4) + " " + (-ABSTAND) + "H" + (mx + 6) +
        "M" + mx + " 0V" + (-ABSTAND) + "M" + (mx - 5) + " 0H" + (mx + 5));
      massText.setAttribute("x", mx + 8); massText.setAttribute("y", rund(-ABSTAND / 2 + 4));
      gezeichnet.feld = s;
    }

    // Arm: um die Drehachse geschwenkt, Glieder liegen in der Draufsicht hintereinander
    var rho = Math.sqrt(spitze.x * spitze.x + spitze.y * spitze.y);
    var theta = Math.atan2(spitze.y, spitze.x);
    var st = stellung(rho);
    arm.setAttribute("transform", "rotate(" + rund(-grad(theta)) + ")");
    kapsel(oberarm, S.x, st.ellbogen, 28);
    kapsel(unterarm, st.ellbogen, st.hand, 24);
    kapsel(hand, st.hand, rho, 16);
    detail(detailOberarm, S.x, st.ellbogen);
    detail(detailUnterarm, st.ellbogen, st.hand);
    // Liegt der Ellbogen fast über der Schulter, würden zwei Achsen aufeinander liegen
    if (achseEllbogen) achseEllbogen.setAttribute("d", Math.abs(st.ellbogen - S.x) > 12 ? "M-15 " + rund(-st.ellbogen) + "H15" : "");
    // Steht der Greifer senkrecht, liegt das Handgelenk über der Spitze: Achse dann weglassen
    if (achseHand) achseHand.setAttribute("d", rho - st.hand > 14 ? "M-12 " + rund(-st.hand) + "H12" : "");
    zielkreuz.setAttribute("transform", "translate(0 " + rund(-rho) + ")");

    // Anzeigen
    var aktuell = abtast < 63 ? reihenfolge[Math.floor(abtast)] : ziel;
    setze(zahl, String(n));
    setze(werte.feld, aktuell.name);
    setze(werte.abstand, f(rho));
    setze(werte.schwenk, f(grad(theta)) + "°");
    setze(werte.greifer, rho >= RING_INNEN && rho <= RING_AUSSEN ? d.textSenkrecht : d.textGeneigt);

    // Schnittskizze: Greifer am schlechtesten Feld
    if (greifer) greifer.setAttribute("transform", "rotate(" + rund(-winkel) + ") scale(.62)");
    if (bogen) {
      var a = -winkel * Math.PI / 180;
      bogen.setAttribute("d", "M-34 0A34 34 0 0 1 " + rund(-34 * Math.cos(a)) + " " + rund(-34 * Math.sin(a)));
    }
    return n;
  }

  // Glied als abgerundeter Balken zwischen zwei Abständen von der Drehachse
  function kapsel(e, von, bis, breite) {
    var innen = Math.min(von, bis), aussen = Math.max(von, bis);
    e.setAttribute("y", rund(-aussen - breite / 2));
    e.setAttribute("height", rund(aussen - innen + breite));
  }

  // Gehäuse-Andeutung im mittleren Teil eines Glieds; bei sehr kurzen Gliedern weglassen
  function detail(e, von, bis) {
    if (!e) return;
    var innen = Math.min(von, bis), lang = Math.abs(bis - von);
    e.setAttribute("y", rund(-(innen + lang * 0.7)));
    e.setAttribute("height", lang > 36 ? rund(lang * 0.4) : 0);
  }

  function zeigeWahl() {
    knoepfe.forEach(function (k, n) { k.setAttribute("aria-pressed", n === wahl ? "true" : "false"); });
    zeilen.forEach(function (z, n) {
      z.classList.toggle("ist-aktiv", n === wahl);
      if (n === wahl) z.setAttribute("aria-current", "true"); else z.removeAttribute("aria-current");
    });
    setze(winkelText, f1(groessen[wahl].winkel) + "°");
  }

  function melde(n) {
    if (status && d.textStatus) {
      status.textContent = d.textStatus.replace("{s}", f(groessen[wahl].feld)).replace("{n}", f(n));
    }
    if (n !== groessen[wahl].erreichbar && window.console) {
      console.warn("Arbeitsraum: Zeichnung zählt " + n + " Felder, im Front Matter stehen " + groessen[wahl].erreichbar + ".");
    }
  }

  /* ---------- Bedienung ---------- */
  function waehle(n) {
    if (n === wahl && feldZeit >= 1) return;
    wahl = n;
    if (abtast < 63) { abtast = 63; gepruft = 64; }           // Abfahren abkürzen
    feldVon = feld; winkelVon = winkel; feldZeit = 0;
    if (ruhig) { feld = groessen[wahl].feld; winkel = groessen[wahl].winkel; feldZeit = 1; spitze = mitte(ziel, feld); }
    zeigeWahl();
    var anzahl = zeichne();
    if (ruhig) melde(anzahl);
    wecke();
  }
  knoepfe.forEach(function (k, n) { k.addEventListener("click", function () { waehle(n); }); });

  var punkt = svg.createSVGPoint(), zurueck = null;
  function feldUnter(e) {
    var ctm = svg.getScreenCTM();
    if (!ctm) return null;
    punkt.x = e.clientX; punkt.y = e.clientY;
    var p = punkt.matrixTransform(ctm.inverse());
    var j = Math.floor(p.x / feld + 4), i = Math.floor((-p.y - ABSTAND) / feld);
    return i >= 0 && i < 8 && j >= 0 && j < 8 ? felder[i * 8 + j] : null;
  }
  function richte(e) {
    if (abtast < 63) return;                                  // erst nach dem Abfahren
    var fe = feldUnter(e);
    if (!fe) return;
    clearTimeout(zurueck);
    ziel = fe;
    if (ruhig) { spitze = mitte(ziel, feld); zeichne(); }
    wecke();
  }
  function lasseLos(ms) {
    clearTimeout(zurueck);
    zurueck = setTimeout(function () {
      ziel = SCHLECHTESTES;
      if (ruhig) { spitze = mitte(ziel, feld); zeichne(); }
      wecke();
    }, ms);
  }
  svg.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") richte(e); });
  svg.addEventListener("pointerdown", function (e) { richte(e); if (e.pointerType === "touch") lasseLos(4000); });
  svg.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") lasseLos(1200); });

  /* ---------- Schleife ---------- */
  var laeuft = false, sichtbar = false, zuletzt = 0;

  function bild(jetzt) {
    if (!laeuft) return;
    var dt = Math.min(50, jetzt - (zuletzt || jetzt));
    zuletzt = jetzt;
    var bewegt = false, fertigUmgeschaltet = false;

    if (feldZeit < 1) {                                       // Feldgröße wechselt
      feldZeit = Math.min(1, feldZeit + dt / UMSCHALTEN);
      var w = weich(feldZeit);
      feld = feldVon + (groessen[wahl].feld - feldVon) * w;
      winkel = winkelVon + (groessen[wahl].winkel - winkelVon) * w;
      bewegt = true;
      fertigUmgeschaltet = feldZeit >= 1;
    }

    if (abtast < 63) {                                        // Brett abfahren
      abtast = Math.min(63, abtast + dt * TEMPO / 1000);
      var k = Math.floor(abtast), von = mitte(reihenfolge[k], feld), nach = mitte(reihenfolge[Math.min(63, k + 1)], feld);
      var t = abtast - k;
      spitze = { x: von.x + (nach.x - von.x) * t, y: von.y + (nach.y - von.y) * t };
      gepruft = k + 1;
      bewegt = true;
    } else {                                                  // dem Ziel folgen
      var m = mitte(ziel, feld), nah = 1 - Math.pow(0.0015, dt / 1000);
      var dx = m.x - spitze.x, dy = m.y - spitze.y;
      if (Math.abs(dx) + Math.abs(dy) > 0.2) { spitze.x += dx * nah; spitze.y += dy * nah; bewegt = true; }
      else spitze = m;
    }

    var anzahl = zeichne();
    if (fertigUmgeschaltet) melde(anzahl);
    if (!bewegt) { laeuft = false; return; }
    requestAnimationFrame(bild);
  }

  function wecke() {
    if (laeuft || !sichtbar || document.hidden) return;
    laeuft = true; zuletzt = 0;
    requestAnimationFrame(bild);
  }

  // Sichtbar heißt: mindestens ein Viertel der Zeichnung liegt im Fenster
  function imBild() {
    var r = svg.getBoundingClientRect();
    return r.height > 0 && Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) >= r.height * 0.25;
  }
  function pruefeSichtbar() {
    sichtbar = imBild();
    if (sichtbar) wecke(); else laeuft = false;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (eintraege) {
      sichtbar = eintraege[0].isIntersecting;
      if (sichtbar) wecke(); else laeuft = false;
    }, { threshold: 0.25 }).observe(svg);
  }
  // Rückfall: Der Beobachter meldet sich nicht in jeder Lage zuverlässig (Sprung per Anker,
  // Ende-Taste). Deshalb gleich einmal und beim Scrollen selbst nachsehen.
  var wartet = false;
  window.addEventListener("scroll", function () {
    if (wartet) return;
    wartet = true;
    setTimeout(function () { wartet = false; pruefeSichtbar(); }, 200);
  }, { passive: true });
  window.addEventListener("resize", pruefeSichtbar);
  document.addEventListener("visibilitychange", function () { if (document.hidden) laeuft = false; else wecke(); });
  sichtbar = imBild();

  /* ---------- Start ---------- */
  Array.prototype.forEach.call(wurzel.querySelectorAll("[data-raum-zeigen]"), function (e) { e.hidden = false; });
  var hinweis = wurzel.querySelector("[data-raum-hinweis]");
  if (hinweis && window.matchMedia && window.matchMedia("(hover: none)").matches) hinweis.textContent = hinweis.dataset.touch;
  wurzel.classList.add("raum--aktiv");
  zeigeWahl();
  zeichne();
  wecke();
})();
