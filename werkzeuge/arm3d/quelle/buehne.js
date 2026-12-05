/* ==================================================================
   Bühne: Renderer, Licht, Umgebung für Spiegelungen, Boden und Brett.
   Die Zeichenfläche ist durchsichtig. Der Boden besteht nur aus einem
   Lichtkegel mit Punktraster, der nach außen ausläuft, und aus den
   Schatten. So steht der Arm in der Seite und nicht in einem Kasten.
   ================================================================== */
import {
  Scene, WebGLRenderer, Group, Color, DirectionalLight, Mesh, MeshStandardMaterial, MeshBasicMaterial,
  ShaderMaterial, ShadowMaterial, PlaneGeometry, BoxGeometry, InstancedMesh, Object3D, PMREMGenerator,
  LineSegments, LineBasicMaterial, EdgesGeometry, Vector2, Vector3,
  SRGBColorSpace, ACESFilmicToneMapping, PCFSoftShadowMap, BackSide, DoubleSide
} from "three";

// Maße in Metern, URDF-System
export const TISCH = -0.0024;                     // Tischplatte unter dem Sockel-Ursprung
export const ACHSE = new Vector3(0.0388, 0, 0);   // Drehachse der Basis
export const FELD = 0.025;                        // Feldbreite
export const BRETT_X = ACHSE.x + 0.155;           // Brettmitte: 15,5 cm vor der Achse
export const BRETT_D = 0.006;                     // Brettdicke
export const OBEN = TISCH + BRETT_D;              // Brettoberfläche

// Feld „e2“ -> Mitte auf der Brettoberfläche. Schwarz sitzt auf der Seite des Arms (Reihe 8 nah):
// In der gezeigten Partie setzt Schwarz matt, und der weiße König steht so vorn bei der Kamera.
export function feldMitte(feld) {
  const linie = feld.charCodeAt(0) - 97, reihe = Number(feld[1]) - 1;
  return new Vector3(BRETT_X + 3.5 * FELD - reihe * FELD, (3.5 - linie) * FELD, OBEN);
}

// Ablage für geschlagene Figuren: auf dem Tisch neben dem Brett, auf der Seite der Kamera
export function ablage(nr) {
  return new Vector3(BRETT_X + 0.04 - nr * 0.03, -(4 * FELD + 0.03), TISCH);
}

export function webglMoeglich() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}

// Farben der Seite aus den CSS-Variablen
export function seitenfarben() {
  const css = getComputedStyle(document.documentElement);
  const farbe = (n, f) => new Color((css.getPropertyValue(n) || f).trim());
  return {
    grund: farbe("--hintergrund", "#141412"), flaeche: farbe("--flaeche", "#1d1c19"),
    linie: farbe("--linie", "#33322c"), text: farbe("--text", "#ebeae3"),
    leise: farbe("--text-leise", "#a29f93"), signal: farbe("--signal", "#d62839")
  };
}

export function baueBuehne(F, klein) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = false;   // keine Schatten (05.12.2026, Wunsch: Bühne ohne Schatten)
  renderer.shadowMap.type = PCFSoftShadowMap;

  const szene = new Scene();
  szene.environment = studio(renderer);

  const welt = new Group(); welt.rotation.x = -Math.PI / 2; szene.add(welt);   // URDF: z oben

  /* ---------- Licht ---------- */
  // Führungslicht von vorn links oben, wirft die Schatten
  const fuehrung = new DirectionalLight(0xfff6ea, 2.3);
  fuehrung.position.set(0.05, 0.75, 0.55);
  fuehrung.target.position.set(0.16, 0.02, 0);
  fuehrung.castShadow = true;
  fuehrung.shadow.mapSize.set(klein ? 1024 : 2048, klein ? 1024 : 2048);
  const sk = fuehrung.shadow.camera;
  sk.left = -0.36; sk.right = 0.36; sk.top = 0.36; sk.bottom = -0.36; sk.near = 0.2; sk.far = 1.8;
  fuehrung.shadow.bias = -0.0004; fuehrung.shadow.normalBias = 0.0012; fuehrung.shadow.radius = 5;
  szene.add(fuehrung, fuehrung.target);
  // Kantenlicht von hinten, hebt den Umriss vom dunklen Grund ab
  const kante = new DirectionalLight(0xfff8ee, 2.0);
  kante.position.set(-0.35, 0.5, -0.7); kante.target.position.set(0.1, 0.12, 0);
  szene.add(kante, kante.target);

  /* ---------- Boden: Lichtkegel mit Punktraster, darüber die Schatten ---------- */
  const mitte = new Vector2(ACHSE.x + 0.1, 0);
  const sRGB = c => { const k = c.clone().convertLinearToSRGB(); return new Vector3(k.r, k.g, k.b); };
  const kegel = new Mesh(new PlaneGeometry(2.4, 2.4), new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    extensions: { derivatives: true },
    uniforms: {
      farbe: { value: sRGB(F.text) }, punktfarbe: { value: sRGB(F.leise) },
      mitte: { value: mitte }, achse: { value: new Vector2(ACHSE.x, 0) },
      raster: { value: 0.025 }, radius: { value: 0.0011 }
    },
    vertexShader: `
      varying vec2 vOrt;
      void main() { vOrt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 farbe; uniform vec3 punktfarbe; uniform vec2 mitte; uniform vec2 achse; uniform float raster; uniform float radius;
      varying vec2 vOrt;
      void main() {
        float weite = length(vOrt - mitte);
        float licht = 0.12 * exp(-pow(weite / 0.21, 2.0));                // Lichtkegel
        vec2 p = (vOrt - achse) / raster;
        float r = length((p - floor(p + 0.5)) * raster);                  // Abstand zum nächsten Rasterpunkt
        float aa = max(fwidth(r), 1e-6);
        float punkt = (1.0 - smoothstep(radius - aa, radius + aa, r)) * clamp(radius / aa, 0.0, 1.0);
        punkt *= 0.5 * (1.0 - smoothstep(0.14, 0.46, weite));             // Raster läuft nach außen aus
        float deckung = licht + punkt * (1.0 - licht);
        gl_FragColor = vec4(mix(farbe, punktfarbe, punkt / max(deckung, 1e-5)), deckung);
      }`
  }));
  kegel.position.set(0, 0, TISCH - 0.0004); kegel.renderOrder = -2; welt.add(kegel);

  const schatten = new Mesh(new PlaneGeometry(2.4, 2.4), new ShadowMaterial({ color: F.grund, opacity: 0.86, toneMapped: false, depthWrite: false }));
  schatten.position.set(0, 0, TISCH - 0.0002); schatten.receiveShadow = true; schatten.renderOrder = -1;   // nicht mehr in der Szene: ohne Schatten

  /* ---------- Brett ---------- */
  const brett = new Group(); welt.add(brett);
  const sockel = new Mesh(new BoxGeometry(8 * FELD + 0.012, 8 * FELD + 0.012, BRETT_D - 0.0008), new MeshStandardMaterial({ color: 0x0d0d0c, roughness: 0.75, envMapIntensity: 0.35 }));
  sockel.position.set(BRETT_X, 0, TISCH + (BRETT_D - 0.0008) / 2); sockel.castShadow = true; sockel.receiveShadow = true; brett.add(sockel);
  const feldGeo = new BoxGeometry(FELD, FELD, 0.0008);
  const hell = new InstancedMesh(feldGeo, new MeshStandardMaterial({ color: 0x4f4c45, roughness: 0.82, envMapIntensity: 0.3 }), 32);
  const dunkel = new InstancedMesh(feldGeo, new MeshStandardMaterial({ color: 0x121211, roughness: 0.5, envMapIntensity: 0.3 }), 32);
  const hilf = new Object3D(); let nh = 0, nd = 0;
  for (let r = 0; r < 8; r++) for (let l = 0; l < 8; l++) {
    hilf.position.set(BRETT_X - 3.5 * FELD + r * FELD, (l - 3.5) * FELD, OBEN - 0.0004); hilf.updateMatrix();
    if ((r + l) % 2) hell.setMatrixAt(nh++, hilf.matrix); else dunkel.setMatrixAt(nd++, hilf.matrix);
  }
  hell.receiveShadow = dunkel.receiveShadow = true; brett.add(hell, dunkel);

  // Markierung für Start- und Zielfeld eines Zuges
  const markeGeo = new EdgesGeometry(new BoxGeometry(FELD * 0.9, FELD * 0.9, 0.0002));
  const marken = [0, 1].map(() => {
    const m = new LineSegments(markeGeo, new LineBasicMaterial({ color: F.signal, toneMapped: false }));
    m.visible = false; welt.add(m); return m;
  });

  return { renderer, szene, welt, marken, fuehrung };
}

/* Umgebung für Spiegelungen: ein dunkler Raum mit drei Leuchtflächen, wie ein kleines
   Fotostudio. Wird einmal in eine Umgebungstextur gerechnet, es gibt keine Bilddatei. */
function studio(renderer) {
  const raum = new Scene();
  const wand = new Mesh(new BoxGeometry(10, 10, 10), new MeshBasicMaterial({ color: new Color(0.012, 0.012, 0.011), side: BackSide }));
  raum.add(wand);
  const leuchte = (staerke, b, h, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(b, h), new MeshBasicMaterial({ color: new Color().setScalar(staerke), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); raum.add(m); return m;
  };
  leuchte(9, 5, 3, -1.5, 4.2, 2.5);      // große weiche Fläche oben vorn
  leuchte(16, 1.2, 4, 4.4, 1.6, -1.2);   // schmaler Streifen seitlich: lange Glanzlinien
  leuchte(5, 3, 1.4, -3.5, 1.2, -3.5);   // Aufhellung hinten
  const pmrem = new PMREMGenerator(renderer);
  const textur = pmrem.fromScene(raum, 0.035).texture;
  pmrem.dispose();
  raum.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return textur;
}
