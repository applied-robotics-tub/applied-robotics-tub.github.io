/* ==================================================================
   Kinematik des SO-101 über den Szenengraphen des Modells.
   Vorwärts: Gelenkwinkel setzen, Lage der Greiferspitze ablesen.
   Invers: gedämpfte kleinste Quadrate, Position genau, Anfahrrichtung
   möglichst senkrecht nach unten. Gerechnet wird im URDF-System
   (Meter, z oben, x nach vorn).
   ================================================================== */
import { Vector3, Matrix4 } from "three";

export const GELENKE = ["shoulder_pan", "shoulder_lift", "elbow_flex", "wrist_flex"];
export const GRENZEN = [[-1.92, 1.92], [-1.745, 1.745], [-1.69, 1.69], [-1.658, 1.658]];

// welt: Gruppe im URDF-System, knoten: Gelenkknoten nach Name, tcp: Knoten der Greiferspitze,
// greifPunkt: Punkt im TCP-System, der geführt wird (wird von außen verschoben)
export function kinematik(welt, knoten, tcp, greifPunkt) {
  const kette = knoten[GELENKE[0]];                // ab hier bewegt sich der Arm
  const tmpM = new Matrix4(), weltInv = new Matrix4();
  welt.updateMatrixWorld(true);
  weltInv.copy(welt.matrixWorld).invert();         // die Welt selbst steht still

  // Lage des geführten Punkts und Anfahrrichtung für die gegebenen Gelenkwinkel
  function fk(werte, ausPos, ausAchse) {
    for (let i = 0; i < 4; i++) knoten[GELENKE[i]].rotation.z = werte[i];
    kette.updateMatrixWorld(true);                 // nur der Arm, nicht Brett und Figuren
    tmpM.multiplyMatrices(weltInv, tcp.matrixWorld);
    ausPos.copy(greifPunkt).applyMatrix4(tmpM);
    if (ausAchse) ausAchse.set(tmpM.elements[8], tmpM.elements[9], tmpM.elements[10]).normalize();
  }

  // Punkt aus dem TCP-System ins URDF-System, mit den aktuell gesetzten Winkeln
  function tcpNachWelt(punkt, aus) {
    kette.updateMatrixWorld(true);
    return aus.copy(punkt).applyMatrix4(tmpM.multiplyMatrices(weltInv, tcp.matrixWorld));
  }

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

  return { fk, ik, tcpNachWelt };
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

/* ---------- Bahnen ---------- */

// Weg durch die Wegpunkte mit ausgerundeten Ecken, nach Bogenlänge abgetastet.
// So fährt der Arm in einem Zug hoch, hinüber und wieder hinunter, statt an jeder Ecke zu halten.
export function bahn(punkte, radius) {
  const pfad = [punkte[0].clone()];
  for (let i = 1; i < punkte.length - 1; i++) {
    const a = punkte[i - 1], b = punkte[i], c = punkte[i + 1];
    const ab = b.distanceTo(a), bc = c.distanceTo(b);
    const r = Math.min(radius, ab * 0.45, bc * 0.45);
    if (r < 1e-4) { pfad.push(b.clone()); continue; }
    const ein = b.clone().lerp(a, r / ab), aus = b.clone().lerp(c, r / bc);
    for (let k = 0; k <= 10; k++) {                 // quadratische Bézier-Kurve um die Ecke
      const t = k / 10, u = 1 - t;
      pfad.push(new Vector3().addScaledVector(ein, u * u).addScaledVector(b, 2 * u * t).addScaledVector(aus, t * t));
    }
  }
  pfad.push(punkte[punkte.length - 1].clone());
  const strecke = [0];
  for (let i = 1; i < pfad.length; i++) strecke.push(strecke[i - 1] + pfad[i].distanceTo(pfad[i - 1]));
  return { pfad, strecke, laenge: strecke[strecke.length - 1] };
}

// Punkt auf der Bahn beim Anteil t (0 … 1) der Bogenlänge
export function bahnPunkt(b, t, aus) {
  const s = Math.max(0, Math.min(1, t)) * b.laenge;
  let i = 1;
  while (i < b.strecke.length - 1 && b.strecke[i] < s) i++;
  const teil = b.strecke[i] - b.strecke[i - 1];
  return aus.lerpVectors(b.pfad[i - 1], b.pfad[i], teil > 1e-9 ? (s - b.strecke[i - 1]) / teil : 0);
}

// Ruckarmes Geschwindigkeitsprofil (Minimum-Jerk), wie im Bahnplaner des echten Arms
export function ruckarm(t) { return t * t * t * (10 - 15 * t + 6 * t * t); }
