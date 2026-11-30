/* Applied Robotics TU Berlin – kleine Helfer. Die Seite funktioniert auch ohne JavaScript. */
(function () {
  "use strict";
  var root = document.documentElement;

  /* ---------- Farbschema: Standard dunkel, umschaltbar auf hell ---------- */
  function farbschema() {
    var knopf = document.querySelector("[data-schema-knopf]");
    if (!knopf) return;
    function beschriften() {
      var hell = root.dataset.theme === "light";
      knopf.textContent = hell ? knopf.dataset.labelDunkel : knopf.dataset.labelHell;
      knopf.title = hell ? knopf.dataset.titelDunkel : knopf.dataset.titelHell;
    }
    knopf.hidden = false;
    beschriften();
    knopf.addEventListener("click", function () {
      var hell = root.dataset.theme !== "light";
      if (hell) root.dataset.theme = "light"; else delete root.dataset.theme;
      try { localStorage.setItem("farbschema", hell ? "hell" : "dunkel"); } catch (e) {}
      beschriften();
    });
  }

  /* ---------- Vergangene Termine ausblenden ---------- */
  function termine() {
    var heute = new Date();
    var heuteText = heute.getFullYear() + "-" + String(heute.getMonth() + 1).padStart(2, "0") + "-" + String(heute.getDate()).padStart(2, "0");

    document.querySelectorAll("[data-termine]").forEach(function (liste) {
      var nurNaechster = liste.hasAttribute("data-nur-naechster");
      var gezeigt = 0;
      liste.querySelectorAll("[data-termin]").forEach(function (termin) {
        var vorbei = termin.dataset.termin < heuteText;
        var verstecken = vorbei || (nurNaechster && gezeigt >= 1);
        termin.hidden = verstecken;
        if (!verstecken) gezeigt++;
      });
      if (gezeigt === 0) {
        liste.hidden = true;
        var leer = liste.parentNode.querySelector("[data-termine-leer]");
        if (leer) leer.hidden = false;
      }
    });
  }

  /* ---------- E-Mail-Adresse kopieren ---------- */
  function kopieren() {
    if (!navigator.clipboard) return;
    document.querySelectorAll("[data-kopieren]").forEach(function (knopf) {
      var original = knopf.textContent;
      var status = knopf.parentNode.querySelector("[data-kopieren-status]");
      knopf.hidden = false;
      knopf.addEventListener("click", function () {
        navigator.clipboard.writeText(knopf.dataset.kopieren).then(function () {
          knopf.textContent = knopf.dataset.labelKopiert;
          if (status) status.textContent = knopf.dataset.labelKopiert;
          setTimeout(function () { knopf.textContent = original; if (status) status.textContent = ""; }, 2000);
        }).catch(function () {
          // Zugriff verweigert: Adresse zum manuellen Kopieren markieren
          var adresse = knopf.parentNode.querySelector("span");
          if (adresse && window.getSelection) {
            var bereich = document.createRange();
            bereich.selectNodeContents(adresse);
            var auswahl = window.getSelection();
            auswahl.removeAllRanges();
            auswahl.addRange(bereich);
          }
        });
      });
    });
  }

  /* ---------- Countdown beim nächsten Termin ---------- */
  function countdown() {
    var heute = new Date(); heute.setHours(0, 0, 0, 0);
    document.querySelectorAll("[data-termin]").forEach(function (termin) {
      var feld = termin.querySelector("[data-countdown]");
      if (!feld || termin.hidden) return;
      var teile = termin.dataset.termin.split("-");
      var tag = new Date(Number(teile[0]), Number(teile[1]) - 1, Number(teile[2]));
      var tage = Math.round((tag - heute) / 86400000);
      if (tage < 0) return;
      feld.textContent = tage === 0 ? termin.dataset.heute : tage === 1 ? termin.dataset.morgen : termin.dataset.inTagen.replace("{n}", tage);
      feld.hidden = false;
    });
  }

  /* ---------- Zeichnungen einmal „aufbauen“, wenn sie ins Bild kommen ---------- */
  function zeichnen() {
    var ziele = document.querySelectorAll("[data-zeichnen]");
    if (!ziele.length || !("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var beobachter = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("ist-sichtbar");
        beobachter.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    var offen = [];
    ziele.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.85) return;     // schon sichtbar: nichts animieren
      el.classList.add("wird-gezeichnet");
      beobachter.observe(el);
      offen.push(el);
    });
    // Rückfall für Sprünge (Anker, Ende-Taste): beim Scrollen selbst nachsehen
    function pruefen() {
      offen = offen.filter(function (el) {
        if (el.classList.contains("ist-sichtbar")) return false;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) { el.classList.add("ist-sichtbar"); return false; }
        return true;
      });
      if (!offen.length) window.removeEventListener("scroll", spaeter);
    }
    var wartet = false;
    function spaeter() { if (wartet) return; wartet = true; setTimeout(function () { wartet = false; pruefen(); }, 250); }
    if (offen.length) window.addEventListener("scroll", spaeter, { passive: true });
  }

  /* ---------- Hinweis unter dem Roboterarm (Maus oder Finger) ---------- */
  function armHinweis() {
    var h = document.querySelector("[data-arm-hinweis]");
    if (!h || !document.querySelector("[data-arm]")) return;
    if (window.matchMedia && window.matchMedia("(hover: none)").matches) h.textContent = h.dataset.touch;
    h.hidden = false;
  }

  farbschema();
  termine();
  countdown();
  kopieren();
  zeichnen();
  armHinweis();
})();
