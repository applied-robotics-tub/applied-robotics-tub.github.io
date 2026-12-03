/* ==================================================================
   3D-Roboterarm: Bühne der Startseite und Labor (/labor/arm-3d/)
   Modell: SO-101 aus TheRobotStudio/SO-ARM100 (Apache 2.0), vereinfacht.
   Die GLB enthält den Gelenkbaum des URDF: Knoten „gelenk__<name>“ drehen
   um ihre lokale z-Achse. Gerechnet wird im URDF-System (Meter, z oben,
   x nach vorn); die ganze Welt ist dafür um -90° um x gedreht.

   Aufbau:  buehne.js     Renderer, Licht, Boden, Brett
            figuren.js    Schachfiguren
            kinematik.js  Vorwärts- und inverse Kinematik, Bahnen
   Bauen: im Ordner werkzeuge/arm3d „npm run bauen“.

   Im HTML:  data-arm3d="buehne"  große Fassung ohne Zoom, Bild richtet sich
                                  am Element mit data-arm3d-anker aus
             data-arm3d           Labor: mit Zoom und Stilknöpfen
   ================================================================== */
import {
  PerspectiveCamera, Color, Mesh, MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, LineSegments,
  EdgesGeometry, Vector3, Matrix4, TOUCH
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { baueBuehne, seitenfarben, webglMoeglich, feldMitte, ablage, ACHSE, OBEN, TISCH } from "./buehne.js";
import { figurGeometrien, radiusBei, hoehe } from "./figuren.js";
import { kinematik, bahn, bahnPunkt, ruckarm, GELENKE } from "./kinematik.js";

const box = document.querySelector("[data-arm3d]");
if (box && !box.dataset.arm3dLaeuft) { box.dataset.arm3dLaeuft = "1"; start(box); }

function start(box) {
  if (!webglMoeglich()) return;                       // 2D-Zeichnung bleibt stehen
  const gross = box.dataset.arm3d === "buehne";
  const ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const klein = Math.min(window.innerWidth, window.innerHeight) < 600;
  const F = seitenfarben();
  const finde = s => box.querySelector(s), alle = s => Array.from(box.querySelectorAll(s));

  /* ---------- Bühne ---------- */
  const flaeche = finde("[data-arm3d-flaeche]");
  const anker = finde("[data-arm3d-anker]") || flaeche;
  const { renderer, szene, welt, marken, fuehrung } = baueBuehne(F, klein);
  const kamera = new PerspectiveCamera(30, 16 / 10, 0.01, 10);

  /* ---------- Figuren ---------- */
  // Ein voller Satz von 32 Figuren. Jedes Mattbild benutzt davon, was seine Stellung braucht,
  // der Rest bleibt unsichtbar.
  const figurGeo = figurGeometrien();
  const weissMat = new MeshStandardMaterial({ color: new Color(0xd9d6cb), roughness: 0.42, envMapIntensity: 0.8 });
  const schwarzMat = new MeshStandardMaterial({ color: new Color(0x1e1d1b), roughness: 0.34, envMapIntensity: 1.1 });
  const satz = [];
  for (const weiss of [true, false]) for (const typ of "kqrrbbnnpppppppp") {
    const m = new Mesh(figurGeo[typ], weiss ? weissMat : schwarzMat);
    m.userData = { typ, weiss, hoehe: hoehe(typ) };
    // Springer stehen quer und schauen zur Kamera: So zeigen sie ihr Profil, und der Greifer
    // fasst sie an den flachen Seiten
    if (typ === "n") m.rotation.z = -Math.PI / 2;
    m.castShadow = true; m.receiveShadow = true; m.visible = false;
    welt.add(m); satz.push(m);
  }
  const figuren = {};                                // Feld oder Ablageplatz („x0“ …) -> Mesh
  let aktive = [];                                   // die Figuren der laufenden Stellung
  const platzOrt = platz => platz[0] === "x" ? ablage(Number(platz.slice(1))) : feldMitte(platz);
  // Stellung aufbauen (Figurenteil einer FEN)
  function stelleAuf(fen) {
    for (const platz of Object.keys(figuren)) delete figuren[platz];
    const frei = satz.slice(); aktive = [];
    satz.forEach(m => { m.visible = false; m.scale.setScalar(1); });
    fen.split("/").forEach((zeile, i) => {
      let linie = 0;
      for (const z of zeile) {
        if (z >= "1" && z <= "8") { linie += Number(z); continue; }
        const typ = z.toLowerCase(), weiss = z !== typ, feld = "abcdefgh"[linie++] + (8 - i);
        const m = frei.splice(frei.findIndex(f => f.userData.typ === typ && f.userData.weiss === weiss), 1)[0];
        m.position.copy(feldMitte(feld)); m.visible = true;
        figuren[feld] = m; aktive.push(m);
      }
    });
  }

  /* ---------- Zustand Arm ---------- */
  const knoten = {};
  let tcp = null, kin = null, q = [0, 0, 0, 0], qGlatt = [0, 0, 0, 0], greifer = 0.6, greiferZiel = 0.6;
  // Der TCP des Modells liegt an der Innenseite der festen Backe. Gegriffen wird mit einem
  // Punkt daneben: um den Figurradius Richtung bewegliche Backe (-x im TCP-System) und
  // 11 mm hinter der Spitze, wo die Backen flach aufliegen.
  const GREIF_Z = -0.011;
  const greifPunkt = new Vector3(-0.005, 0, GREIF_Z);
  let spaltTabelle = [];                         // [Greiferwinkel, Backenabstand] gemessen am Modell
  function winkelFuerSpalt(spalt) {
    const t = spaltTabelle;
    if (!t.length) return 0.3;
    if (spalt <= t[0][1]) return t[0][0];
    for (let i = 1; i < t.length; i++) if (spalt <= t[i][1]) {
      const [w0, s0] = t[i - 1], [w1, s1] = t[i];
      return w0 + (w1 - w0) * (spalt - s0) / (s1 - s0);
    }
    return t[t.length - 1][0];
  }

  /* ---------- Zugfolge ---------- */
  // Sechs Mattbilder im Wechsel: vier bekannte Kurzpartien ab der Grundstellung, dann zwei
  // Stellungen, in denen der König hinter den eigenen Figuren feststeht.
  // Nur einfache Züge und Schlagzüge, höchstens vier geschlagene Figuren (Platz der Ablage).
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
  const Z = (text) => text.split(" ").map(t => {
    const m = /^([a-h][1-8])(x?)([a-h][1-8])([+#]?)$/.exec(t);
    const z = { von: m[1], nach: m[3] };
    if (m[2]) z.schlaegt = true;
    if (m[4]) z.zeichen = m[4];
    return z;
  });
  const SZENEN = [
    // Narrenmatt: die kürzeste mögliche Partie, 1. f3 e5 2. g4 Dh4#
    { stellung: START, weissZieht: true, zuege: Z("f2f3 e7e5 g2g4 d8h4#") },
    // Schäfermatt: 1. e4 e5 2. Lc4 Sc6 3. Dh5 Sf6 4. Dxf7#
    { stellung: START, weissZieht: true, zuege: Z("e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5xf7#") },
    // Seekadettenmatt: 1. e4 e5 2. Sf3 d6 3. Lc4 Lg4 4. Sc3 g6 5. Sxe5 Lxd1 6. Lxf7+ Ke7 7. Sd5#
    { stellung: START, weissZieht: true,
      zuege: Z("e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6 f3xe5 g4xd1 c4xf7+ e8e7 c3d5#") },
    // Blackburne-Shilling-Gambit: 1. e4 e5 2. Sf3 Sc6 3. Lc4 Sd4 4. Sxe5 Dg5 5. Sxf7 Dxg2
    // 6. Tf1 Dxe4+ 7. Le2 Sf3#
    { stellung: START, weissZieht: true,
      zuege: Z("e2e4 e7e5 g1f3 b8c6 f1c4 c6d4 f3xe5 d8g5 e5xf7 g5xg2 h1f1 g2xe4+ c4e2 d4f3#") },
    // Grundreihenmatt: Weiß holt sich einen Bauern und gibt die Grundreihe frei, 1. Txd7 Te1#
    { stellung: "4r1k1/3p1ppp/8/8/8/8/P4PPP/3R2K1", weissZieht: true,
      zuege: [{ von: "d1", nach: "d7", schlaegt: true }, { von: "e8", nach: "e1", zeichen: "#" }] },
    // Ersticktes Matt: Damenopfer, dann setzt der Springer matt, 1. … Dg1+ 2. Txg1 Sf2#
    { stellung: "6k1/p4ppp/8/2q5/Q7/7n/PP4PP/5R1K", weissZieht: false,
      zuege: [{ von: "c5", nach: "g1", zeichen: "+" }, { von: "f1", nach: "g1", schlaegt: true }, { von: "h3", nach: "f2", zeichen: "#" }] }
  ];
  const NAMEN = (box.dataset.szenen || "Narrenmatt|Grundreihenmatt|Ersticktes Matt").split("|");
  const BUCHSTABEN = box.dataset.figuren || "KDTLS";   // König, Dame, Turm, Läufer, Springer
  let mattNr = 0, mattbild = SZENEN[0], zugNr = 0, geschlagen = 0;
  const SICHER = OBEN + 0.075;                     // Fahrhöhe der Startstellung
  const RUHE = new Vector3(ACHSE.x + 0.15, 0, SICHER);
  const RUND = 0.02;                               // Radius, mit dem die Ecken der Bahn ausgerundet werden
  let plan = [{ art: "warte", dauer: 1300 }], schritt = null, getragen = null, abheben = null;   // erst die Stellung zeigen
  const spitze = new Vector3();

  function zugText(nr, z) {
    const typ = figuren[z.von].userData.typ, i = "kqrbn".indexOf(typ);
    const figur = i < 0 ? (z.schlaegt ? z.von[0] : "") : BUCHSTABEN[i];
    const halb = nr + (mattbild.weissZieht ? 0 : 1);  // Halbzug, gezählt ab dem ersten weißen Zug
    return (1 + (halb >> 1)) + (halb % 2 ? ". … " : ". ") + figur + (z.schlaegt ? "x" : "") + z.nach + (z.zeichen || "");
  }

  // Eine Figur von einem Platz zum anderen tragen: anfahren, greifen, hinüber, absetzen.
  // Der Arm fährt jeden Weg in einem Zug, mit runden Ecken.
  function trage(von, nach) {
    const fig = figuren[von];
    const griffHoehe = fig.userData.hoehe * 0.62;
    const radius = radiusBei(fig.userData.typ, griffHoehe * 1000);
    const zu = winkelFuerSpalt(2 * radius - 0.0006);          // leicht gedrückt
    const auf = winkelFuerSpalt(2 * radius + 0.014);
    const a = platzOrt(von), b = platzOrt(nach);
    const a0 = new Vector3(a.x, a.y, a.z + griffHoehe), b0 = new Vector3(b.x, b.y, b.z + griffHoehe);
    const wunsch = OBEN + griffHoehe + 0.046;    // getragene Figur schwebt über den höchsten Figuren (41 mm)
    // Über weit entfernten Feldern schafft der Arm die volle Höhe nicht: dort so hoch wie möglich
    const hoch = Math.max(a0.z, b0.z, Math.min(hoeheFuer(a, a0.z, wunsch), hoeheFuer(b, b0.z, wunsch)));
    const a1 = new Vector3(a.x, a.y, hoch), b1 = new Vector3(b.x, b.y, hoch);
    return [
      { art: "greifpunkt", x: -radius },
      { art: "greifer", wert: auf, dauer: 0 },
      { art: "bahn", punkte: [a1, a0], heben: true },
      { art: "greifer", wert: zu, nimm: von },
      { art: "warte", dauer: 140 },
      { art: "bahn", punkte: [a1, b1, b0] },
      { art: "greifer", wert: auf, setze: nach },
      { art: "warte", dauer: 280 },
      { art: "merke", hoehe: hoch }
    ];
  }

  function naechsterZug() {
    const zuege = mattbild.zuege;
    if (zugNr >= zuege.length) {
      // Matt: Arm zurück in die Ruhestellung, Stellung stehen lassen, dann das nächste Mattbild aufbauen
      zugNr = 0;
      return [
        { art: "matt", feld: zuege[zuege.length - 1].nach },
        { art: "bahn", punkte: [RUHE.clone()], heben: true },
        { art: "merke", hoehe: null },
        { art: "warte", dauer: 3600 },
        { art: "aufbau", dauer: 1100 },
        { art: "warte", dauer: 1300 }
      ];
    }
    const nr = zugNr++, z = zuege[nr];
    const schritte = [{ art: "markiere", von: z.von, nach: z.nach, text: zugText(nr, z) }];
    // Beim Schlagen kommt zuerst die geschlagene Figur vom Brett
    if (z.schlaegt) schritte.push(...trage(z.nach, "x" + geschlagen++));
    return schritte.concat(trage(z.von, z.nach));
  }

  // Höchster erreichbarer Punkt über einem Feld zwischen „unten“ und „oben“ (Bisektion, gemerkt)
  const hoehen = new Map();
  function hoeheFuer(p, unten, oben) {
    const schluessel = p.x.toFixed(4) + "," + p.y.toFixed(4) + "," + oben.toFixed(4);
    if (hoehen.has(schluessel)) return hoehen.get(schluessel);
    const ziel = new Vector3(p.x, p.y, oben);
    let lo = unten, hi = oben;
    if (kin.ik(ziel, q, 40).fehler < 0.0015) lo = oben;
    else for (let i = 0; i < 7; i++) {
      const mitte = (lo + hi) / 2; ziel.z = mitte;
      if (kin.ik(ziel, q, 40).fehler < 0.0015) lo = mitte; else hi = mitte;
    }
    hoehen.set(schluessel, lo);
    return lo;
  }

  const anzeigeZug = finde("[data-arm3d-zug]");
  // Kopfzeile: Name des Mattbilds, dahinter der laufende Zug
  const zeigeZug = text => { if (anzeigeZug) anzeigeZug.textContent = NAMEN[mattNr] + (text ? " · " + text : ""); };
  function zeigeSzene(nr) {
    mattNr = nr; mattbild = SZENEN[nr]; zugNr = 0; geschlagen = 0;
    stelleAuf(mattbild.stellung);
    marken.forEach(m => { m.visible = false; });
    zeigeZug("");
  }
  zeigeSzene(Math.floor(Math.random() * SZENEN.length));   // jeder Besuch beginnt mit einem anderen, danach reihum
  const vorher = new Vector3(), nachher = new Vector3();
  function starteSchritt(s) {
    schritt = s; s.t = 0;
    if (s.art === "bahn") {
      const punkte = [spitze.clone()];
      if (s.heben && abheben !== null) punkte.push(new Vector3(spitze.x, spitze.y, abheben));
      s.bahn = bahn(punkte.concat(s.punkte), RUND);
      s.dauer = Math.max(650, Math.min(2600, s.bahn.laenge * 7600));
    } else if (s.art === "greifer") {
      greiferZiel = s.wert; if (s.dauer === undefined) s.dauer = 350;
      if (s.nimm) { getragen = figuren[s.nimm]; getragen.userData.griff = spitze.z - getragen.position.z; delete figuren[s.nimm]; }
      if (s.setze && getragen) { getragen.position.copy(platzOrt(s.setze)); figuren[s.setze] = getragen; getragen = null; }
    } else if (s.art === "greifpunkt") {
      // Zielpunkt wechselt: Spitze so umrechnen, dass der Arm dabei nicht springt
      s.dauer = 0;
      kin.fk(q, vorher); greifPunkt.x = s.x; kin.fk(q, nachher);
      spitze.add(nachher.sub(vorher));
    } else if (s.art === "markiere") {
      s.dauer = 0;
      [s.von, s.nach].forEach((f, i) => { marken[i].position.copy(feldMitte(f)).setZ(OBEN + 0.0003); marken[i].visible = true; });
      zeigeZug(s.text);
    } else if (s.art === "matt") {
      // Mattsetzende Figur und eingebauter König markieren
      s.dauer = 0;
      const sieger = figuren[s.feld].userData.weiss;
      const koenig = Object.keys(figuren).find(f => figuren[f].userData.typ === "k" && figuren[f].userData.weiss !== sieger);
      [s.feld, koenig].forEach((f, i) => marken[i].position.copy(feldMitte(f)).setZ(OBEN + 0.0003));
    } else if (s.art === "aufbau") {
      s.gestellt = false;                          // Figuren tauchen ab, das nächste Mattbild taucht auf
    } else if (s.art === "merke") {
      s.dauer = 0; abheben = s.hoehe;
    }
  }
  function programm(dt) {
    // Schritte ohne Dauer sofort abarbeiten, damit die Bewegung nicht stockt
    for (let n = 0; n < 8; n++) {
      if (!schritt) { if (!plan.length) plan = naechsterZug(); starteSchritt(plan.shift()); }
      if (schritt.dauer) break;
      schritt = null;
    }
    if (!schritt) return;
    schritt.t += dt;
    const t = Math.min(1, schritt.t / schritt.dauer);
    if (schritt.art === "bahn") bahnPunkt(schritt.bahn, ruckarm(t), spitze);
    if (schritt.art === "aufbau") {
      if (t >= 0.5 && !schritt.gestellt) { schritt.gestellt = true; zeigeSzene((mattNr + 1) % SZENEN.length); }
      const mass = Math.max(0.001, t < 0.5 ? 1 - ruckarm(t * 2) : ruckarm(t * 2 - 1));
      aktive.forEach(m => m.scale.setScalar(mass));
    }
    if (t >= 1) schritt = null;
  }

  /* ---------- Anzeige ---------- */
  const werte = alle("[data-arm3d-wert]");
  const zahl = new Intl.NumberFormat(document.documentElement.lang === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 0 });
  const f = n => zahl.format(Math.round(n) || 0).replace("-", "−");   // „|| 0“: kein „−0“
  const gradText = ["", "", "", ""];
  const ort = new Vector3();
  function zeigeWerte() {
    for (let i = 0; i < 4; i++) gradText[i] = f(qGlatt[i] * 180 / Math.PI) + "°";
    if (!werte.length) return;
    kin.tcpNachWelt(greifPunkt, ort);
    werte.forEach(el => {
      const w = el.dataset.arm3dWert;
      const text = w === "x" ? f((ort.x - ACHSE.x) * 1000) : w === "z" ? f((ort.z - TISCH) * 1000) : gradText[Number(w)];
      if (el.textContent !== text) el.textContent = text;
    });
  }

  /* ---------- Darstellung ---------- */
  // „matt“ ist die helle Fassung der Bühne, „studio“ die dunkle (Druck wie PETG-CF, feine
  // helle Kanten). „kontur“ und „linien“ sind die Zeichnungsvarianten aus dem Labor.
  const armTeile = [];
  const STIL_KNOEPFE = alle("[data-arm3d-stil]");
  const MAT = {
    druck: new MeshStandardMaterial({ color: new Color(0x1c1c1b), roughness: 0.56, envMapIntensity: 1.15 }),
    servo: new MeshStandardMaterial({ color: new Color(0x0b0b0b), roughness: 0.36, envMapIntensity: 1.2 }),
    teilMatt: new MeshStandardMaterial({ color: new Color(0xd9d6cb), roughness: 0.62 }),
    servoMatt: new MeshStandardMaterial({ color: new Color(0x1a1a19), roughness: 0.42 }),
    teilDunkel: new MeshStandardMaterial({ color: new Color(0x2c2b27), roughness: 0.9, envMapIntensity: 0.3 }),
    servoDunkel: new MeshStandardMaterial({ color: new Color(0x171613), roughness: 0.9, envMapIntensity: 0.3 }),
    leer: new MeshBasicMaterial({ color: F.grund, toneMapped: false }),
    kante: new LineBasicMaterial({ color: F.text, toneMapped: false }),
    kanteLeise: new LineBasicMaterial({ color: F.leise, toneMapped: false }),
    kanteFein: new LineBasicMaterial({ color: F.text, toneMapped: false, transparent: true, opacity: 0.3 })
  };
  // Flächen leicht nach hinten versetzen, damit die Kantenlinien nicht flimmern
  [MAT.druck, MAT.servo, MAT.teilDunkel, MAT.servoDunkel, MAT.leer].forEach(m => { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; });
  let stil = "";
  function setzeStil(neu) {
    stil = neu;
    armTeile.forEach(({ mesh, servo, kanten }) => {
      if (stil === "matt") { mesh.material = servo ? MAT.servoMatt : MAT.teilMatt; kanten.visible = false; }
      else if (stil === "kontur") { mesh.material = servo ? MAT.servoDunkel : MAT.teilDunkel; kanten.visible = true; kanten.material = servo ? MAT.kanteLeise : MAT.kante; }
      else if (stil === "linien") { mesh.material = MAT.leer; kanten.visible = true; kanten.material = MAT.kante; }
      else { mesh.material = servo ? MAT.servo : MAT.druck; kanten.visible = true; kanten.material = MAT.kanteFein; }
      mesh.castShadow = stil !== "linien";
    });
    STIL_KNOEPFE.forEach(k => k.setAttribute("aria-pressed", String(k.dataset.arm3dStil === stil)));
    zeichneEinmal();
  }

  /* ---------- Kamera ---------- */
  const steuerung = new OrbitControls(kamera, renderer.domElement);
  const BLICK = gross ? new Vector3(0.14, 0.125, 0.0) : new Vector3(0.15, 0.12, 0.0);   // Bildmitte (Three-Koordinaten: y oben)
  const STAND = gross ? new Vector3(0.66, 0.33, 0.52) : new Vector3(0.66, 0.42, 0.56);
  steuerung.target.copy(BLICK);
  kamera.position.copy(STAND);
  steuerung.enablePan = false;
  steuerung.enableZoom = !gross;                   // auf der Startseite gehört das Mausrad dem Scrollen
  steuerung.enableDamping = true;
  steuerung.minDistance = 0.35; steuerung.maxDistance = 1.2;
  steuerung.minPolarAngle = 0.25; steuerung.maxPolarAngle = 1.42;
  steuerung.touches = { ONE: null, TWO: TOUCH.DOLLY_ROTATE };   // ein Finger scrollt die Seite
  steuerung.update();
  steuerung.addEventListener("change", zeichneEinmal);
  // Langsames Pendeln um die Hochachse, solange niemand die Ansicht führt
  let pendel = 0, gefuehrt = false, pendelAb = 0;
  steuerung.addEventListener("start", () => { gefuehrt = true; });
  steuerung.addEventListener("end", () => { gefuehrt = false; pendelAb = performance.now() + 3500; });

  let breite = 0, hoch = 0, anfahrt = ruhig ? 1 : 0;
  function groesse() {
    const b = flaeche.clientWidth, h = flaeche.clientHeight;
    if (!b || !h) return;
    breite = b; hoch = h;
    // Bildpunkte begrenzen, damit große Bildschirme nicht ruckeln
    renderer.setPixelRatio(sparsam ? 1 : Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3.4e6 / (b * h))));
    renderer.setSize(b, h, false);
    kamera.aspect = b / h;
    if (gross) {
      // Das Bild am Rahmen der Zeichnung ausrichten: Die Fläche ist größer als der Rahmen,
      // der Arm soll aber im Rahmen stehen und ihn füllen
      const fr = flaeche.getBoundingClientRect(), ar = anker.getBoundingClientRect();
      const mx = ar.left + ar.width * 0.45 - fr.left, my = ar.top + ar.height * 0.42 - fr.top;
      kamera.setViewOffset(b, h, b / 2 - mx, h / 2 - my, b, h);
      kamera.zoom = Math.min(ar.height * 1.16, ar.width * 1.03) / h;
    }
    kamera.updateProjectionMatrix();
    zeichneEinmal();
  }

  /* ---------- Schleife ---------- */
  let laeuft = false, sichtbar = true, zuletzt = 0, angefordert = false, abspielen = !ruhig, bereit = false;
  let gemessen = 0, langsam = 0, sparsam = false;   // Bildrate der ersten Sekunden: schwache Geräte bekommen ein leichteres Bild
  const tmp = new Vector3();
  function stelle() {
    for (let i = 0; i < 4; i++) knoten[GELENKE[i]].rotation.z = qGlatt[i];
    if (knoten.gripper) knoten.gripper.rotation.z = greifer;
    if (getragen) {
      kin.tcpNachWelt(greifPunkt, tmp);
      getragen.position.set(tmp.x, tmp.y, tmp.z - getragen.userData.griff);
    }
    zeigeWerte();
  }
  function male() {
    steuerung.update();
    renderer.render(szene, kamera);
  }
  function zeichneEinmal() {
    if (angefordert || laeuft || !bereit) return;
    angefordert = true;
    requestAnimationFrame(() => { angefordert = false; male(); });
  }
  function bild(jetzt) {
    if (!laeuft) return;
    const roh = jetzt - (zuletzt || jetzt), dt = Math.min(50, roh); zuletzt = jetzt;
    if (!sparsam && gemessen < 150 && roh > 0) {
      // Grenze 38 ms: Ein Browser im Energiesparmodus zeichnet nur 30 Bilder pro Sekunde (33 ms),
      // das ist kein schwaches Gerät und behält das volle Bild
      gemessen++; if (roh > 38) langsam++;
      if (gemessen === 150 && langsam > 75) {       // mehr als die Hälfte der Bilder unter 26 pro Sekunde
        sparsam = true; fuehrung.castShadow = false; groesse();
      }
    }
    if (abspielen) programm(dt);
    q = kin.ik(spitze, q, 6).q;
    // Glätten mit Tempolimit (wie bei der 2D-Zeichnung)
    const k = 1 - Math.pow(0.00002, dt / 1000), max = 3.2 * dt / 1000;
    for (let i = 0; i < 4; i++) qGlatt[i] += Math.max(-max, Math.min(max, (q[i] - qGlatt[i]) * k));
    greifer += (greiferZiel - greifer) * (1 - Math.pow(0.0005, dt / 1000));
    stelle();
    if (!ruhig) {
      if (anfahrt < 1) {                            // Kamera fährt beim Start einmal heran
        anfahrt = Math.min(1, anfahrt + dt / 1800);
        const weg = 1 + 0.22 * Math.pow(1 - anfahrt, 3);
        kamera.position.copy(steuerung.target).addScaledVector(tmp.copy(STAND).sub(BLICK), weg);
      } else if (!gefuehrt && jetzt > pendelAb) {
        pendel += dt / 1000 * (2 * Math.PI / 46);
        steuerung.autoRotate = true; steuerung.autoRotateSpeed = 0.36 * Math.cos(pendel);
      } else steuerung.autoRotate = false;
    }
    steuerung.update(dt / 1000);
    renderer.render(szene, kamera);
    requestAnimationFrame(bild);
  }
  function wecke() { if (laeuft || !sichtbar || document.hidden || !abspielen || !bereit) return; laeuft = true; zuletzt = 0; requestAnimationFrame(bild); }
  function schlafe() { laeuft = false; steuerung.autoRotate = false; }

  // Backenabstand je Greiferwinkel aus den Modellpunkten: feste Backe liegt bei x ≥ 0
  // im TCP-System, gemessen wird die Innenkante der beweglichen Backe im Greifbereich.
  function messeSpalt(arm) {
    let backe = null;
    arm.traverse(o => { if (o.isMesh && o.parent && /moving_jaw/.test(o.parent.name)) backe = o; });
    if (!backe || !knoten.gripper) return [];
    const tabelle = [], v = new Vector3(), inv = new Matrix4(), pos = backe.geometry.attributes.position;
    for (let w = -0.17; w <= 1.0001; w += 0.05) {
      knoten.gripper.rotation.z = w;
      welt.updateMatrixWorld(true);
      inv.copy(tcp.matrixWorld).invert();
      let innen = -1;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(backe.matrixWorld).applyMatrix4(inv);
        if (v.z > GREIF_Z - 0.006 && v.z < GREIF_Z + 0.006 && Math.abs(v.y) < 0.006) innen = Math.max(innen, v.x);
      }
      if (innen > -1) tabelle.push([w, Math.max(0, -innen)]);
    }
    tabelle.sort((a, b) => a[1] - b[1]);
    return tabelle;
  }

  /* ---------- Laden ---------- */
  new GLTFLoader().load(box.dataset.modell, (gltf) => {
    const arm = gltf.scene;
    const glatt = new Map();                        // Geometrien werden von mehreren Servos geteilt
    arm.traverse(o => {
      const m = o.name.match(/^gelenk__(.+)$/);
      if (m) knoten[m[1]] = o;
      if (o.name === "link__gripper_frame_link") tcp = o;
      if (o.isMesh) {
        const servo = o.material.color && o.material.color.r < 0.2;
        if (!glatt.has(o.geometry)) {
          // Kanten aus dem Original, dann Normalen neu: ebene Flächen eben, Rundungen glatt
          glatt.set(o.geometry, { kanten: new EdgesGeometry(o.geometry, 32), flaechen: toCreasedNormals(o.geometry, 0.62) });
        }
        const g = glatt.get(o.geometry);
        o.geometry = g.flaechen;
        o.castShadow = true; o.receiveShadow = true;
        const kanten = new LineSegments(g.kanten, MAT.kante);
        kanten.visible = false; o.add(kanten);
        armTeile.push({ mesh: o, servo, kanten });
      }
    });
    if (!tcp || GELENKE.some(g => !knoten[g])) return;     // Modell unvollständig: 2D bleibt
    welt.add(arm);
    welt.updateMatrixWorld(true);
    kin = kinematik(welt, knoten, tcp, greifPunkt);
    spaltTabelle = messeSpalt(arm);

    // Startstellung: mehrere Startwerte, die beste Lösung mit Ellbogen oben nehmen
    spitze.copy(RUHE);
    let beste = null;
    for (const lift of [-1.2, -0.6, 0, 0.6, 1.2]) for (const ell of [-1.2, -0.6, 0.6, 1.2]) {
      const l = kin.ik(spitze, [0, lift, ell, 0], 60);
      if (!beste || l.fehler < beste.fehler - 1e-4) beste = l;
    }
    q = beste.q.slice(); qGlatt = q.slice();

    // 2D-Zeichnung gegen das 3D-Bild tauschen. Auf der Bühne blendet die Zeichnung erst aus
    // (data-arm3d-ersatz="bild") und verschwindet danach, damit der Rahmen nie leer ist.
    const spaeter = [];
    alle("[data-arm3d-ersatz]").forEach(e => { if (gross && e.dataset.arm3dErsatz === "bild") spaeter.push(e); else e.setAttribute("hidden", ""); });
    alle("[data-arm3d-zeigen]").forEach(e => e.removeAttribute("hidden"));
    flaeche.hidden = false;
    flaeche.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";
    if (box.dataset.titel) { renderer.domElement.setAttribute("role", "img"); renderer.domElement.setAttribute("aria-label", box.dataset.titel); }
    const hinweis = finde("[data-arm3d-hinweis]");
    if (hinweis && window.matchMedia && matchMedia("(hover: none)").matches) hinweis.textContent = hinweis.dataset.touch;
    finde("[data-arm3d-bedienung]")?.removeAttribute("hidden");
    STIL_KNOEPFE.forEach(k => k.addEventListener("click", () => setzeStil(k.dataset.arm3dStil)));
    const knopf = finde("[data-arm3d-abspielen]");
    if (knopf) {
      const beschrifte = () => { knopf.textContent = abspielen ? knopf.dataset.pause : knopf.dataset.start; knopf.setAttribute("aria-pressed", String(abspielen)); };
      beschrifte();
      knopf.addEventListener("click", () => { abspielen = !abspielen; beschrifte(); if (abspielen) wecke(); else schlafe(); });
    }
    bereit = true;
    stelle();
    setzeStil(box.dataset.stil || (gross ? "matt" : "kontur"));
    groesse();
    if ("ResizeObserver" in window) new ResizeObserver(groesse).observe(flaeche);
    window.addEventListener("resize", groesse);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; if (sichtbar) wecke(); else schlafe(); }).observe(anker);
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) schlafe(); else wecke(); });
    // Erst einblenden, wenn das erste Bild steht
    requestAnimationFrame(() => requestAnimationFrame(() => {
      box.classList.add("arm3d--bereit");
      setTimeout(() => spaeter.forEach(e => e.setAttribute("hidden", "")), ruhig ? 0 : 800);
    }));
    window.__arm3d = {
      ik: kin.ik, fk: kin.fk, q: () => q, spitze: () => spitze.clone(), figuren: () => Object.keys(figuren).length + (getragen ? 1 : 0),
      stellung: () => Object.fromEntries(Object.entries(figuren).map(([f, m]) => [f, (m.userData.weiss ? "w" : "s") + m.userData.typ])),
      zug: () => zugNr, schritt: () => schritt && schritt.art, satz, szene: () => mattNr,
      // Für Tests: ein bestimmtes Mattbild sofort von vorn zeigen
      zeigeSzene: (nr) => { zeigeSzene(nr); getragen = null; abheben = null; schritt = null; plan = [{ art: "bahn", punkte: [RUHE.clone()] }, { art: "warte", dauer: 500 }]; },
      welt, tcp, knoten, arm, spalt: () => spaltTabelle, greifPunkt, kamera, steuerung, renderer, getragen: () => getragen, greifer: () => greifer,
      setzeAbspielen: (w) => { abspielen = w; if (w) wecke(); else schlafe(); }, setzeStil, material: MAT
    };
    wecke();
  }, undefined, () => { box.classList.add("arm3d--ersatz"); /* Laden fehlgeschlagen: 2D-Zeichnung bleibt */ });
}
