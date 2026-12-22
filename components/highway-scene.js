import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const RAD = Math.PI / 180;
const NIGHT = 0x08080a;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Each car: where its axles are, which materials are paint, and how its parts come together.
   from = where a part waits before assembly [out to its own side, up, forward]; order = 0 first, 1 last. */
export const CARS = {
  concept: {
    file: "concept.glb", seeThrough: 0.34, plate: [[0, 0.62, -2.0], 0],
    labels: [[/^BodyRoofPanel/, "Roof and glass", 1], [/^Engine/, "Engine bay", -1], [/^InteriorSeatsColor1/, "Cabin and seats", 1], [/^BodyDoorLColor1/, "Doors and locks", -1], ["wheel", "Wheels and brakes", -1]], length: 4.5, axles: [1.485, -1.315], hubY: 0.385, radius: 0.41,
    paint: /^Paint 1/, trim: /^Paint 2/, glass: /^Glass/, head: /^Headlight/, tail: /^Brakelight/, still: /BrakePad/,
    parts: [
      [/Underside|InteriorFloor$|InteriorCage/, [0, 0, 0], 0],
      [/Engine/, [0, 0.9, 0.9], 0.1],
      [/DoorL/, [1.15, 0.12, 0], 0.62], [/DoorR/, [-1.15, 0.12, 0], 0.62],
      [/Hood/, [0, 0.62, 0.75], 0.5], [/Headlights/, [0, 0.45, 1.05], 0.55],
      [/RoofPanel/, [0, 1.5, 0], 0.85],
      [/Windshield|Rearwindow|WindowsRear/, [0, 1.35, 0], 0.75],
      [/^Interior/, [0, 0.72, 0], 0.2],
      [/Tail|Turnsignals/, [0, 0.4, -1.1], 0.55], [/RearPanels/, [0, 0.6, -0.65], 0.45],
      [/./, [0, 0.95, 0], 0.4],
    ],
  },
  sport: {
    file: "sport.glb",
    labels: [["glass", "Roof and glass", 1], ["paint", "Body and paint", 1], ["wheel", "Wheels and brakes", -1]], length: 4.6, axles: [0, -3.17], hubY: 0.02, radius: 0.5,
    paint: /^Material\.008/, glass: /^Material\.001|^Material\.003/, head: /^Material\.005/, tail: /^Material\.006/,
    parts: [[/@glass/, [0, 1.6, 0], 0.8], [/@paint/, [0, 0.95, 0], 0.55], [/@head/, [0, 0.5, 0.9], 0.6], [/@tail/, [0, 0.55, -0.9], 0.6], [/@front/, [0, 0.25, 0.7], 0.35], [/@back/, [0, 0.35, -0.7], 0.35], [/./, [0, 0.35, 0], 0.15]],
  },
  p911: {
    file: "p911.glb", seeThrough: 0.5,
    labels: [["glass", "Roof and glass", 1], ["paint", "Body and paint", 1], ["wheel", "Wheels and brakes", -1]], length: 4.5, axles: [1.275, -1.165], hubY: -0.305, radius: 0.4,
    paint: /^paint/, glass: /^window|^glass/, head: /^lights/, tail: /^tex_shiny/,
    parts: [[/underbody|^boot_0/, [0, 0, 0], 0], [/@glass/, [0, 1.6, 0], 0.8], [/@paint/, [0, 0.9, 0], 0.5], [/@head/, [0, 0.5, 0.9], 0.6], [/@front/, [0, 0.45, 0.8], 0.55], [/@back/, [0, 0.4, -0.8], 0.55], [/./, [0, 0.5, 0], 0.25]],
  },
};

/* Scroll timeline, 0 to 1. The car is built before TIME.go, and never moves earlier. */
export const TIME = { build: [0.01, 0.105], lights: [0.108, 0.13], go: [0.13, 0.19], first: 0.185, last: 0.985 };
/* One camera shot per stop. turn = angle round the car (0 front, 90 left side, 180 rear), far = distance,
   side = where the car sits (1 right, -1 left), z = which part of the car it looks at (1.4 front wheel, -1.4 rear). */
export const STOPS = [
  { turn: 98,  far: 10.4, up: 1.0,  look: 0.7,  side: 1,  z: 0 },
  { turn: 56,  far: 10.2, up: 0.8,  look: 0.6,  side: -1, z: 0 },
  { turn: 158, far: 10,   up: 1.7,  look: 0.85, side: -1, z: 0 },
  { turn: 206, far: 9.6,  up: 1.3,  look: 0.75, side: 1,  z: 0 },
  { turn: 222, far: 10,   up: 1.1,  look: 0.7,  side: -1, z: 0 },
  { turn: 270, far: 10.4, up: 1.0,  look: 0.7,  side: 1,  z: 0 },
  { turn: 318, far: 8.8,  up: 2.5,  look: 0.8,  side: -1, z: 0.7 },
  { turn: 338, far: 9.4,  up: 0.8,  look: 0.6,  side: 1,  z: 0 },
  { turn: 382, far: 9.8,  up: 1.3,  look: 0.7,  side: -1, z: 0 },
  { turn: 400, far: 9.4,  up: 0.85, look: 0.6,  side: 1,  z: 0 },
];
export const stopAt = (i) => TIME.first + ((i + 0.5) / STOPS.length) * (TIME.last - TIME.first);
const SHOTS = [
  { at: 0,    turn: 38, far: 11.8, up: 2.3, look: 1.0,  side: 1, z: 0 },
  { at: 0.09, turn: 52, far: 10.6, up: 1.6, look: 0.8,  side: 1, z: 0 },
  { at: 0.14, turn: 66, far: 9.6,  up: 1.0, look: 0.6,  side: 1, z: 0 },
  ...STOPS.map((s, i) => ({ at: stopAt(i), ...s })),
];
function shotAt(p) {
  let i = 0;
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1].at) i++;
  const a = SHOTS[i], b = SHOTS[i + 1];
  const t = ease(a.at, b.at, p) * 0.75 + clamp((p - a.at) / (b.at - a.at)) * 0.25;
  const mix = (k) => a[k] + (b[k] - a[k]) * t;
  return { turn: mix("turn"), far: mix("far"), up: mix("up"), look: mix("look"), z: mix("z"), side: a.side + (b.side - a.side) * ease(0.2, 0.8, t) };
}

/* Strip lights all the way round. Rolling them while the car drives makes street lights slide over the paint. */
function nightSky(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x040405);
  const strip = (w, h, x, y, z, power, color) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    strip(9, 0.75, 0, Math.cos(a) * 7, Math.sin(a) * 7, 7, i % 2 ? 0xffd9a8 : 0xfff3e2);
  }
  strip(14, 0.55, 9, 1.6, 0, 6, 0xffe2bd);
  strip(14, 0.55, -9, 1.6, 0, 6, 0xffe2bd);
  strip(12, 1.2, 9, -2.2, 0, 0.7, 0xff3a28);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.012).texture;
  pmrem.dispose();
  return map;
}
function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createRoad(canvas, { base = "", car = "concept", color = "#b3121d", lite = false, still = false, onLoad, onError, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.3 : 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.Fog(NIGHT, 16, 95);
  scene.environment = nightSky(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 220);

  /* ---------- highway ---------- */
  const LANE = 3.7;
  const grain = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#8a8a90"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const c = 90 + Math.random() * 110; g.fillStyle = `rgba(${c},${c},${c + 6},.55)`; g.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); }
    g.fillStyle = "rgba(30,30,34,.35)"; for (const x of [50, 170]) g.fillRect(x, 0, 34, h); // tyre-worn tracks
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(4, 70); grain.anisotropy = 8;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 4 + 2, 260), new THREE.MeshBasicMaterial({ map: grain, color: 0x1b1b20, transparent: true, opacity: lite ? 1 : 0.86, toneMapped: false }));
  road.rotation.x = -Math.PI / 2; road.position.set(LANE / 2, -0.004, 0); road.renderOrder = 1;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 260), new THREE.MeshBasicMaterial({ color: 0x070708, toneMapped: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -2.4;
  scene.add(road, ground);
  const sides = [[], []]; // things that would block the view from outside the road
  const edges = [LANE / 2 - LANE * 2, LANE / 2 + LANE * 2];
  const steel = new THREE.MeshStandardMaterial({ color: 0x54565c, metalness: 0.7, roughness: 0.45, envMapIntensity: 0.35 });
  edges.forEach((x, i) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 260), new THREE.MeshBasicMaterial({ color: 0x8d7a4c, toneMapped: false }));
    line.rotation.x = -Math.PI / 2; line.position.set(x, 0.004, 0); line.renderOrder = 2;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 260), steel);
    rail.position.set(x + Math.sign(x - LANE / 2) * 0.95, 0.62, 0);
    scene.add(line, rail); sides[i].push(line, rail);
  });

  // Things that repeat along the road. gap = distance between two of them.
  const loops = [];
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const repeat = (geo, mat, xs, y, gap, count, order = 2) => {
    const mesh = new THREE.InstancedMesh(geo, mat, xs.length * count);
    mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh);
    loops.push({ mesh, xs, y, gap, count });
  };
  const flat = (w, l) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); return g; };
  repeat(flat(0.13, 3), new THREE.MeshBasicMaterial({ color: 0x8a8781, toneMapped: false }), [LANE / 2, LANE / 2 + LANE, LANE / 2 - LANE], 0.005, 9, 24);
  edges.forEach((x, i) => { repeat(new THREE.BoxGeometry(0.09, 0.75, 0.09), steel, [x + Math.sign(x - LANE / 2) * 1.02], 0.36, 4.5, 48); sides[i].push(loops.at(-1).mesh); });
  // Reflective studs between the lanes.
  repeat(new THREE.BoxGeometry(0.1, 0.025, 0.12), new THREE.MeshBasicMaterial({ color: 0xd8923a }), [LANE / 2, LANE / 2 + LANE, LANE / 2 - LANE], 0.012, 9, 24);
  const LAMP = 24;
  const lampX = edges.map((x) => x + Math.sign(x - LANE / 2) * 1.5);
  lampX.forEach((x, i) => { repeat(new THREE.CylinderGeometry(0.06, 0.1, 7.4, 6), steel, [x], 3.7, LAMP, 9); sides[i].push(loops.at(-1).mesh); });
  [0, 1].forEach((i) => {
    const s = i ? -1 : 1;
    repeat(new THREE.BoxGeometry(1.9, 0.07, 0.1), steel, [lampX[i] + s * 0.95], 7.4, LAMP, 9);
    repeat(new THREE.BoxGeometry(0.7, 0.06, 0.24), new THREE.MeshBasicMaterial({ color: 0xffc987, fog: false }), [lampX[i] + s * 1.7], 7.34, LAMP, 9);
  });
  const glowMap = canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 1], [0.15, 0.6], [0.45, 0.13], [1, 0]].forEach(([a, o]) => r.addColorStop(a, `rgba(255,255,255,${o})`));
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  const add = (color, opacity) => new THREE.MeshBasicMaterial({ map: glowMap, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  repeat(flat(9, 13), add(0xff9a45, 0.2), [lampX[0] + 2.2, lampX[1] - 2.2], 0.008, LAMP, 9, 3);
  const halo = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xffa65a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(2.6); s.renderOrder = 4; scene.add(s); halo.push(s);
  }
  // Overhead signs, facing the traffic.
  const board = canvasTexture(1024, 256, (g, w, h) => {
    g.fillStyle = "#0b4a34"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e9e6df"; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#f4f1ec"; g.font = "600 84px 'Space Grotesk', sans-serif"; g.fillText("Victoria Island", 60, 116);
    g.font = "500 54px 'DM Sans', sans-serif"; g.fillText("Apex Motors, Ozumba Mbadiwe Ave", 60, 196);
    g.font = "600 110px sans-serif"; g.fillText("\u2191", w - 120, 150);
  });
  const GANTRY = 130, gantries = [0, 1].map(() => {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(LANE * 4 + 5, 0.22, 0.22), steel); bar.position.y = 7.2;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.1), new THREE.MeshBasicMaterial({ map: board, color: 0x9a9a9a })); face.position.set(1.2, 6.5, -0.2); face.rotation.y = Math.PI;
    const rear = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.1), steel); rear.position.set(1.2, 6.5, -0.15);
    g.add(bar, face, rear);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.2, 0.24), steel); post.position.set(s * (LANE * 2 + 2.3), 3.6, 0); g.add(post); }
    g.position.x = LANE / 2; scene.add(g); return g;
  });
  // A little traffic far ahead: two red lights and a dark shape each.
  const traffic = [[LANE, 44, 0.31], [LANE * 2, 66, 0.19], [-LANE, 82, 0.24]].map(([x, z, pace]) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 4), new THREE.MeshBasicMaterial({ color: 0x050506 })); body.position.y = 0.75; g.add(body);
    for (const s of [-0.7, 0.7]) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xff2412, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); l.position.set(s, 0.85, -2.15); l.scale.setScalar(0.85); g.add(l); }
    g.position.set(x, 0, z); scene.add(g); return { g, z, pace };
  });
  // City beside the road: dark blocks with a few lit windows.
  const windows = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = "#0b0b0e"; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 6; y += 10) for (let x = 6; x < w - 6; x += 10) if (Math.random() < 0.13) { g.fillStyle = ["#6b4a2a", "#4d3823", "#7a5a34", "#3a3d44"][(Math.random() * 4) | 0]; g.fillRect(x, y, 4, 5); }
  });
  const CITY = 46, SPAN = 230;
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: windows, toneMapped: false }), CITY);
  city.frustumCulled = false; scene.add(city);
  const blocks = Array.from({ length: CITY }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (44 + Math.random() * 40), z: (i / CITY) * SPAN, w: 9 + Math.random() * 10, h: 9 + Math.random() ** 2 * 30 }));

  /* ---------- lights on the car ---------- */
  const key = new THREE.DirectionalLight(0xfff0dc, 1.1); key.position.set(4, 7, 5);
  const back = new THREE.DirectionalLight(0xffb48a, 0.45); back.position.set(-5, 3, -6);
  const passing = [0, 1].map(() => { const l = new THREE.PointLight(0xffb066, 0, 16, 1.4); scene.add(l); return l; });
  scene.add(key, back);
  const rig = new THREE.Group(); scene.add(rig);
  const glows = { head: [], tail: [], pool: [] };
  for (const x of [-0.72, 0.72]) {
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xfff0dc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    h.position.set(x, 0.64, 2.1); h.scale.setScalar(1.5); h.renderOrder = 5;
    const t = h.clone(); t.material = h.material.clone(); t.material.color.set(0xff1c10); t.position.set(x, 0.82, -2.2); t.scale.setScalar(0.8);
    const pool = new THREE.Mesh(flat(3.4, 11), add(0xffe3bd, 0)); pool.position.set(x * 1.3, 0.012, 7); pool.renderOrder = 3;
    rig.add(h, t, pool); glows.head.push(h); glows.tail.push(t); glows.pool.push(pool);
  }
  const cabin = new THREE.PointLight(0xffc48a, 0, 3.2, 1.2); cabin.position.set(0, 1.0, 0.1); rig.add(cabin);
  const shade = new THREE.Mesh(flat(3.3, 6), new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, "rgba(0,0,0,.95)"); r.addColorStop(0.6, "rgba(0,0,0,.6)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), transparent: true, opacity: lite ? 0.9 : 0.4, depthWrite: false }));
  shade.position.y = 0.01; shade.renderOrder = 3; rig.add(shade);

  /* ---------- cars ---------- */
  const paints = new Set();
  const paintColor = new THREE.Color(color);
  const cache = {};
  let active = null, token = 0, dead = false;

  function build(gltf, spec) {
    const one = (mirrored) => {
      const model = gltf.scene.clone(true);
      const holder = new THREE.Group(); holder.add(model);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const scale = spec.length / size.z;
      const mid = (spec.axles[0] + spec.axles[1]) / 2;
      model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -mid);
      holder.scale.setScalar(scale);
      const meshes = [];
      model.traverse((o) => { if (o.isMesh) meshes.push(o); });
      const parts = [], wheels = [], marks = {};
      // Front and rear wheels sit in their own groups so they can turn and roll in.
      const hubs = {};
      const hub = (axle, side) => {
        const k = axle + "|" + side;
        if (!hubs[k]) {
          const g = new THREE.Group(), spin = new THREE.Group();
          g.position.set(0, spec.hubY, spec.axles[axle]); g.add(spin); model.add(g);
          hubs[k] = { g, spin }; wheels.push(spin);
          parts.push({ o: g, from: [side ? side * 0.95 : 0, side ? 0 : -0.0, (axle ? -1 : 1) * (side ? 0.25 : 0.9)], order: 0.3, roll: spin });
        }
        return hubs[k];
      };
      model.updateMatrixWorld(true);
      const b = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3();
      const bs = new THREE.Matrix4().copy(model.matrixWorld).invert();
      meshes.forEach((o) => {
        const src = o.material; const name = src.name || "";
        b.setFromObject(o).applyMatrix4(bs); b.getCenter(c); b.getSize(s);
        const kind = spec.paint.test(name) ? "paint" : spec.glass.test(name) ? "glass" : spec.head.test(name) ? "head" : spec.tail.test(name) ? "tail" : "";
        const m = src.clone();
        if (!mirrored) (spec.labels || []).forEach(([key, text, dir], i) => { if (!marks[i] && (key instanceof RegExp ? key.test(o.name) : key === kind)) marks[i] = { o, text, dir }; });
        if (kind === "paint") { m.color.copy(paintColor); m.map = null; m.metalness = 0.45; m.roughness = 0.32; m.clearcoat = 1; m.clearcoatRoughness = 0.03; m.envMapIntensity = 1.15; paints.add(m); }
        else if (spec.trim?.test(name)) { m.color.set(0x101013); m.map = null; m.metalness = 0.5; m.roughness = 0.3; }
        else if (kind === "glass") { m.color.set(0x0a0c0e); m.transparent = true; m.opacity = spec.seeThrough || 0.6; m.metalness = 0.1; m.roughness = 0.04; m.envMapIntensity = 1.3; m.depthWrite = true; }
        else if (kind === "head") { m.emissive?.set(0xfff0dc); m.emissiveMap = null; m.userData.head = 1; }
        else if (kind === "tail") { m.emissive?.set(0xff1a0c); m.emissiveMap = null; m.userData.tail = 1; }
        if (/^Rim|^Brake$|^Disc/.test(name)) { m.envMapIntensity = 1.9; }
        o.material = m;
        const axle = spec.axles.findIndex((z) => Math.abs(c.z - z) < spec.radius * 0.55 && Math.abs(c.y - spec.hubY) < spec.radius * 0.55 && s.z < spec.radius * 2.35 && s.y < spec.radius * 2.35);
        if (axle >= 0 && kind !== "paint" && !/^(Body|Interior)/.test(o.name)) {
          const side = s.x > spec.radius * 2.6 ? 0 : Math.sign(c.x - (box.min.x + box.max.x) / 2);
          const h = hub(axle, side);
          if (!mirrored && side >= 0 && axle === 0) (spec.labels || []).forEach(([key, text, dir], i) => { if (key === "wheel" && !marks[i]) marks[i] = { o, text, dir }; });
          (spec.still?.test(o.name) ? h.g : h.spin).attach(o);
          return;
        }
        const tag = `${o.name} @${kind} ${c.z > spec.axles[0] * 0.8 + spec.axles[1] * 0.2 ? "@front" : c.z < spec.axles[1] * 0.8 + spec.axles[0] * 0.2 ? "@back" : ""}`;
        const rule = spec.parts.find(([re]) => re.test(tag));
        parts.push({ o, from: rule[1], order: rule[2] });
      });
      parts.forEach((e) => {
        e.base = e.o.position.clone();
        // Offsets are in metres on screen; convert into the space of the part's own parent.
        const inv = new THREE.Matrix4().copy(e.o.parent.matrixWorld).invert();
        const zero = new THREE.Vector3().applyMatrix4(inv);
        e.off = new THREE.Vector3(...e.from).applyMatrix4(inv).sub(zero);
      });
      if (mirrored) { const g = new THREE.Group(); g.scale.y = -1; g.position.y = -0.012; g.add(holder); return { root: g, parts, wheels, holder }; }
      Object.values(marks).forEach((k) => { k.o.geometry.computeBoundingBox(); k.c = k.o.geometry.boundingBox.getCenter(new THREE.Vector3()); });
      return { root: holder, parts, wheels, marks: Object.values(marks), nose: (box.max.z - mid) * scale, rear: (box.min.z - mid) * scale, width: size.x * scale };
    };
    const set = new THREE.Group();
    const a = one(false); set.add(a.root);
    let parts = a.parts, wheels = a.wheels;
    if (!lite) { const r = one(true); set.add(r.root); parts = parts.concat(r.parts); wheels = wheels.concat(r.wheels); }
    const lamps = { head: [], tail: [] };
    set.traverse((o) => { if (o.isMesh) { if (o.material.userData.head) lamps.head.push(o.material); if (o.material.userData.tail) lamps.tail.push(o.material); } });
    const half = (a.width || 1.9) / 2;
    const lampBox = (k) => { const q = new THREE.Box3(); a.root.updateMatrixWorld(true); a.root.traverse((o) => { if (o.isMesh && o.material.userData[k]) q.expandByObject(o); }); return q.isEmpty() ? null : q; };
    const place = (k, sign) => { const q = lampBox(k); return q ? { x: q.max.x * (sign > 0 ? 0.86 : 0.6), y: (q.min.y + q.max.y) / 2, z: sign > 0 ? q.max.z - 0.12 : q.min.z + 0.1 } : { x: half * 0.7, y: 0.7, z: sign > 0 ? a.nose - 0.3 : a.rear + 0.1 }; };
    return { set, parts, wheels, lamps, marks: a.marks, at: { head: place("head", 1), tail: place("tail", -1) } };
  }

  let built = still ? 1 : 0; // how complete the car is. It only ever goes up, so a moving car never comes apart.
  async function setCar(id) {
    const mine = ++token;
    try {
      if (!cache[id]) {
        const gltf = await new GLTFLoader().loadAsync(base + CARS[id].file);
        if (dead) return;
        cache[id] = build(gltf, CARS[id]);
      }
      if (mine !== token) return;
      if (active) rig.remove(active.set);
      active = cache[id]; rig.add(active.set);
      for (const k of ["head", "tail"]) glows[k].forEach((g, i) => g.position.set((i ? 1 : -1) * active.at[k].x, active.at[k].y, active.at[k].z));
      onLoad?.(id);
      if (still) draw(0.016);
    } catch (e) { if (mine === token) onError?.(e); }
  }

  /* ---------- frame ---------- */
  let target = 0, p = 0, speed = 0, dist = 0, raf = 0, running = false, last = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let wide = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; wide = w > 820;
    if (still && active) draw(0.016);
  }
  function draw(dt) {
    p += (target - p) * (still ? 1 : 1 - Math.exp(-dt * 2.6)); // low number = slow, heavy camera
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;

    // 1. Put the car together. 2. Lights on. 3. Only then drive.
    const wanted = ease(...TIME.build, p);
    if (wanted > built) built = Math.min(wanted, built + dt / 3);
    const ready = built > 0.999;
    const lights = still ? 1 : ready ? ease(TIME.lights[0], TIME.lights[0] + 0.008, p) * 0.35 + ease(TIME.lights[1] - 0.008, TIME.lights[1], p) * 0.65 : 0;
    const go = still || !ready ? 0 : ease(...TIME.go, p);

    speed += (go * 10 - speed) * Math.min(1, dt * 1.1);
    dist += speed * dt;

    active.parts.forEach(({ o, base, off, order, roll }) => {
      const t = ease(order * 0.62, order * 0.62 + 0.38, built);
      o.position.copy(base).addScaledVector(off, 1 - t);
      if (roll) roll.rotation.x = dist / 0.36 + (1 - t) * -3;
    });
    rig.position.y = speed > 0.3 ? Math.sin(dist * 1.7) * 0.0035 : 0;

    const s = shotAt(p);
    const turn = (s.turn + mouse.x * 5) * RAD;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const fit = wide ? Math.max(1, 1.62 / camera.aspect) : Math.min(2.3, 1.12 / camera.aspect);
    const far = s.far * fit;
    camera.position.set(Math.sin(turn) * far, s.up * (wide ? 1 : 1.35) + mouse.y * -0.2, Math.cos(turn) * far);
    camera.position.z += s.z;
    camera.lookAt(0, s.look, s.z);
    camera.setViewOffset(w, h, wide ? -w * 0.215 * s.side : 0, wide ? -h * 0.05 : -h * 0.23, w, h);
    camera.updateMatrixWorld();
    sides[0].forEach((o) => { o.visible = camera.position.x > edges[0] - 0.6; });
    sides[1].forEach((o) => { o.visible = camera.position.x < edges[1] + 0.6; });

    // Highway fades in as the car gets ready to leave.
    const night = still ? 1 : 0.25 + 0.75 * ease(0.09, 0.16, p);
    loops.forEach(({ mesh, xs, y, gap, count }) => {
      const half = (count * gap) / 2; let i = 0;
      const shift = dist % gap;
      for (const x of xs) for (let k = 0; k < count; k++) { m4.compose(v.set(x, y, k * gap - half - shift), q0, one); mesh.setMatrixAt(i++, m4); }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.material.map === glowMap) mesh.material.opacity = 0.2 * night;
    });
    grain.offset.y = -(dist / 260) * 70 % 1;
    gantries.forEach((g, i) => { let z = (90 + i * GANTRY - dist) % (GANTRY * 2); if (z < -GANTRY) z += GANTRY * 2; g.position.z = z; g.visible = p > 0.12; });
    traffic.forEach(({ g, z, pace }) => { g.position.z = z + Math.sin(dist * 0.004 / pace) * 14; g.visible = p > 0.13; });
    halo.forEach((sp, i) => { const side = i % 2; sp.position.set(lampX[side] + (side ? -1.7 : 1.7), 7.25, ((i >> 1) - 4) * LAMP - (dist % LAMP)); sp.material.opacity = 0.55 * night; });
    blocks.forEach((b, i) => { let z = (b.z - dist * 0.8) % SPAN; if (z < 0) z += SPAN; m4.compose(v.set(b.x, b.h / 2 - 2.4, z - SPAN / 2), q0, new THREE.Vector3(b.w, b.h, b.w)); city.setMatrixAt(i, m4); });
    city.instanceMatrix.needsUpdate = true; city.material.color.setScalar(night);

    // Street lights slide across the car.
    const near = -(dist % LAMP);
    passing.forEach((l, i) => { const z = near + i * LAMP; l.position.set(-2.2, 5.6, z); l.intensity = 34 * night * clamp(speed / 3); });
    scene.environmentRotation.set(-dist * 0.13 + p * 1.2, 0, 0);
    scene.environmentIntensity = 0.95;

    const open = 1 - built;
    key.intensity = 1.1 + open * 1.9;
    cabin.intensity = 1.5 + open * 2.5 + lights * 0.8;
    active.lamps.head.forEach((m) => { m.emissiveIntensity = lights * 3.2; });
    active.lamps.tail.forEach((m) => { m.emissiveIntensity = 0.12 + lights * 1.1; });
    const front = clamp(Math.cos(turn) * 1.4), rear = clamp(-Math.cos(turn) * 1.4);
    glows.head.forEach((g) => { g.material.opacity = lights * front * 0.75; });
    glows.tail.forEach((g) => { g.material.opacity = lights * rear * 0.4; });
    glows.pool.forEach((g) => { g.material.opacity = lights * 0.3; });

    renderer.render(scene, camera);
    if (onFrame) {
      // Point on the horizon the road runs to. Information arrives from here.
      v.set(LANE, 1.2, camera.position.z > 0 ? -160 : 160).project(camera);
      const show = (1 - ease(0.62, 0.8, built)) * ease(TIME.build[0] + 0.022, TIME.build[0] + 0.034, p);
      const marks = show > 0.01 ? active.marks.map((k) => { v.copy(k.c); k.o.localToWorld(v); if (/Wheels/.test(k.text)) v.x = Math.abs(v.x); v.project(camera); return { text: k.text, dir: k.dir, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; }) : [];
      v.set(LANE, 1.2, camera.position.z > 0 ? -160 : 160).project(camera);
      onFrame(p, { x: clamp(v.x * 0.5 + 0.5, -0.3, 1.3) * w, y: clamp(-v.y * 0.5 + 0.5, 0, 1) * h }, marks, show);
    }
  }
  function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.12, (now - last) / 1000 || 0.016); last = now; if (active) draw(dt); }
  const start = () => { if (!running && !still) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())); io.observe(canvas);
  const point = (e) => { if (e.pointerType === "mouse") { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; } };
  addEventListener("pointermove", point, { passive: true });
  setCar(car);

  return {
    setProgress(x) { target = clamp(x); },
    setCar,
    setColor(c) { paintColor.set(c); paints.forEach((m) => m.color.copy(paintColor)); if (still && active) draw(0.016); },
    dispose() { dead = true; stop(); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", point); scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); }); scene.environment.dispose(); renderer.dispose(); },
  };
}
