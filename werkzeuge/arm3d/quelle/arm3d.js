/* ==================================================================
   3D-Roboterarm (Prototyp, /labor/arm-3d/)
   Modell: SO-101 aus TheRobotStudio/SO-ARM100 (Apache 2.0), vereinfacht.
   Die GLB enthält den Gelenkbaum des URDF: Knoten „gelenk__<name>“ drehen
   um ihre lokale z-Achse. Gerechnet wird im URDF-System (Meter, z oben,
   x nach vorn); die ganze Welt ist dafür um -90° um x gedreht.
   Bauen: im Ordner werkzeuge/arm3d „npm run bauen“.
   ================================================================== */
import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Color, HemisphereLight, DirectionalLight,
  Mesh, MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, LineSegments, EdgesGeometry,
  BoxGeometry, LatheGeometry, CylinderGeometry, Vector2, Vector3, Matrix4, SRGBColorSpace, TOUCH
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const box = document.querySelector("[data-arm3d]");
if (box) start(box);

function webglMoeglich() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}

function start(box) {
  if (!webglMoeglich()) return;                       // 2D-Zeichnung bleibt stehen
  const ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = getComputedStyle(document.documentElement);
  const farbe = (n, f) => new Color((css.getPropertyValue(n) || f).trim());
  const F = {
    grund: farbe("--hintergrund", "#141412"), flaeche: farbe("--flaeche", "#1d1c19"),
    linie: farbe("--linie", "#33322c"), text: farbe("--text", "#ebeae3"),
    leise: farbe("--text-leise", "#a29f93"), signal: farbe("--signal", "#d62839")
  };

  /* ---------- Bühne ---------- */
  const flaeche = box.querySelector("[data-arm3d-flaeche]");
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(F.grund);
  const szene = new Scene();
  const kamera = new PerspectiveCamera(30, 16 / 10, 0.01, 10);
  szene.add(new HemisphereLight(0xffffff, 0x2a2925, 1.7));
  const sonne = new DirectionalLight(0xffffff, 1.6); sonne.position.set(0.6, 1.4, 0.9); szene.add(sonne);

  const welt = new Group(); welt.rotation.x = -Math.PI / 2; szene.add(welt);   // URDF: z oben

  /* ---------- Maße (Meter, URDF-System) ---------- */
  const TISCH = -0.0024;                     // Tischplatte unter dem Sockel-Ursprung
  const ACHSE = new Vector3(0.0388, 0, 0);   // Drehachse der Basis
  const FELD = 0.025;                        // Feldbreite
  const BRETT_X = ACHSE.x + 0.155;           // Brettmitte: 15,5 cm vor der Achse
  const BRETT_D = 0.006;                     // Brettdicke
  const OBEN = TISCH + BRETT_D;              // Brettoberfläche

  // Feld „e2“ -> Mitte. Weiß sitzt auf der Seite des Arms (Reihe 1 nah).
  function feldMitte(feld) {
    const linie = feld.charCodeAt(0) - 97, reihe = Number(feld[1]) - 1;
    return new Vector3(BRETT_X - 3.5 * FELD + reihe * FELD, (linie - 3.5) * FELD, OBEN);
  }

  /* ---------- Tisch und Brett ---------- */
  const tisch = new Mesh(new BoxGeometry(0.9, 0.7, 0.01), new MeshStandardMaterial({ color: F.flaeche, roughness: 1 }));
  tisch.position.set(0.15, 0, TISCH - 0.005); welt.add(tisch);
  const brett = new Group(); welt.add(brett);
  const hellesFeld = new MeshStandardMaterial({ color: new Color(0x4a4840), roughness: 0.9 });
  const dunklesFeld = new MeshStandardMaterial({ color: new Color(0x262520), roughness: 0.9 });
  const feldGeo = new BoxGeometry(FELD, FELD, BRETT_D);
  for (let r = 0; r < 8; r++) for (let l = 0; l < 8; l++) {
    const m = new Mesh(feldGeo, (r + l) % 2 ? hellesFeld : dunklesFeld);
    m.position.set(BRETT_X - 3.5 * FELD + r * FELD, (l - 3.5) * FELD, TISCH + BRETT_D / 2);
    brett.add(m);
  }
  const rahmen = new LineSegments(new EdgesGeometry(new BoxGeometry(8 * FELD, 8 * FELD, BRETT_D)), new LineBasicMaterial({ color: F.leise }));
  rahmen.position.set(BRETT_X, 0, TISCH + BRETT_D / 2); brett.add(rahmen);

  // Markierung für Start- und Zielfeld eines Zuges
  const markeGeo = new EdgesGeometry(new BoxGeometry(FELD * 0.92, FELD * 0.92, 0.0005));
  const marken = [0, 1].map(() => { const m = new LineSegments(markeGeo, new LineBasicMaterial({ color: F.signal })); m.visible = false; welt.add(m); return m; });

  /* ---------- Figuren (gedrechselt aus Profilen, Maße in mm) ---------- */
  const PROFILE = {
    p: [[0, 0], [8, 0], [8, 2], [6, 3], [4, 9], [3, 14], [5, 15], [3.4, 16], [4.6, 19], [3.6, 22], [0, 23]],
    r: [[0, 0], [8.5, 0], [8.5, 2], [6.5, 3], [5.5, 18], [7, 19], [7, 26], [0, 26]],
    n: [[0, 0], [8.5, 0], [8.5, 2], [6.5, 3], [5, 12], [6.5, 20], [4, 27], [2, 29], [0, 29]],
    b: [[0, 0], [8.5, 0], [8.5, 2], [6.5, 3], [4, 16], [5.5, 18], [3.5, 19], [5, 25], [3, 30], [1.5, 32], [0, 33]],
    q: [[0, 0], [9, 0], [9, 2], [7, 3], [4.5, 20], [6.5, 22], [4.5, 24], [6.5, 33], [3, 36], [0, 37]],
    k: [[0, 0], [9, 0], [9, 2], [7, 3], [4.5, 22], [6.5, 24], [4.5, 26], [5.5, 34], [2, 37], [2, 40], [0, 41]]
  };
  const figurGeo = {};
  for (const [t, pr] of Object.entries(PROFILE)) {
    const g = new LatheGeometry(pr.map(([x, y]) => new Vector2(x / 1000, y / 1000)), 20);
    g.rotateX(Math.PI / 2);                          // Drehachse y -> z (URDF oben)
    figurGeo[t] = g;
  }
  const weissMat = new MeshStandardMaterial({ color: new Color(0xe4e1d6), roughness: 0.6 });
  const schwarzMat = new MeshStandardMaterial({ color: new Color(0x3a3833), roughness: 0.6 });
  const figuren = {};                                // Feld -> Mesh
  const aufstellung = { a: "r", b: "n", c: "b", d: "q", e: "k", f: "b", g: "n", h: "r" };
  function stelleAuf() {
    Object.values(figuren).forEach(f => welt.remove(f));
    for (const k of Object.keys(figuren)) delete figuren[k];
    for (const [l, t] of Object.entries(aufstellung)) {
      neueFigur(l + "1", t, true); neueFigur(l + "2", "p", true);
      neueFigur(l + "8", t, false); neueFigur(l + "7", "p", false);
    }
  }
  function neueFigur(feld, typ, weiss) {
    const m = new Mesh(figurGeo[typ], weiss ? weissMat : schwarzMat);
    m.userData = { typ, weiss, hoehe: PROFILE[typ][PROFILE[typ].length - 1][1] / 1000 };
    m.position.copy(feldMitte(feld));
    welt.add(m); figuren[feld] = m;
  }
  stelleAuf();

  /* ---------- Zustand Arm ---------- */
  const GELENKE = ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex"];
  const GRENZEN = [[-1.92, 1.92], [-1.745, 1.745], [-1.69, 1.69], [-1.658, 1.658]];
  const knoten = {};
  let tcp = null, q = [0, 0, 0, 0], qGlatt = [0, 0, 0, 0], greifer = 0.6, greiferZiel = 0.6;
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
  function radiusBei(typ, hoeheMm) {
    const pr = PROFILE[typ];
    for (let i = 1; i < pr.length; i++) if (hoeheMm <= pr[i][1]) {
      const [x0, y0] = pr[i - 1], [x1, y1] = pr[i];
      return (x0 + (x1 - x0) * (hoeheMm - y0) / Math.max(1e-6, y1 - y0)) / 1000;
    }
    return 0.004;
  }

  const tmp = new Vector3(), tmpM = new Matrix4(), weltInv = new Matrix4();
  // Vorwärtskinematik über den Szenengraphen: Lage der Greiferspitze und Anfahrrichtung im URDF-System
  function fk(werte, ausPos, ausAchse) {
    for (let i = 0; i < 4; i++) knoten[GELENKE[i]].rotation.z = werte[i];
    welt.updateMatrixWorld(true);
    weltInv.copy(welt.matrixWorld).invert();
    tmpM.multiplyMatrices(weltInv, tcp.matrixWorld);
    ausPos.copy(greifPunkt).applyMatrix4(tmpM);
    if (ausAchse) ausAchse.set(tmpM.elements[8], tmpM.elements[9], tmpM.elements[10]).normalize();
  }

  // Gedämpfte kleinste Quadrate: Position genau, Anfahrrichtung möglichst senkrecht nach unten
  const ZIEL_ACHSE = new Vector3(0, 0, -1), GEWICHT_ACHSE = 0.008;   // Position hat Vorrang, Neigung nur wenn nötig
  const p0 = new Vector3(), a0 = new Vector3(), p1 = new Vector3(), a1 = new Vector3();
  function residuum(p, a, ziel, out) {
    out[0] = p.x - ziel.x; out[1] = p.y - ziel.y; out[2] = p.z - ziel.z;
    out[3] = (a.x - ZIEL_ACHSE.x) * GEWICHT_ACHSE; out[4] = (a.y - ZIEL_ACHSE.y) * GEWICHT_ACHSE; out[5] = (a.z - ZIEL_ACHSE.z) * GEWICHT_ACHSE;
  }
  const r0 = new Float64Array(6), r1 = new Float64Array(6), J = [0, 1, 2, 3].map(() => new Float64Array(6));
  function ik(ziel, start, schritte) {
    const x = start.slice();
    for (let it = 0; it < schritte; it++) {
      fk(x, p0, a0); residuum(p0, a0, ziel, r0);
      for (let j = 0; j < 4; j++) {
        const h = 1e-4; x[j] += h; fk(x, p1, a1); residuum(p1, a1, ziel, r1); x[j] -= h;
        for (let k = 0; k < 6; k++) J[j][k] = (r1[k] - r0[k]) / h;
      }
      // (JᵀJ + λ²I) dq = -Jᵀ r
      const A = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => { let s = 0; for (let k = 0; k < 6; k++) s += J[i][k] * J[j][k]; return s + (i === j ? 2e-5 : 0); }));
      const b = [0, 1, 2, 3].map(i => { let s = 0; for (let k = 0; k < 6; k++) s -= J[i][k] * r0[k]; return s; });
      const dq = loese4(A, b);
      for (let j = 0; j < 4; j++) {
        x[j] += Math.max(-0.15, Math.min(0.15, dq[j]));
        x[j] = Math.max(GRENZEN[j][0], Math.min(GRENZEN[j][1], x[j]));
      }
    }
    fk(x, p0, a0);
    return { q: x, fehler: p0.distanceTo(ziel) };
  }
  function loese4(A, b) {
    const n = 4, M = A.map((z, i) => [...z, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }

  /* ---------- Zugfolge ---------- */
  // Italienische Partie, 8 Halbzüge ohne Schlagen; danach rückwärts, dann von vorn
  const ZUEGE = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "c2c3", "g8f6", "d2d3", "d7d6"];
  let zugNr = 0, rueckwaerts = false;
  const SICHER = OBEN + 0.075;                     // Fahrhöhe der Startstellung
  let plan = [], schritt = null, spitze = new Vector3(), getragen = null;

  function naechsterZug() {
    if (!rueckwaerts && zugNr >= ZUEGE.length) { rueckwaerts = true; zugNr = ZUEGE.length - 1; }
    else if (rueckwaerts && zugNr < 0) { rueckwaerts = false; zugNr = 0; }
    const z = ZUEGE[zugNr];
    const von = rueckwaerts ? z.slice(2) : z.slice(0, 2), nach = rueckwaerts ? z.slice(0, 2) : z.slice(2);
    zugNr += rueckwaerts ? -1 : 1;
    const fig = figuren[von];
    const griffHoehe = fig.userData.hoehe * 0.62;
    const griff = OBEN + griffHoehe;
    const radius = radiusBei(fig.userData.typ, griffHoehe * 1000);
    const zu = winkelFuerSpalt(2 * radius - 0.0006);          // leicht gedrückt
    const auf = winkelFuerSpalt(2 * radius + 0.014);
    const wunsch = griff + 0.046;                // getragene Figur schwebt über den höchsten Figuren (41 mm)
    const a = feldMitte(von), b = feldMitte(nach);
    // Über weit entfernten Feldern schafft der Arm die volle Höhe nicht: dort so hoch wie möglich
    const SICHER = Math.min(hoeheFuer(a, griff, wunsch), hoeheFuer(b, griff, wunsch));
    return [
      { art: "markiere", von, nach },
      { art: "greifpunkt", x: -radius },
      { art: "greifer", wert: auf },
      { art: "fahre", ziel: new Vector3(a.x, a.y, SICHER) },
      { art: "fahre", ziel: new Vector3(a.x, a.y, griff), dauer: 700 },
      { art: "greifer", wert: zu, nimm: von },
      { art: "warte", dauer: 250 },
      { art: "fahre", ziel: new Vector3(a.x, a.y, SICHER), dauer: 700 },
      { art: "fahre", ziel: new Vector3(b.x, b.y, SICHER) },
      { art: "fahre", ziel: new Vector3(b.x, b.y, griff), dauer: 700 },
      { art: "greifer", wert: auf, setze: nach },
      { art: "warte", dauer: 250 },
      { art: "fahre", ziel: new Vector3(b.x, b.y, SICHER), dauer: 700 },
      { art: "markiere" },
      { art: "warte", dauer: 900 }
    ];
  }

  // Höchster erreichbarer Punkt über einem Feld zwischen „unten“ und „oben“ (Bisektion, gemerkt)
  const hoehen = new Map();
  function hoeheFuer(p, unten, oben) {
    const schluessel = p.x.toFixed(4) + "," + p.y.toFixed(4) + "," + oben.toFixed(4);
    if (hoehen.has(schluessel)) return hoehen.get(schluessel);
    const ziel = new Vector3(p.x, p.y, oben);
    let lo = unten, hi = oben;
    if (ik(ziel, q, 40).fehler < 0.0015) lo = oben;
    else for (let i = 0; i < 7; i++) {
      const mitte = (lo + hi) / 2; ziel.z = mitte;
      if (ik(ziel, q, 40).fehler < 0.0015) lo = mitte; else hi = mitte;
    }
    hoehen.set(schluessel, lo);
    return lo;
  }

  const anzeigeZug = box.querySelector("[data-arm3d-zug]");
  function starteSchritt(s) {
    schritt = s; s.t = 0;
    if (s.art === "fahre") {
      s.von = spitze.clone();
      s.dauer = s.dauer || Math.max(600, Math.min(1800, s.von.distanceTo(s.ziel) * 9000));
    } else if (s.art === "greifer") {
      greiferZiel = s.wert; s.dauer = 350;
      if (s.nimm) { getragen = figuren[s.nimm]; getragen.userData.griff = spitze.z - getragen.position.z; delete figuren[s.nimm]; }
      if (s.setze && getragen) { getragen.position.copy(feldMitte(s.setze)); figuren[s.setze] = getragen; getragen = null; }
    } else if (s.art === "greifpunkt") {
      // Zielpunkt wechselt: Spitze so umrechnen, dass der Arm dabei nicht springt
      s.dauer = 0;
      const vorher = new Vector3(); fk(q, vorher);
      greifPunkt.x = s.x;
      const nachher = new Vector3(); fk(q, nachher);
      spitze.add(nachher.sub(vorher));
    } else if (s.art === "markiere") {
      s.dauer = 0;
      marken.forEach(m => (m.visible = false));
      if (s.von) {
        [s.von, s.nach].forEach((f, i) => { marken[i].position.copy(feldMitte(f)).setZ(OBEN + 0.0004); marken[i].visible = true; });
        if (anzeigeZug) anzeigeZug.textContent = `${s.von}–${s.nach}`;
      }
    }
  }
  function weich(t) { return t * t * (3 - 2 * t); }
  function programm(dt) {
    if (!schritt) { if (!plan.length) plan = naechsterZug(); starteSchritt(plan.shift()); }
    schritt.t += dt;
    const t = schritt.dauer ? Math.min(1, schritt.t / schritt.dauer) : 1;
    if (schritt.art === "fahre") spitze.lerpVectors(schritt.von, schritt.ziel, weich(t));
    if (t >= 1) schritt = null;
  }

  /* ---------- Anzeige der Gelenkwinkel ---------- */
  const werte = Array.from(box.querySelectorAll("[data-arm3d-wert]"));
  const zahl = new Intl.NumberFormat(document.documentElement.lang === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 0 });
  function zeigeWerte() {
    werte.forEach(el => {
      const i = Number(el.dataset.arm3dWert);
      el.textContent = zahl.format(Math.round(qGlatt[i] * 180 / Math.PI)).replace("-", "−") + "°";
    });
  }

  /* ---------- Darstellungsvarianten ---------- */
  const armTeile = [];
  const STIL_KNOEPFE = Array.from(box.querySelectorAll("[data-arm3d-stil]"));
  function setzeStil(stil) {
    armTeile.forEach(({ mesh, servo, kanten }) => {
      if (stil === "matt") {
        mesh.material = servo ? MAT.servoMatt : MAT.teilMatt; kanten.visible = false;
      } else if (stil === "kontur") {
        mesh.material = servo ? MAT.servoDunkel : MAT.teilDunkel; kanten.visible = true; kanten.material = servo ? MAT.kanteLeise : MAT.kante;
      } else {
        mesh.material = MAT.leer; kanten.visible = true; kanten.material = MAT.kante;
      }
    });
    STIL_KNOEPFE.forEach(k => k.setAttribute("aria-pressed", String(k.dataset.arm3dStil === stil)));
    zeichneEinmal();
  }
  const MAT = {
    teilMatt: new MeshStandardMaterial({ color: new Color(0xc9c6bb), roughness: 0.8 }),
    servoMatt: new MeshStandardMaterial({ color: new Color(0x2b2a27), roughness: 0.6 }),
    teilDunkel: new MeshStandardMaterial({ color: new Color(0x2c2b27), roughness: 0.9 }),
    servoDunkel: new MeshStandardMaterial({ color: new Color(0x171613), roughness: 0.9 }),
    leer: new MeshBasicMaterial({ color: F.grund, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    kante: new LineBasicMaterial({ color: F.text }),
    kanteLeise: new LineBasicMaterial({ color: F.leise })
  };
  [MAT.teilDunkel, MAT.servoDunkel].forEach(m => { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; });

  /* ---------- Kamera ---------- */
  const steuerung = new OrbitControls(kamera, renderer.domElement);
  steuerung.target.set(0.15, 0.12, 0.0);           // Bildmitte (Three-Koordinaten: y oben)
  kamera.position.set(0.66, 0.42, 0.56);
  steuerung.enablePan = false;
  steuerung.enableDamping = true;
  steuerung.minDistance = 0.35; steuerung.maxDistance = 1.2;
  steuerung.minPolarAngle = 0.25; steuerung.maxPolarAngle = 1.35;
  steuerung.touches = { ONE: null, TWO: TOUCH.DOLLY_ROTATE };   // ein Finger scrollt die Seite
  steuerung.update();
  steuerung.addEventListener("change", zeichneEinmal);

  function groesse() {
    const b = flaeche.clientWidth || 800, h = Math.round(b * 10 / 16);
    renderer.setSize(b, h, false);
    kamera.aspect = b / h; kamera.updateProjectionMatrix();
    zeichneEinmal();
  }

  /* ---------- Schleife ---------- */
  let laeuft = false, sichtbar = true, zuletzt = 0, angefordert = false, abspielen = !ruhig;
  function zeichneEinmal() {
    if (angefordert || laeuft) return;
    angefordert = true;
    requestAnimationFrame(() => { angefordert = false; steuerung.update(); renderer.render(szene, kamera); });
  }
  function bild(jetzt) {
    if (!laeuft) return;
    const dt = Math.min(50, jetzt - (zuletzt || jetzt)); zuletzt = jetzt;
    if (abspielen) programm(dt);
    const loesung = ik(spitze, q, 6);
    q = loesung.q;
    // Glätten mit Tempolimit (wie bei der 2D-Zeichnung)
    const k = 1 - Math.pow(0.00002, dt / 1000), max = 3.2 * dt / 1000;
    for (let i = 0; i < 4; i++) qGlatt[i] += Math.max(-max, Math.min(max, (q[i] - qGlatt[i]) * k));
    greifer += (greiferZiel - greifer) * (1 - Math.pow(0.0005, dt / 1000));
    for (let i = 0; i < 4; i++) knoten[GELENKE[i]].rotation.z = qGlatt[i];
    if (knoten.gripper) knoten.gripper.rotation.z = greifer;
    welt.updateMatrixWorld(true);
    if (getragen) {
      weltInv.copy(welt.matrixWorld).invert();
      tmp.copy(greifPunkt).applyMatrix4(tmpM.multiplyMatrices(weltInv, tcp.matrixWorld));
      getragen.position.set(tmp.x, tmp.y, tmp.z - getragen.userData.griff);
    }
    zeigeWerte();
    steuerung.update();
    renderer.render(szene, kamera);
    requestAnimationFrame(bild);
  }
  function wecke() { if (laeuft || !sichtbar || document.hidden || !abspielen) return; laeuft = true; zuletzt = 0; requestAnimationFrame(bild); }
  function schlafe() { laeuft = false; }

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
    arm.traverse(o => {
      const m = o.name.match(/^gelenk__(.+)$/);
      if (m) knoten[m[1]] = o;
      if (o.name === "link__gripper_frame_link") tcp = o;
      if (o.isMesh) {
        const servo = o.material.color && o.material.color.r < 0.2;
        const kanten = new LineSegments(new EdgesGeometry(o.geometry, 35), MAT.kante);
        kanten.visible = false; o.add(kanten);
        armTeile.push({ mesh: o, servo, kanten });
      }
    });
    if (!tcp || GELENKE.some(g => !knoten[g])) return;     // Modell unvollständig: 2D bleibt
    welt.add(arm);
    welt.updateMatrixWorld(true);
    spaltTabelle = messeSpalt(arm);

    // Startstellung: mehrere Startwerte, die beste Lösung mit Ellbogen oben nehmen
    spitze.set(ACHSE.x + 0.15, 0, SICHER);
    let beste = null;
    for (const lift of [-1.2, -0.6, 0, 0.6, 1.2]) for (const ell of [-1.2, -0.6, 0.6, 1.2]) {
      const l = ik(spitze, [0, lift, ell, 0], 60);
      if (!beste || l.fehler < beste.fehler - 1e-4) beste = l;
    }
    q = beste.q.slice(); qGlatt = q.slice();
    for (let i = 0; i < 4; i++) knoten[GELENKE[i]].rotation.z = q[i];
    if (knoten.gripper) knoten.gripper.rotation.z = greifer;

    box.querySelector("[data-arm3d-ersatz]")?.setAttribute("hidden", "");
    flaeche.hidden = false;
    flaeche.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";
    box.classList.add("arm3d--bereit");
    box.querySelector("[data-arm3d-bedienung]")?.removeAttribute("hidden");
    STIL_KNOEPFE.forEach(k => k.addEventListener("click", () => setzeStil(k.dataset.arm3dStil)));
    const knopf = box.querySelector("[data-arm3d-abspielen]");
    if (knopf) {
      const beschrifte = () => { knopf.textContent = abspielen ? knopf.dataset.pause : knopf.dataset.start; knopf.setAttribute("aria-pressed", String(abspielen)); };
      beschrifte();
      knopf.addEventListener("click", () => { abspielen = !abspielen; beschrifte(); if (abspielen) wecke(); else schlafe(); });
    }
    setzeStil("kontur");
    groesse();
    window.addEventListener("resize", groesse);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; if (sichtbar) wecke(); else schlafe(); }).observe(box);
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) schlafe(); else wecke(); });
    window.__arm3d = { ik, fk, q: () => q, spitze: () => spitze.clone(), figuren: () => Object.keys(figuren).length + (getragen ? 1 : 0), welt, tcp, knoten, arm, spalt: () => spaltTabelle, greifPunkt, kamera, steuerung, getragen: () => getragen, greifer: () => greifer, setzeAbspielen: (w) => { abspielen = w; } };
    wecke();
  }, undefined, () => { /* Laden fehlgeschlagen: 2D-Zeichnung bleibt */ });
}
