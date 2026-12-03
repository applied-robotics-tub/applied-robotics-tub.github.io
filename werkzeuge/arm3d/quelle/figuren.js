/* ==================================================================
   Schachfiguren, gedrechselt aus Profilen (Maße in mm: Radius, Höhe).
   Jede Figur hat auf 62 % ihrer Höhe einen Bund. Dort greift der Arm,
   und darüber wird die Figur nicht breiter, die Backen passen also vorbei.
   Der Springer hat einen gedrechselten Sockel und darauf einen Pferdekopf:
   eine Scheibe mit dem Umriss von der Seite und runden Kanten. Der Arm
   greift ihn an den flachen Seiten.
   ================================================================== */
import { LatheGeometry, ExtrudeGeometry, Shape, Vector2 } from "three";
import { toCreasedNormals, mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const FUSS = [[0, 0], [8.2, 0], [8.6, 1.1], [8.0, 2.5], [6.6, 3.3]];
const FUSS_GROSS = [[0, 0], [8.7, 0], [9.0, 1.2], [8.4, 2.7], [7.0, 3.6]];

export const PROFILE = {
  p: [...FUSS, [5.4, 4.3], [4.2, 6.2], [3.4, 9], [3.0, 12.6], [4.7, 13.6], [4.9, 14.3], [4.7, 15], [3.3, 15.8],
    [3.0, 16.4], [3.8, 17.8], [4.0, 19.3], [3.7, 20.8], [2.8, 22], [1.5, 22.8], [0, 23]],
  r: [...FUSS, [5.8, 4.6], [5.2, 8], [4.9, 14], [5.0, 17], [6.0, 18.2], [6.8, 19], [7.0, 20], [7.0, 26], [5.6, 26], [5.6, 24.2], [0, 24.2]],
  n: [...FUSS, [5.9, 4.4], [5.3, 6.0], [5.6, 7.4], [7.0, 8.3], [7.0, 9.3], [6.2, 9.9], [0, 9.9]],   // nur der Sockel
  b: [...FUSS, [5.6, 4.6], [4.2, 8], [3.3, 14], [3.2, 18.6], [4.8, 19.6], [5.0, 20.5], [4.8, 21.2], [3.5, 22], [3.4, 22.8],
    [4.3, 24.6], [4.6, 26.4], [4.2, 28.4], [3.0, 30.2], [1.6, 31.3], [1.7, 31.9], [1.3, 32.6], [0, 33]],
  q: [...FUSS_GROSS, [6.0, 4.9], [4.6, 9], [3.8, 15], [3.6, 21], [5.2, 22.1], [5.4, 22.9], [5.2, 23.6], [3.7, 24.4], [3.6, 25.2],
    [4.0, 27.5], [4.7, 30.5], [5.2, 33], [4.4, 33.6], [3.2, 34.2], [2.0, 35.2], [1.9, 36], [1.2, 36.7], [0, 37]],
  k: [...FUSS_GROSS, [6.0, 4.9], [4.7, 10], [3.9, 17], [3.7, 23.4], [5.4, 24.6], [5.6, 25.4], [5.4, 26.1], [3.9, 26.9], [3.8, 27.8],
    [4.2, 30], [5.0, 33.5], [5.4, 35.4], [4.6, 36], [2.2, 36.6], [1.1, 37.2], [1.1, 39.2], [1.9, 39.6], [1.9, 40.4], [1.1, 40.7], [0, 41]]
};

// Pferdekopf des Springers, Maße in mm. Der Umriss (x nach vorn, y nach oben) ist um KOPF_RAND
// kleiner gezeichnet als das fertige Maß, weil die Rundung der Kanten nach außen aufträgt.
const KOPF_KERN = 4.4, KOPF_RUND = 2.2, KOPF_RAND = 1.1;        // Dicke am Halsansatz: Kern + 2 × Rundung = 8,8
// Der Kopf wird zum Maul und zu den Ohren hin gleichmäßig schmaler (Keil). Weil der Faktor linear
// in x und y ist, bleiben die flachen Seiten eben.
const schmal = (x, y) => Math.max(0.45, 1 - 0.0286 * (x + 5) - 0.0095 * (y - 8));
const SPRINGER_HOEHE = 30.5, GRIFF = 0.62;
const SPRINGER_HALBE_DICKE = (KOPF_KERN / 2 + KOPF_RUND) * schmal(0, SPRINGER_HOEHE * GRIFF);
function pferdekopf() {
  const s = new Shape();
  s.moveTo(-4.6, 8.4);                                           // Halsansatz hinten
  s.bezierCurveTo(-6.0, 12.5, -4.8, 17.5, -2.9, 21.2);           // Mähne
  s.bezierCurveTo(-2.4, 22.3, -2.0, 23.4, -1.8, 24.4);           // Genick
  s.lineTo(-0.7, 28.6);                                          // Ohr
  s.lineTo(0.9, 25.2);
  s.bezierCurveTo(1.9, 24.8, 3.0, 24.0, 3.9, 22.9);              // Stirn
  s.bezierCurveTo(5.2, 21.3, 6.6, 19.0, 7.9, 16.9);              // Nasenrücken, fast gerade
  s.bezierCurveTo(8.7, 15.6, 8.6, 14.2, 7.7, 13.6);              // Nüstern
  s.bezierCurveTo(6.9, 13.1, 5.9, 13.1, 5.3, 13.7);              // Maul
  s.bezierCurveTo(4.6, 14.4, 3.6, 15.2, 2.8, 14.6);              // Kinnlade
  s.bezierCurveTo(2.0, 14.0, 2.6, 12.9, 3.6, 12.2);              // Kehle
  s.bezierCurveTo(4.6, 11.5, 5.0, 10.2, 4.9, 8.4);               // Brust
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: KOPF_KERN, bevelEnabled: true, bevelThickness: KOPF_RUND, bevelSize: KOPF_RAND, bevelSegments: 5, curveSegments: 9, steps: 1 });
  g.translate(0, 0, -KOPF_KERN / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * schmal(pos.getX(i), pos.getY(i)));
  g.scale(0.001, 0.001, 0.001);
  return g;
}

// Höhe einer Figur in Metern
export function hoehe(typ) { return (typ === "n" ? SPRINGER_HOEHE : Math.max(...PROFILE[typ].map(p => p[1]))) / 1000; }

// Radius einer Figur auf der Höhe hoeheMm, in Metern
export function radiusBei(typ, hoeheMm) {
  if (typ === "n") return SPRINGER_HALBE_DICKE / 1000;           // flache Seiten des Pferdekopfs
  const pr = PROFILE[typ];
  for (let i = 1; i < pr.length; i++) if (hoeheMm <= pr[i][1]) {
    const [x0, y0] = pr[i - 1], [x1, y1] = pr[i];
    return (x0 + (x1 - x0) * (hoeheMm - y0) / Math.max(1e-6, y1 - y0)) / 1000;
  }
  return 0.004;
}

// Geometrie je Figurentyp, stehend auf z = 0 (URDF: z oben), Blick des Springers nach +x
export function figurGeometrien() {
  const geo = {};
  for (const [typ, profil] of Object.entries(PROFILE)) {
    let g = new LatheGeometry(profil.map(([x, y]) => new Vector2(x / 1000, y / 1000)), 44);
    if (typ === "n") g = mergeGeometries([g.toNonIndexed(), pferdekopf()]);   // Sockel und Kopf
    g.rotateX(Math.PI / 2);                          // Drehachse y -> z
    geo[typ] = toCreasedNormals(g, 0.6);             // Kanten am Bund scharf, Rundungen glatt
  }
  return geo;
}
