/* ==================================================================
   Roboterarm-Zeichnung (Startseite)
   Planare inverse Kinematik mit den Gliedlängen des SO-101 aus dem
   URDF-Modell. Der Arm setzt von selbst Figuren um; mit Maus oder
   Finger lässt sich die Greiferspitze führen, ein Klick greift oder
   setzt ab. Alle Maße in mm, z zeigt nach oben.
   ================================================================== */
(function () {
  "use strict";

  var svg = document.querySelector("[data-arm]");
  if (!svg || !svg.getScreenCTM) return;

  var ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Geometrie ---------- */
  var S = { x: 30.4, z: 119.0 };        // Schulterachse
  var L1 = 116.0, L2 = 135.0, L3 = 159.4;
  var NULL_1 = 76.0, NULL_2 = 2.2, NULL_3 = -2.8;   // Gliedwinkel in der Nullstellung des Modells
  var BRETT_Z = 8, GRIFF = 18;          // Brettoberkante, Greifhöhe über dem Brett
  var FELD_0 = 135, FELD = 30;          // Mitte von Feld 0, Feldbreite
  var ERREICHBAR = [0, 1, 2, 3, 4, 5];  // Felder, die der Arm bedient (die zwei hinteren liegen zu weit weg)
  var OFFEN = 10, ZU = 6;               // halbe Greiferöffnung
  var X0 = 140, Z0 = 350, M = 1.1;      // mm → Bildschirm

  function feldX(k) { return FELD_0 + k * FELD; }
  function grad(r) { return r * 180 / Math.PI; }
  function rad(g) { return g * Math.PI / 180; }

  var welt = svg.querySelector("[data-welt]");
  var glied1 = svg.querySelector('[data-glied="1"]');
  var glied2 = svg.querySelector('[data-glied="2"]');
  var glied3 = svg.querySelector('[data-glied="3"]');
  var backeOben = svg.querySelector('[data-backe="oben"]');
  var backeUnten = svg.querySelector('[data-backe="unten"]');
  var ziel = svg.querySelector("[data-ziel]");
  var massX = svg.querySelector("[data-mass-x]");
  var massXEnden = svg.querySelector("[data-mass-x-enden]");
  var massXText = svg.querySelector("[data-mass-x-text]");
  var massZ = svg.querySelector("[data-mass-z]");
  var anzeige = document.querySelectorAll("[data-arm-wert]");

  var figuren = Array.prototype.map.call(svg.querySelectorAll("[data-figur]"), function (el) {
    return { el: el, feld: Number(el.dataset.feld) };
  });

  /* ---------- Inverse Kinematik ---------- */
  // Liefert Gliedwinkel (absolut, Grad) für Spitze (x, z) und Greiferneigung phi,
  // oder null, wenn die Stellung nicht erreichbar ist oder an einen Anschlag stößt.
  function ik(x, z, phi) {
    var p = rad(phi);
    var wx = x - L3 * Math.cos(p), wz = z - L3 * Math.sin(p);
    var dx = wx - S.x, dz = wz - S.z;
    var r = Math.sqrt(dx * dx + dz * dz);
    if (r > L1 + L2 - 0.5 || r < Math.abs(L1 - L2) + 0.5) return null;
    var a1 = Math.atan2(dz, dx) + Math.acos((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r));
    var ex = S.x + L1 * Math.cos(a1), ez = S.z + L1 * Math.sin(a1);
    var a2 = Math.atan2(wz - ez, wx - ex);
    var g1 = grad(a1), g2 = grad(a2);
    // Anschläge des Modells (Grad, bezogen auf die Nullstellung)
    var schulter = g1 - NULL_1;
    var ellbogen = (g2 - g1) - (NULL_2 - NULL_1);
    var hand = (phi - g2) - (NULL_3 - NULL_2);
    if (Math.abs(schulter) > 100 || Math.abs(ellbogen) > 96 || Math.abs(hand) > 95) return null;
    if (ez < 20 || wz < 12) return null;             // nicht durch den Tisch
    if (ez > 290 || wz > 300) return null;           // im Bild bleiben
    if (g1 > 122) return null;                        // Oberarm nicht weit nach hinten kippen
    if (wx < 0 && wz < 150) return null;             // nicht durch den Sockel
    if (x < 70 && z < 150) return null;              // Greiferspitze nicht in Sockel und Schulterbock
    if (getragen && (x < 100 || x > 375) && z < 70) return null; // Figur nur über dem Brett absenken
    return { a1: g1, a2: g2, a3: phi, schulter: schulter, ellbogen: ellbogen, hand: hand };
  }

  // Greiferneigung als feste Funktion des Orts: senkrecht bis 200 mm, danach neigt
  // sich der Greifer gleichmäßig nach vorn. Weil die Neigung nur vom Ziel abhängt
  // (und nicht von der vorigen Stellung), bleibt die Bewegung stetig: kleine Wege
  // der Spitze ergeben kleine Wege in allen Gelenken.
  function neigungFuer(x) { return -90 + Math.max(0, x - 200) * 0.5; }
  function loese(x, z) {
    var bevorzugt = neigungFuer(x);
    var l = ik(x, z, bevorzugt);
    // Nur falls die Wunschneigung nicht geht: nächstgelegene mögliche Neigung suchen
    for (var d = 1; !l && d <= 80; d++) l = ik(x, z, bevorzugt + d) || ik(x, z, bevorzugt - d);
    return l;
  }

  /* ---------- Zustand ---------- */
  var spitze = { x: 165, z: BRETT_Z + GRIFF + 40 };
  var phi = -90;
  var greifer = OFFEN, greiferZiel = OFFEN;
  var getragen = null;                   // Figur im Greifer
  var loesung = loese(spitze.x, spitze.z);

  var zeiger = null;                     // Zeigerposition in mm
  var modus = "programm";                // "programm" | "folgen"
  var programm = [];
  var schritt = null;
  var letzteEingabe = 0;

  /* ---------- Zeichnen ---------- */
  var zahl = new Intl.NumberFormat(svg.dataset.lang === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 0 });
  function f(n) { return zahl.format(Math.round(n)).replace("-", "−"); }

  /* Geglättete Gelenkwinkel: Gezeichnet wird nicht die IK-Lösung selbst, sondern
     Winkel, die ihr mit begrenzter Geschwindigkeit folgen. So springt der Arm nie,
     auch wenn die Lösung wechselt (andere Greiferneigung, Rand des Arbeitsraums). */
  var glatt = loesung ? { a1: loesung.a1, a2: loesung.a2, a3: loesung.a3 } : null;
  var MAX_GRAD_PRO_S = 180;
  function winkelDiff(a, b) { return ((a - b + 540) % 360) - 180; }
  function glaette(dt) {
    if (!loesung) return;
    if (!glatt || ruhig) { glatt = { a1: loesung.a1, a2: loesung.a2, a3: loesung.a3 }; return; }
    var k = 1 - Math.pow(0.00002, dt / 1000);      // Zeitkonstante ca. 90 ms
    var max = MAX_GRAD_PRO_S * dt / 1000;
    ["a1", "a2", "a3"].forEach(function (w) {
      var d = winkelDiff(loesung[w], glatt[w]) * k;
      glatt[w] += Math.max(-max, Math.min(max, d));
    });
  }
  // Greiferspitze aus den geglätteten Winkeln (Vorwärtskinematik)
  function spitzeGlatt() {
    if (!glatt) return spitze;
    var r1 = rad(glatt.a1), r2 = rad(glatt.a2), r3 = rad(glatt.a3);
    return {
      x: S.x + L1 * Math.cos(r1) + L2 * Math.cos(r2) + L3 * Math.cos(r3),
      z: S.z + L1 * Math.sin(r1) + L2 * Math.sin(r2) + L3 * Math.sin(r3)
    };
  }

  function zeichne() {
    var sp = spitzeGlatt();
    if (glatt) {
      glied1.setAttribute("transform", "translate(30.4 119) rotate(" + glatt.a1.toFixed(2) + ")");
      glied2.setAttribute("transform", "translate(116 0) rotate(" + (glatt.a2 - glatt.a1).toFixed(2) + ")");
      glied3.setAttribute("transform", "translate(135 0) rotate(" + (glatt.a3 - glatt.a2).toFixed(2) + ")");
    }
    backeOben.setAttribute("transform", "translate(0 " + greifer.toFixed(2) + ")");
    backeUnten.setAttribute("transform", "translate(0 " + (-greifer).toFixed(2) + ")");

    figuren.forEach(function (fig) {
      var x, z;
      if (fig === getragen) { x = sp.x; z = sp.z - GRIFF; }
      else { x = feldX(fig.feld); z = BRETT_Z; }
      fig.el.setAttribute("transform", "translate(" + x.toFixed(2) + " " + z.toFixed(2) + ")");
    });

    var sx = X0 + sp.x * M, sz = Z0 - sp.z * M;
    if (massX) {
      massX.setAttribute("d", "M" + X0 + " 382H" + sx.toFixed(1));
      massXEnden.setAttribute("d", "M" + X0 + " 376V388M" + sx.toFixed(1) + " 376V388");
      massXText.setAttribute("x", ((X0 + sx) / 2).toFixed(1));
      massXText.textContent = "x " + f(sp.x);
      massZ.setAttribute("d", "M" + sx.toFixed(1) + " " + Z0 + "V" + sz.toFixed(1));
    }
    if (ziel) {
      var zeigen = !!zeiger;
      ziel.classList.toggle("ist-aktiv", !!zeigen);
      if (zeigen) ziel.setAttribute("transform", "translate(" + (X0 + zeiger.x * M).toFixed(1) + " " + (Z0 - zeiger.z * M).toFixed(1) + ")");
    }
    if (glatt) {
      anzeige.forEach(function (el) {
        var w = el.dataset.armWert;
        var v = w === "x" ? sp.x : w === "z" ? sp.z
          : w === "schulter" ? glatt.a1 - NULL_1
          : w === "ellbogen" ? (glatt.a2 - glatt.a1) - (NULL_2 - NULL_1)
          : (glatt.a3 - glatt.a2) - (NULL_3 - NULL_2);
        el.textContent = (w === "x" || w === "z") ? f(v) : f(v) + "°";
      });
    }
  }

  /* ---------- Bewegung ---------- */
  function setzeSpitze(x, z) {
    var l = loese(x, z);
    if (!l) {
      // Nicht erreichbar: so weit wie möglich in Richtung Ziel fahren, notfalls nur
      // waagerecht oder nur senkrecht (gleitet so an der Grenze des Arbeitsraums entlang)
      var wege = [[x, z], [x, spitze.z], [spitze.x, z]];
      for (var w = 0; w < wege.length && !l; w++) {
        var zx = wege[w][0], zz = wege[w][1], unten = 0, oben = 1, gut = null;
        for (var i = 0; i < 12; i++) {
          var mitte = (unten + oben) / 2;
          var probe = loese(spitze.x + (zx - spitze.x) * mitte, spitze.z + (zz - spitze.z) * mitte);
          if (probe) { unten = mitte; gut = probe; } else oben = mitte;
        }
        if (gut && unten > 0.002) {
          l = gut;
          x = spitze.x + (zx - spitze.x) * unten;
          z = spitze.z + (zz - spitze.z) * unten;
        }
      }
    }
    if (!l) return false;
    spitze.x = x; spitze.z = z; phi = l.a3; loesung = l;
    return true;
  }

  function weich(t) { return t * t * (3 - 2 * t); }

  function freieFelder() {
    return ERREICHBAR.filter(function (k) {
      return !figuren.some(function (fig) { return fig !== getragen && fig.feld === k; });
    });
  }

  function hebeHoehe() { return BRETT_Z + GRIFF + 52; }

  function aufnehmen(fig) {
    var x = feldX(fig.feld), unten = BRETT_Z + GRIFF;
    return [
      { art: "greifer", wert: OFFEN },
      { art: "fahre", x: x, z: hebeHoehe() },
      { art: "fahre", x: x, z: unten, dauer: 520 },
      { art: "greifer", wert: ZU, nimm: fig },
      { art: "warte", dauer: 220 },
      { art: "fahre", x: x, z: hebeHoehe(), dauer: 520 }
    ];
  }

  function absetzen(k) {
    var x = feldX(k), unten = BRETT_Z + GRIFF;
    return [
      { art: "fahre", x: x, z: hebeHoehe() },
      { art: "fahre", x: x, z: unten, dauer: 520 },
      { art: "greifer", wert: OFFEN, setze: k },
      { art: "warte", dauer: 220 },
      { art: "fahre", x: x, z: hebeHoehe(), dauer: 520 }
    ];
  }

  function naechsterZug() {
    if (getragen) { var f0 = freieFelder(); return absetzen(f0[Math.floor(Math.random() * f0.length)]); }
    var steine = figuren.filter(function (fig) { return ERREICHBAR.indexOf(fig.feld) >= 0; });
    var fig = steine[Math.floor(Math.random() * steine.length)];
    var frei = freieFelder().filter(function (k) { return Math.abs(k - fig.feld) >= 1; });
    var k = frei[Math.floor(Math.random() * frei.length)];
    return aufnehmen(fig).concat(absetzen(k), [{ art: "warte", dauer: 1400 }]);
  }

  function starteSchritt(s) {
    schritt = s;
    s.t = 0;
    if (s.art === "fahre") {
      s.vonX = spitze.x; s.vonZ = spitze.z;
      var weg = Math.hypot(s.x - s.vonX, s.z - s.vonZ);
      s.dauer = s.dauer || Math.max(380, Math.min(1300, weg * 5.5));
    } else if (s.art === "greifer") {
      greiferZiel = s.wert;
      s.dauer = 260;
      if (s.nimm) getragen = s.nimm;
      if (s.setze !== undefined && getragen) { getragen.feld = s.setze; getragen = null; }
    }
  }

  function programmSchritt(dt) {
    if (!schritt) {
      if (!programm.length) {
        if (modus === "programm" && !ruhig) programm = naechsterZug();
        else return;
      }
      var naechster = programm.shift();
      if (naechster.art === "ende") {
        // Klick-Programm fertig: kurz warten, dann übernimmt wieder die Maus oder das Programm
        klickProgramm = false; modus = "folgen"; letzteEingabe = performance.now();
        return;
      }
      starteSchritt(naechster);
    }
    schritt.t += dt;
    var t = Math.min(1, schritt.t / schritt.dauer);
    if (schritt.art === "fahre") {
      var w = weich(t);
      setzeSpitze(schritt.vonX + (schritt.x - schritt.vonX) * w, schritt.vonZ + (schritt.z - schritt.vonZ) * w);
    }
    if (t >= 1) schritt = null;
  }

  /* ---------- Eingabe ---------- */
  var punkt = svg.createSVGPoint();
  function inMm(e) {
    var ctm = welt.getScreenCTM();
    if (!ctm) return null;
    punkt.x = e.clientX; punkt.y = e.clientY;
    var p = punkt.matrixTransform(ctm.inverse());
    // Mit Figur im Greifer über den anderen Figuren bleiben (Figurhöhe 34 mm)
    var zMin = getragen ? BRETT_Z + 34 + GRIFF + 4 : BRETT_Z + GRIFF - 4;
    return { x: Math.max(-60, Math.min(420, p.x)), z: Math.max(zMin, Math.min(320, p.y)) };
  }

  var klickProgramm = false;
  // Maus/Finger nur, wenn in _config.yml arm_interaktiv: true gesetzt ist
  if (svg.hasAttribute("data-interaktiv")) {
  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    zeiger = inMm(e);
    letzteEingabe = performance.now();
    if (!klickProgramm) { modus = "folgen"; programm = []; schritt = null; }
    wecke();
  });
  svg.addEventListener("pointerleave", function () {
    zeiger = null;
    letzteEingabe = performance.now();
  });
  svg.addEventListener("pointerdown", function (e) {
    var p = inMm(e);
    if (!p) return;
    zeiger = e.pointerType === "touch" ? null : p;
    letzteEingabe = performance.now();
    if (klickProgramm) return;
    var plan = null;
    if (!getragen) {
      var nah = null, abstand = 22;
      figuren.forEach(function (fig) {
        var d = Math.abs(feldX(fig.feld) - p.x);
        if (ERREICHBAR.indexOf(fig.feld) >= 0 && d < abstand) { abstand = d; nah = fig; }
      });
      if (nah) plan = aufnehmen(nah);
    } else {
      var frei = freieFelder(), k = null, bester = Infinity;
      frei.forEach(function (f) { var d = Math.abs(feldX(f) - p.x); if (d < bester) { bester = d; k = f; } });
      if (k !== null && bester < 40) plan = absetzen(k);
    }
    if (plan) {
      klickProgramm = true;
      modus = "programm";
      schritt = null;
      programm = plan.concat([{ art: "ende" }]);
      wecke();
    }
  });
  }

  /* ---------- Schleife ---------- */
  var laeuft = false, sichtbar = true, zuletzt = 0;

  function bild(jetzt) {
    if (!laeuft) return;
    var dt = Math.min(50, jetzt - (zuletzt || jetzt));
    zuletzt = jetzt;

    if (modus === "folgen" && zeiger && !klickProgramm) {
      if (getragen) zeiger.z = Math.max(zeiger.z, BRETT_Z + 34 + GRIFF + 4);
      var k = ruhig ? 1 : 1 - Math.pow(0.0015, dt / 1000);
      setzeSpitze(spitze.x + (zeiger.x - spitze.x) * k, spitze.z + (zeiger.z - spitze.z) * k);
    } else if (modus === "folgen" && !zeiger && jetzt - letzteEingabe > (getragen ? 5000 : 2500)) {
      // Nach einer Pause übernimmt das Programm wieder; getragene Figur zuerst absetzen
      modus = "programm";
      programm = [];
      if (getragen) {
        var frei = freieFelder();
        programm = absetzen(frei[Math.floor(Math.random() * frei.length)]);
      }
    } else {
      programmSchritt(dt);
    }

    var g = ruhig ? 1 : 1 - Math.pow(0.0005, dt / 1000);
    greifer += (greiferZiel - greifer) * g;
    glaette(dt);

    zeichne();

    var ruht = ruhig && !schritt && !programm.length && Math.abs(greiferZiel - greifer) < 0.05;
    if (ruht && modus !== "folgen") { laeuft = false; return; }
    requestAnimationFrame(bild);
  }

  function wecke() {
    if (laeuft || !sichtbar || document.hidden) return;
    laeuft = true; zuletzt = 0;
    requestAnimationFrame(bild);
  }
  function schlafe() { laeuft = false; }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (eintraege) {
      sichtbar = eintraege[0].isIntersecting;
      if (sichtbar) wecke(); else schlafe();
    }).observe(svg);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) schlafe(); else wecke(); });

  if (svg.hasAttribute("data-interaktiv")) svg.classList.add("arm--aktiv");
  zeichne();
  wecke();
})();
