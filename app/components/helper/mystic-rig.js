import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { breathe, warm } from "./breathe";
import { createHair } from "./mystic-hair";
import { createLook } from "./mystic-look";
import { START, damp } from "./mystic-mind";
import { SOLES, tailor } from "./mystic-tailor";
import { createTarot } from "./tarot";
import { createWatch } from "./watch";

// The 3D mystic. The model is in metres and looks down -Z, so his right is +X and the camera stands at -Z.
const FRAME = { top: 1.946, bottom: 1.076, distance: 2.3 }; // what the 896x1200 box around him shows
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v) => v * v * (3 - 2 * v);
const FLOOR = 0.205; // the ground rises this much per metre behind the picture, so his feet come into view as he steps back
const HAT = 1.94; // the top of his hat
const STANCE = 0.6; // share of a step cycle that a foot spends on the ground

// Where a hand can go: wrist position, where the fingers point, where the palm faces, how far the fingers curl.
const HANDS = {
  rest: { at: V(0.25, 0.79, -0.04), curl: 0.3 }, // `at` is only where he starts: a free arm hangs from the shoulder, in reach()
  // `grip` is the spot on the edge of the hat that ends up between thumb and fingers; `bends` are the finger joints around it.
  brim: { grip: V(0.142, 0.0, -0.2), fingers: V(-0.3, 1, 0.1), palm: V(-0.62, -0.2, 0.78), bends: [0.75, 0.62, 0.2], thumb: [0.55, 0.1], curl: 0.5, round: 0.13 },
  watch: { at: V(0.125, 1.2, -0.33), fingers: V(-1, 0.12, -0.22), palm: V(0, 1, 0.1), curl: 0.3, each: [-0.08, 0, 0.1, 0.22], spread: 0.5 },
  lens: { at: V(0.17, 1.452, -0.212), fingers: V(-0.62, 0.75, 0.3), palm: V(-0.35, -0.1, 1), curl: 0.38 },
  chin: { at: V(0.085, 1.305, -0.235), fingers: V(-0.5, 0.85, 0.42), palm: V(-0.4, -0.3, 1), curl: 0.75 },
  tie: { at: V(0.06, 1.262, -0.25), fingers: V(-0.75, 0.6, 0.2), palm: V(-0.2, -0.2, 1), curl: 0.6 },
  heart: { at: V(0.09, 1.17, -0.245), fingers: V(-1, 0.18, 0.1), palm: V(0, 0, 1), curl: 0.15, each: [-0.03, 0.05, 0.1, 0.06], spread: 0.9 },
  hush: { at: V(0.075, 1.375, -0.27), fingers: V(-0.28, 1, 0.12), palm: V(-0.9, 0, 0.45), curl: 0.95, each: [-0.9, 0, 0.06, 0.1] },
  wave: { at: V(0.3, 1.42, -0.24), fingers: V(0.05, 1, 0), palm: V(0, 0, -1), curl: 0.12, each: [0, -0.05, 0.02, 0.12], spread: 1.1, sway: 0.05 },
  beckon: { at: V(0.17, 1.25, -0.42), fingers: V(-0.2, 0.75, -0.7), palm: V(0, 0.75, 0.75), curl: 0.45, call: 0.5 },
  palm: { at: V(0.19, 1.2, -0.33), fingers: V(-0.5, 0.15, -0.9), palm: V(0, 1, 0.05), curl: 0.3, each: [-0.12, 0, 0.1, 0.02], spread: 1 },
  fan: { at: V(0.235, 1.215, -0.28), fingers: V(0.12, 1, -0.05), palm: V(-0.25, 0, 1), curl: 0.62 },
  reach: { at: V(0.145, 1.36, -0.58), fingers: V(-0.12, 1, -0.3), palm: V(-0.1, -0.3, -1), curl: 0.3, each: [-0.06, -0.12, 0.02, 0.12], spread: 1.5 },
  offer: { at: V(0.16, 1.15, -0.37), fingers: V(-0.45, 0.12, -1), palm: V(0.1, 1, 0), curl: 0.18, each: [-0.1, 0.02, 0.12, 0.2] },
  greet: { at: V(0.29, 1.21, -0.3), fingers: V(0.72, 0.52, -0.46), palm: V(-0.15, 0.55, -0.82), curl: 0.24, each: [-0.1, 0, 0.1, 0.18], spread: 0.6 },
  claim: { at: V(0.29, 1.4, -0.4), fingers: V(0.16, 1, -0.22), palm: V(-0.12, -0.2, -1), curl: 0.34, each: [-0.2, -0.05, 0.08, 0.16], spread: 1.3 }, // midnight is his
  snap: { at: V(0.235, 1.36, -0.3), fingers: V(-0.12, 1, -0.22), palm: V(-0.85, 0.1, -0.5), curl: 0.5, each: [-0.38, 0.06, 0.55, 0.7], press: 0.8 },
};

// mystic.bin is the gzipped .glb: Cloudflare does not compress .glb files itself.
async function loadModel() {
  const answer = await fetch("/art/mystic.bin");
  if (!answer.ok) throw new Error(`mystic.bin: ${answer.status}`);
  const file = await new Response(answer.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, "");
}

export async function createRig(canvas, extra) {
  const { scene: model } = await loadModel();
  await breathe();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  const look = createLook();
  const scene = new THREE.Scene();
  const turning = new THREE.Group();
  turning.add(model);
  scene.add(turning, new THREE.HemisphereLight("#d9cfe6", "#3a1522", 1.5));
  const key = new THREE.DirectionalLight("#fff1e2", 2.6);
  key.position.set(2.1, 2.7, -1.5);
  scene.add(key, key.target);
  key.target.position.set(0, 1.5, 0);

  // Materials by name, as they were named in Blender. Those with a texture wear the painting.
  let lens;
  const outlines = [];
  const unmeasured = new THREE.Sphere(); // he is never culled, so three.js need not measure him point by point
  await tailor(model);
  const spot = V(0, 0, 0), parts = [];
  model.traverse((o) => o.isMesh && parts.push(o));
  for (const o of parts) {
    await breathe();
    const { name, map, color } = o.material;
    o.frustumCulled = false;
    o.boundingSphere = unmeasured;
    if (name === "glass") {
      lens = o.material = look.flat({ color: "#ffb84d", transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
      o.renderOrder = 9;
      continue;
    }
    const glove = name === "glove" ? 1 : 0, painted = map && !glove ? 1 : 0, face = name === "pface" ? 1 : 0;
    const late = name === "hat" || name === "band" ? 0.6 : 0;
    if (map) map.anisotropy = 8;
    const hair = (name === "phair" || name === "plocks") && { transparent: name === "phair", alphaTest: 0.25, alphaToCoverage: name === "plocks" };
    const sway = hair ? "hair" : ["ptorso", "pcoat", "ppaint"].includes(name) ? "coat" : name === "trousers" ? "legs" : name === "skin" ? "neck" : "";
    o.material = look.toon({ map, color, side: name === "coat" || name === "hair" || painted || glove ? THREE.DoubleSide : THREE.FrontSide, ...hair }, { late, thin: painted && !face ? 0.12 : 0, painted, face, plain: name === "ppaint" ? 1 : 0, glove, gloss: name === "shoes" ? 1 : 0, fringe: name === "phair" ? 1 : 0, sway }); // the collar and tie already have their ink and light painted on
    o.renderOrder = name === "phair" ? 2 : 0;
    if (sway === "coat" || sway === "legs") { // remembers where each point rests, for the cloth
      const { position } = o.geometry.attributes, rest = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) o.applyBoneTransform(i, spot.fromBufferAttribute(position, i)).toArray(rest, i * 3);
      o.geometry.setAttribute("rest", new THREE.BufferAttribute(rest, 3));
    }
    if (!hair && name !== "ppaint") outlines.push([o, late, name === "gold" || glove ? 0.0007 : painted ? 0.0012 : 0.0019, sway]);
  }
  outlines.forEach(([o, late, width, sway]) => {
    const line = new THREE.SkinnedMesh(o.geometry, look.outline(width, late, sway));
    line.bind(o.skeleton, o.bindMatrix);
    line.frustumCulled = false;
    line.boundingSphere = unmeasured;
    o.add(line);
  });

  const bone = (name) => model.getObjectByName(`J_Bip_${name}`);
  const spine = ["C_Spine", "C_Chest", "C_UpperChest"].map(bone);
  const [neck, head, hat] = [bone("C_Neck"), bone("C_Head"), model.getObjectByName("Hat")];
  const hips = bone("C_Hips");
  const hipsHome = hips.position.clone();
  const legs = [["R", 0], ["L", 0.5]].map(([side, late]) => {
    const [upper, lower, foot, toe] = ["UpperLeg", "LowerLeg", "Foot", "ToeBase"].map((n) => bone(`${side}_${n}`));
    const hip = upper.position.clone(), along = [lower.position.clone(), foot.position.clone()];
    return { upper, lower, foot, toe, hip, along, late, home: hipsHome.clone().add(hip).add(along[0]).add(along[1]) };
  });
  const FOOT = 0.136, RISE = 0.092; // ankle to the ball of the foot, along and down
  const gait = { phase: 0.3, near: 0, x: 0, spin: 0, speed: [0, 0], vx: [0, 0], vz: [0, 0], height: [hips.position.y, 0], swing: 0, sway: [0, 0], trail: [0, 0], pace: 0 };
  const cloth = { x: [0, 0], z: [0, 0] };
  const hatHome = hat.position.clone();

  const arms = [["R", 1], ["L", -1]].map(([side, s]) => ({
    s,
    upper: bone(`${side}_UpperArm`), lower: bone(`${side}_LowerArm`), hand: bone(`${side}_Hand`), shoulder: bone(`${side}_Shoulder`),
    tips: ["Index3", "Middle3", "Thumb3"].map((n) => bone(`${side}_${n}`)), pinch: V(0.16 * s, -0.03, 0),
    fingers: ["Index", "Middle", "Ring", "Little"].map((f) => [1, 2, 3].map((n) => bone(`${side}_${f}${n}`))),
    thumb: [1, 2, 3].map((n) => bone(`${side}_Thumb${n}`)),
    along: [bone(`${side}_LowerArm`).position.clone(), bone(`${side}_Hand`).position.clone()],
    weight: [0, 0], curl: [HANDS.rest.curl, 0], each: Array.from({ length: 4 }, () => [HANDS.rest.curl, 0]), hold: [0, 0], goal: null, called: 0, drag: [0, 0], flick: [0, 0], last: null,
    at: HANDS.rest.at.clone(), target: V(0, 0, 0), off: [[0, 0], [0, 0], [0, 0]], change: [0, 0], turn: new THREE.Quaternion(), was: new THREE.Quaternion(), pace: V(0, 0, 0), swap: false,
  }));

  arms.forEach(({ hand }) => hand.scale.setScalar(1.09)); // a hand is as long as his face from chin to brow
  head.scale.setScalar(0.97); // he stands a little over seven heads tall
  hat.scale.set(0.96, 0.9, 0.96);

  await breathe();
  const crown = new THREE.Mesh(createHair(head.userData.fitted), look.toon({ vertexColors: true, side: THREE.DoubleSide }, { painted: 1, thin: 0.12 }));
  crown.frustumCulled = false;
  head.add(crown);

  await breathe();
  const { fan } = createTarot(3);
  fan.matrixAutoUpdate = false;
  const fanHold = new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0));
  arms[1].hand.add(fan);

  await breathe();
  const watch = createWatch();
  scene.add(watch.group);

  // The light he conjures over his palm.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const ink = dot.getContext("2d"), glow = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
  [[0, "#fff"], [0.18, "#eaffa0"], [0.4, "rgba(190,225,80,.45)"], [1, "rgba(150,190,40,0)"]].forEach(([stop, tone]) => glow.addColorStop(stop, tone));
  ink.fillStyle = glow;
  ink.fillRect(0, 0, 64, 64);
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dot), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  orb.renderOrder = 10;
  scene.add(orb);

  // Embers that rise from the edge where he burns.
  const seeds = new Float32Array(260 * 3).map(() => Math.random());
  const embers = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(seeds, 3)), new THREE.ShaderMaterial({
    uniforms: { time: look.shared.time, gone: look.shared.gone, map: { value: orb.material.map } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time, gone; varying float heat;
      void main() {
        float age = fract(time * (.22 + .2 * position.z) + position.x), front = gone * 1.5 - .72;
        vec3 at = vec3((position.y - .5) * .62 + .05 * sin(time * 1.3 + position.x * 40.) * (.3 + age), front + 1.5 + age * .5, -.2 - .2 * position.z);
        heat = sin(3.1416 * pow(age, .6)) * smoothstep(0., .12, gone) * smoothstep(1., .82, gone);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
        gl_PointSize = (5. + 13. * position.z * position.z) * (1. - .6 * age) * 2.;
      }`,
    fragmentShader: "uniform sampler2D map; varying float heat; void main() { gl_FragColor = vec4(1., .42, .12, 1.) * texture2D(map, gl_PointCoord).a * heat; }",
  }));
  embers.frustumCulled = false;
  embers.renderOrder = 11;
  scene.add(embers);

  const camera = new THREE.PerspectiveCamera(20, 1, 0.08, 12);
  const span = FRAME.top - FRAME.bottom;

  // Keeps his hat below the top of the screen, whatever the shape of the window. The canvas is larger than what can be seen of
  // it, so the room is measured on the page. During the walk (`full`) the hat holds its height while his feet come down
  // towards the visitor, as they do for anyone who walks up to you, and the start is far enough away to show his shoes.
  const lens0 = new THREE.Matrix4(), section = extra ? canvas.closest("section") : null;
  const softer = (a, b) => 0.5 * (a + b - Math.hypot(a - b, 0.05)); // the smaller of two, without a corner
  function frame(k) {
    camera.projectionMatrix.copy(lens0);
    if (!section) return;
    const r = canvas.getBoundingClientRect(), up = r.top + scrollY, place = (y) => 1 - (2 * (y - up)) / r.height;
    const show = k.march !== undefined, top = place(show ? innerHeight * 0.03 : section.getBoundingClientRect().top + scrollY + 12), low = place(innerHeight * 0.97);
    const at = (x, y, near) => p.set(x, y + Math.max(0, -near) * FLOOR, -near).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(lens0);
    const far = at(0, HAT, START).y - at(0, SOLES, START).y, here = at(k.x, HAT, k.near), { x, y } = here;
    const zoom = 1 + (Math.min(1, (0.78 * (top - low)) / far) - 1) * k.full;
    const goal = softer(y * zoom, top) * (1 - k.full) + top * k.full;
    const e = camera.projectionMatrix.elements, dx = x * (1 - zoom), dy = goal - y * zoom;
    for (let i = 0; i < 16; i += 4) {
      e[i] = e[i] * zoom + dx * e[i + 3];
      e[i + 1] = e[i + 1] * zoom + dy * e[i + 3];
    }
  }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3.2e6 / (w * h))));
    renderer.setSize(w, h, false);
    const { clientWidth: boxW, clientHeight: boxH } = canvas.parentElement;
    const tall = span * (1 + extra), middle = FRAME.bottom + tall / 2;
    camera.aspect = boxW / (boxH * (1 + extra));
    camera.setViewOffset(boxW, boxH * (1 + extra), canvas.offsetLeft, canvas.offsetTop + boxH * extra, w, h); // more canvas shows more of him, at the same size
    camera.fov = (Math.atan(tall / 2 / FRAME.distance) * 360) / Math.PI;
    camera.position.set(0, middle, -FRAME.distance);
    camera.lookAt(0, middle, 0);
    camera.updateProjectionMatrix();
    lens0.copy(camera.projectionMatrix);
  };
  resize();
  const sized = new ResizeObserver(resize);
  sized.observe(canvas);

  const inverse = new THREE.Matrix4(), m = new THREE.Matrix4(), e = new THREE.Euler();
  const [p, d, elbow, pole, x, y, z] = Array.from({ length: 7 }, () => V(0, 0, 0));
  const [qp, qu, ql, qh, q, goalTurn] = Array.from({ length: 6 }, () => new THREE.Quaternion());
  const where = (o, out) => out.setFromMatrixPosition(m.multiplyMatrices(inverse, o.matrixWorld));
  const facing = (o, out) => (o.getWorldQuaternion(out), out.premultiply(q.setFromRotationMatrix(inverse)));

  // Bends a two-bone limb so that its end lands on `d` (measured from its root), with the joint towards `pole`.
  // Leaves the turns of the two bones in `qu` and `ql`.
  function bend([a, b]) {
    // Near its full length a limb gives way softly: a knee or an elbow never snaps straight.
    const la = a.length(), lb = b.length(), slack = (la + lb) * 0.03, firm = (la + lb) * 0.9685, wish = Math.max(0.08, d.length()), far = wish < firm ? wish : firm + slack * (1 - Math.exp((firm - wish) / slack));
    d.normalize();
    const cos = clamp((la * la + far * far - lb * lb) / (2 * la * far));
    pole.addScaledVector(d, -pole.dot(d)).normalize();
    elbow.copy(d).multiplyScalar(la * cos).addScaledVector(pole, la * Math.sqrt(1 - cos * cos));
    qu.setFromUnitVectors(x.copy(a).normalize(), y.copy(elbow).normalize());
    z.copy(d).multiplyScalar(far).sub(elbow).normalize();
    ql.setFromUnitVectors(x.copy(b).normalize().applyQuaternion(qu), z).multiply(qu);
  }

  // Steps. A foot on the ground is locked to its spot in the scene until its turn to swing; it then lands where his
  // body is about to be. When he stops with a foot out of place, he takes the steps that bring it home.
  function walk(k, s) {
    const dx = k.x - gait.x, dz = gait.near - k.near, turned = k.spin - gait.spin, dt = Math.max(s, 0.001);
    Object.assign(gait, { x: k.x, near: k.near, spin: k.spin });
    const covered = Math.hypot(dx, dz), rate = covered / dt, leap = rate > 3 || s > 0.5;
    const vx = damp(gait.vx, leap ? 0 : dx / dt, 140, s), vz = damp(gait.vz, leap ? 0 : dz / dt, 140, s), speed = Math.hypot(vx, vz);
    const pace = clamp(damp(gait.speed, leap ? 0 : clamp(rate / 0.45, 0, 1), 260, s), 0, 1);
    const cycle = 0.42 + 0.56 * pace, cos = Math.cos(k.spin), sin = Math.sin(k.spin), sure = clamp(speed / 0.25, 0, 1) / (speed + 1e-5);
    const ahead = clamp((-vx * sin - vz * cos) * sure, -1, 1); // 1 walking forwards, -1 backwards
    const ground = (at) => FLOOR * Math.max(0, at);

    legs.forEach((leg) => {
      leg.x = k.x + leg.home.x * (1 - 0.3 * pace) * cos + leg.home.z * sin; // where the foot belongs
      leg.z = -k.near - leg.home.x * (1 - 0.3 * pace) * sin + leg.home.z * cos;
      if (leap || !leg.spot) leg.spot = { x: leg.x, z: leg.z, yaw: k.spin };
    });
    const astray = legs.some((leg) => leg.from || Math.hypot(leg.spot.x - leg.x, leg.spot.z - leg.z) > 0.03 || Math.abs(leg.spot.yaw - k.spin) > 0.2);
    if (k.march !== undefined) gait.phase = k.march; // the show: his feet keep time with the score
    else if (!leap) gait.phase += Math.max(covered / cycle, astray ? Math.min(1, 0.9 * (1 - pace) + Math.abs(turned / dt) * 0.3) * s : 0);

    // The coat is a loose spring: it lags behind him, swings through and settles.
    for (const [axis, goal, low] of [["x", -0.1 * vx, 0.16], ["z", -0.16 * vz, 0.14]]) {
      const c = cloth[axis], time = Math.min(s, 0.033);
      c[1] += (-46 * (c[0] - clamp(goal, -low, low)) - 5.5 * c[1]) * time;
      c[0] += c[1] * time;
    }
    const turn = gait.phase * Math.PI * 2, idle = 1 - pace;
    gait.swing = damp(gait.sway, Math.cos(turn + 0.08) * pace * ahead, 120, s); // sprung, so his arms never start or stop with a jerk
    damp(gait.trail, gait.swing, 300, s);
    gait.pace = pace;
    gait.side = Math.cos(turn - 0.9 * Math.PI) * pace;
    look.shared.beat.value = turn;
    let height = Infinity;
    legs.forEach((leg) => {
      const u = (gait.phase + leg.late) % 1, { spot } = leg;
      let up = 0, pitch = 0;
      if (u < STANCE) {
        const v = u / STANCE;
        if (leg.from && pace > 0.12) made.onStep?.(pace, k.near, leg.hip.x); // heel down
        leg.from = null;
        pitch = v < 0.18 ? 0.26 * (1 - v / 0.18) ** 2 : v > 0.6 ? -0.62 * ease((v - 0.6) / 0.4) : 0;
      } else {
        const v = (u - STANCE) / (1 - STANCE), m = v * v * v * (v * (6 * v - 15) + 10);
        leg.from ??= { ...spot };
        const lead = (k.march !== undefined ? 1.95 * Math.min(1, speed / 0.12) : cycle * sure) * (STANCE / 2 + (1 - STANCE) * (1 - v)); // in the show two steps take two beats
        spot.x = leg.from.x + (leg.x + vx * lead - leg.from.x) * m;
        spot.z = leg.from.z + (leg.z + vz * lead - leg.from.z) * m;
        spot.yaw = leg.from.yaw + (k.spin - leg.from.yaw) * m;
        up = (0.04 + 0.08 * pace) * Math.sin(Math.PI * v) ** 2;
        pitch = -0.62 * (1 - ease(Math.min(1, v * 1.5))) + 0.26 * ease(clamp((v - 0.45) / 0.55, 0, 1));
      }
      pitch *= pace * (ahead > 0 ? ahead : -0.3 * ahead);
      const yaw = spot.yaw - k.spin, x0 = spot.x - k.x, z0 = spot.z + k.near;
      leg.at ??= V(0, 0, 0);
      leg.at.set(x0 * cos - z0 * sin, leg.home.y + up + Math.max(0, pitch) * 0.045 + ground(spot.z) - ground(-k.near), x0 * sin + z0 * cos);
      Object.assign(leg, { pitch, yaw, down: Math.max(0, -pitch) });
      // his hips ride as high as the longer reach allows
      const long = (leg.along[0].length() + leg.along[1].length()) * 0.992, out = Math.hypot(leg.at.x - leg.hip.x, leg.at.z - leg.hip.z);
      height = Math.min(height, leg.at.y + Math.sqrt(Math.max(0.01, long * long - out * out)) - leg.hip.y);
    });

    const lean = Math.cos(turn - 0.6 * Math.PI) * pace, rest = Math.sin(k.time * 0.42) * idle;
    hips.position.copy(hipsHome);
    hips.position.x += lean * 0.031 + rest * 0.014;
    const top = hipsHome.y - 0.004 - pace * (0.026 + 0.015 * (1 + Math.cos(2 * turn - 1))); // sinks as a foot lands, rises over the standing leg
    hips.position.y = damp(gait.height, clamp(height, top - 0.035, top), 130, s);
    gait.fall = Math.cos(2 * turn - 1.4) * pace;
    hips.rotation.set(0, gait.swing * 0.19, lean * -0.068 + rest * 0.022);
    legs.forEach((leg) => {
      p.copy(leg.hip).applyQuaternion(hips.quaternion).add(hips.position);
      // The heel comes up around the ball of the foot, as far as the step wants or the leg needs.
      const long = (leg.along[0].length() + leg.along[1].length()) * 0.996;
      let { down } = leg;
      const behind = ease(clamp((leg.at.z - p.z + 0.02) / 0.16, 0, 1)); // only the leg he leaves behind rises on its toes
      for (let i = 0; i < 6; i++) {
        const roll = FOOT * (1 - Math.cos(down)) + RISE * Math.sin(down);
        d.copy(leg.at).sub(p).add(z.set(-roll * Math.sin(leg.yaw), FOOT * Math.sin(down) - RISE * (1 - Math.cos(down)), -roll * Math.cos(leg.yaw)));
        const short = d.length() - long;
        if (short < 0.0005 || behind < 0.001) break;
        down = Math.min(1.1, down + (behind * short) / FOOT);
      }
      pole.set(leg.hip.x * 0.6 - Math.sin(leg.yaw) * 0.5, 0.1, -1);
      bend(leg.along);
      look.shared.knees.value.setComponent(leg.late ? 1 : 0, -(p.z + elbow.z)); // the coat gives way to his knees
      leg.upper.quaternion.copy(hips.quaternion).invert().multiply(qu);
      leg.lower.quaternion.copy(qu).invert().multiply(ql);
      leg.foot.quaternion.copy(ql).invert().multiply(q.setFromEuler(e.set(down > 0 ? -down : leg.pitch, leg.yaw, 0, "YXZ")));
      leg.toe.rotation.x = down * 0.9;
    });
    e.order = "XYZ";
  }

  // Puts the wrist on its target with the elbow out and down. Weights and changes of target are sprung, so a hand never jumps.
  function reach(arm, name, weight, s, snap = 0) {
    const { s: side } = arm, mirror = (v, out) => out.set(v.x * side, v.y, v.z);
    const w = clamp(damp(arm.weight, weight, 380, s), 0, 1), next = weight > 0.01 ? name : w < 0.001 ? null : arm.goal;
    if (next !== arm.goal) {
      arm.swap = Boolean(arm.last);
      arm.was.copy(arm.turn);
      arm.change = arm.goal && next && w > 0.05 ? [1, 0] : [0, 0];
      arm.goal = next;
    }
    const g = HANDS[arm.goal] ?? HANDS.rest, late = damp(arm.change, 0, 950, s), time = look.shared.time.value;
    const flourish = g.sway ? Math.sin(time * 8.5 + 0.5) * -0.22 : 0;
    if (g.fingers) {
      mirror(g.fingers, x).normalize().multiplyScalar(side);
      mirror(g.palm, y).negate();
      y.addScaledVector(x, -y.dot(x)).normalize();
      z.crossVectors(x, y);
      qh.setFromRotationMatrix(m.makeBasis(x, y, z));
      if (flourish) qh.premultiply(q.setFromEuler(e.set(0, 0, flourish)));
    }
    if (g.grip) {
      // The gap between his thumb and fingertips, measured in the hand itself, is laid on the edge of the hat.
      m.copy(arm.hand.matrixWorld).invert();
      const [index, middle, thumb] = arm.tips.map((tip) => tip.localToWorld(V(0.02 * side * (tip === arm.tips[2] ? 0.75 : 1), 0, tip === arm.tips[2] ? -0.014 : 0)).applyMatrix4(m));
      arm.pinch.copy(index).add(middle).multiplyScalar(0.25).addScaledVector(thumb, 0.5);
      d.copy(g.grip).setX(g.grip.x * side).applyMatrix4(m.multiplyMatrices(inverse, hat.matrixWorld)).sub(x.copy(arm.pinch).multiplyScalar(arm.hand.scale.x).applyQuaternion(qh));
    } else mirror(g.at, d);
    goalTurn.copy(qh);
    if (g.sway) d.x += Math.sin(time * 8.5) * g.sway;
    // A free arm is a pendulum: it swings from the shoulder against the legs, and the forearm follows a moment later.
    const back = gait.swing * side, front = 0.5 - 0.5 * gait.trail[0] * side, [la, lb] = arm.along.map((v) => v.length());
    const from = 0.03 - 0.24 * back, fore = from + 0.27 + 0.2 * front * front;
    where(arm.upper, p);
    p.x = HANDS.rest.at.x * side - 0.03 * front * gait.pace * side + Math.sin(time * 0.8 + side) * 0.003;
    p.y -= la * Math.cos(from) + lb * Math.cos(fore);
    p.z -= la * Math.sin(from) + lb * Math.sin(fore);
    const other = arms[side > 0 ? 1 : 0].weight[0]; // while one hand works, the other draws back and closes a little
    p.z += 0.045 * other;
    p.y += 0.02 * other;
    arm.at.lerpVectors(p, d, w);
    arm.at.y += made.stress * 0.02 * w * (g.grip || g === HANDS.watch ? 0 : 1); // the hand rides on his words
    arm.at.z -= Math.sin(w * Math.PI) * 0.12; // round the chest, not through it
    arm.at.x += Math.sin(w * Math.PI) * (g.round ?? 0.05) * side;
    if (!g.grip && g !== HANDS.watch) arm.at.add(z.set(Math.sin(time * 0.9 + side), Math.sin(time * 1.3 + side * 2), Math.sin(time * 0.7)).multiplyScalar(0.0035 * w)); // no living hand is ever quite still
    if (late > 0.001) arm.at.x += Math.sin(Math.PI * clamp(late, 0, 1)) * (g.grip ? 0.12 : 0.02) * side; // round his face, not across it
    // A change of mind keeps the hand's momentum: what is left of the old movement fades into the new one.
    arm.off.forEach((off, i) => {
      if (arm.swap) [off[0], off[1]] = [arm.last.getComponent(i) - arm.at.getComponent(i), arm.pace.getComponent(i)];
      arm.at.setComponent(i, arm.at.getComponent(i) + damp(off, 0, 620, s));
    });

    // Fingers are soft: they trail behind the hand as it moves, and settle after it stops.
    const speed = arm.last && s > 0 ? arm.pace.subVectors(arm.at, arm.last).divideScalar(s).dot(x.set(0, 1, 0).applyQuaternion(arm.turn)) : 0; // towards the back of the hand
    (arm.last ??= V(0, 0, 0)).copy(arm.at);
    const drag = damp(arm.drag, clamp(speed * 0.55) * 0.42, 150, s);

    where(arm.upper, p);
    facing(arm.shoulder, qp);
    d.subVectors(arm.at, p);
    pole.set(side * (0.08 + 0.77 * w), -1 + 0.4 * (1 - w), 0.35 + 0.65 * (1 - w));
    pole.addScaledVector(x.copy(d).normalize(), -pole.dot(x)).normalize(); // the elbow swings round to its new place
    arm.elbow = arm.elbow ? arm.elbow.lerp(pole, 1 - Math.exp(-s / 0.11)) : pole.clone();
    pole.copy(arm.elbow);
    bend(arm.along);
    arm.upper.quaternion.copy(qp).invert().multiply(qu);
    arm.lower.quaternion.copy(qu).invert().multiply(ql);
    arm.turn.copy(ql);
    if (w < 1) arm.turn.premultiply(q.setFromAxisAngle(x.set(1, 0, 0), (gait.trail[0] - gait.swing) * side * 0.7 * (1 - w))); // a loose wrist trails the arm
    if (snap) arm.turn.premultiply(q.setFromAxisAngle(x.set(1, 0, 0), -0.32 * snap));
    if (g.fingers) arm.turn.slerp(goalTurn, ease(w)); // the wrist follows the arm
    if (arm.swap) arm.was.multiply(q.copy(arm.turn).invert());
    arm.swap = false;
    if (late > 0.001) arm.turn.premultiply(q.identity().slerp(arm.was, ease(clamp(late, 0, 1))));
    arm.turn.multiply(q.setFromAxisAngle(x.set(0, 0, 1), -side * drag * 0.45)); // and the wrist gives way first
    // A wrist bends about 60 degrees and no further; turning it along the forearm is free.
    arm.hand.quaternion.copy(ql).invert().multiply(arm.turn);
    if (!g.grip) {
      q.set(arm.hand.quaternion.x, 0, 0, arm.hand.quaternion.w).normalize();
      arm.hand.quaternion.multiply(qp.copy(q).invert());
      const bent = 2 * Math.acos(Math.min(1, Math.abs(arm.hand.quaternion.w)));
      if (bent > 0.6) arm.hand.quaternion.copy(qp.identity().slerp(arm.hand.quaternion, (0.6 + 0.45 * Math.tanh((bent - 0.6) / 0.45)) / bent));
      arm.hand.quaternion.multiply(q);
    }
    const curl = damp(arm.curl, HANDS.rest.curl + (g.curl - HANDS.rest.curl) * w, 280, s);
    const hold = damp(arm.hold, g.bends ? clamp((w - 0.86) / 0.13, 0, 1) * (late > 0.1 ? 0 : 1) : 0, 200, s), bends = HANDS.brim.bends, opposed = HANDS.brim.thumb; // the fingers close last
    const spread = 1 + (g.spread ?? 0) * w;
    // Every finger has its own spring, the index first and the little finger last, so the hand opens and closes in a wave.
    arm.fingers.forEach((finger, i) => {
      const call = g.call ? g.call * (0.5 + 0.5 * Math.sin(time * 4.6 - i * 0.55)) : 0;
      const goal = HANDS.rest.curl + (i * 0.035 + 0.1 * other - 0.05 * back) * (1 - w) + (g.curl + (g.each?.[i] ?? 0) + call - HANDS.rest.curl) * w - (g.grip ? 0.35 * Math.sin(Math.PI * w ** 3) : 0) + (i === 1 ? 0.85 * snap : 0) + (g.grip || g === HANDS.watch ? 0 : (0.55 * clamp(made.clutch * 1.6 - i * 0.2, 0, 1) - 0.12 * made.stress) * w) + drag * (0.7 + i * 0.16) + (g.grip ? 0 : i * 0.05 * w + 0.2 * Math.sin(Math.PI * clamp(late, 0, 1)) * w); // loose on the way, and closing from the little finger
      const own = damp(arm.each[i], goal, snap > 0 && i === 1 ? 45 : 220 + i * 65, s) + 0.03 * Math.sin(time * 1.1 + i * 0.8) + (g.grip ? 0 : 0.22 * made.fidget * Math.max(0, Math.sin(time * 9 - i * 1.1)));
      finger.forEach((j, n) => {
        const loose = own * ([0.7, 1.2, 0.82][n] + i * 0.05); // the middle joint bends most, and the hand closes from the little finger
        j.rotation.set(0, n ? 0 : (i - 1.4) * -0.07 * spread * side * (1 - 0.6 * hold) * (1 - 0.75 * clamp(own, 0, 1)), -side * (loose + (bends[n] * (1 + i * 0.05) - loose) * hold));
      });
    });
    const press = damp(arm.flick, (g.press ?? 0) * w * (1 - 0.6 * snap) - 0.3 * drag, 60, s);
    arm.thumb.forEach((j, n) => j.rotation.set(0, -side * ((n ? curl * 0.4 : 0.15 + curl * 0.5 + press * 0.5) * (1 - hold) + opposed[1] * hold), -side * (curl * 0.3 * (1 - hold) + (n ? 0.12 : opposed[0]) * hold)));
  }

  const made = {

    // `k` is one moment: angles in radians, `near` in metres towards the visitor, the rest 0 to 1.
    draw(k, s) {
      const t = k.time;
      look.shared.time.value = t;
      look.shared.shade.value = k.shade;
      look.shared.veil.value = k.veil;
      look.shared.chest.value = k.breath * 0.5 + k.inhale * 2.2 + k.laugh * 0.8 * k.shake;
      look.shared.gone.value = k.gone;
      turning.rotation.set(0, k.spin, 0);
      turning.position.set(k.x + Math.sin(t * 0.6) * 0.004, Math.max(0, -k.near) * FLOOR, -k.near); // rises as he steps back, so his feet come into view
      frame(k);
      walk(k, s);
      model.position.y = k.breath * 0.0022;
      const lead = arms[0].weight[0] - arms[1].weight[0]; // a reach starts in the chest: that shoulder comes forward, the head stays
      const counter = gait.swing * -0.15; // shoulders turn against the hips, and the head stays on you
      spine.forEach((b, i) => b.rotation.set(-0.018 * gait.pace - 0.007 * (gait.fall ?? 0) + k.bow * -0.33 + (i === 2 ? k.breath * 0.008 + k.laugh * 0.03 * k.shake + k.inhale * 0.09 - k.stress * 0.03 : 0), k.body / 3 + counter * 0.62 + lead * 0.055, k.tilt * 0.12 - hips.rotation.z * 0.45));
      neck.rotation.set(-k.nod * 0.4 + 0.03 * gait.pace + 0.016 * (gait.fall ?? 0), k.turn * 0.4 + gait.swing * 0.06 - lead * 0.08, k.tilt * 0.4);
      head.rotation.set(-k.nod * 0.6, k.turn * 0.6 + gait.swing * 0.07 - lead * 0.08, k.tilt * 0.6);
      const freed = ease(clamp((k.lift - 0.01) / 0.1, 0, 1));
      crown.scale.set(0.8 + 0.2 * freed, 0.92 + 0.08 * freed, 0.92 + 0.08 * freed); // his hair springs up once the hat lets go of it
      hat.rotation.set(-k.hat * 0.9, 0, k.hat * -0.16);
      hat.position.copy(hatHome).add(p.set(k.hat * 0.012, k.lift - k.drop, -k.hat * 0.01));
      look.shared.swing.value = k.swing + gait.side * 0.5;
      look.shared.lamps.value.set(k.lampL, k.lampR);
      look.shared.cloth.value.set(cloth.x[0] + gait.side * 0.03 + k.swing * 0.08, cloth.z[0], gait.pace);
      arms.forEach(({ shoulder, s, weight }) => (shoulder.rotation.set(0, gait.swing * -0.07, s * (k.breath * 0.016 + k.inhale * 0.09 + weight[0] * 0.09 + k.laugh * 0.05 * (0.5 + 0.5 * k.shake))))); // the collarbone follows the arm
      turning.updateMatrixWorld(true);
      inverse.copy(model.matrixWorld).invert();
      made.fidget = k.fidget ?? 0;
      made.stress = k.stress ?? 0;
      made.clutch = k.clutch ?? 0;
      reach(arms[0], k.right[0], k.right[1], s, k.right[0] === "snap" ? k.snap : 0);
      reach(arms[1], k.left[0], k.left[1], s);

      const held = arms[1].goal === "fan" ? arms[1].weight[0] : 0;
      fan.visible = held > 0.2 && k.gone < 0.1;
      fan.matrix.copy(fanHold).scale(p.setScalar(0.031 * clamp((held - 0.2) * 1.6, 0.01, 1))).setPosition(-0.1, 0.012, 0);
      fan.children.forEach((card, i) => (card.rotation.z = (1 - i) * 0.4 * clamp((held - 0.55) * 2.4, 0, 1)));

      watch.pose(k, arms[1].hand);

      orb.visible = k.orb > 0.01;
      if (orb.visible) {
        orb.position.setFromMatrixPosition(arms[0].hand.matrixWorld).add(p.set(-0.045, 0.075 + 0.05 * k.orb + 0.008 * Math.sin(t * 2.6), -0.06));
        orb.scale.setScalar((0.15 + 0.02 * Math.sin(t * 9)) * k.orb);
      }

      look.shared.blink.value = k.blink;
      look.shared.smirk.value = k.smirk;
      for (const key of ["stretch", "press", "bite", "open", "brow", "wide", "wink", "pucker", "sad", "grin"]) look.shared[key].value = k[key];
      embers.visible = k.gone > 0.001 && k.gone < 0.999;
      look.shared.gaze.value.set(...k.gaze);
      lens.opacity = (0.1 + 0.04 * Math.sin(t * 2.1) + k.flash * 0.55) * (1 - k.gone);
      look.shared.rim.value.setRGB(1, 0.36 + 0.12 * k.flash, 0.16 + 0.06 * k.flash);
      renderer.render(scene, camera);
    },
    dispose() {
      sized.disconnect();
      watch.dispose();
      model.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [o.material].flat().forEach((made) => { made.map?.dispose(); made.dispose(); }); } });
      orb.material.map.dispose();
      orb.material.dispose();
      renderer.dispose();
    },
  };
  look.shared.gone.value = 0;
  await warm(renderer, scene, camera); // scrolling to him does not hitch
  return made;
}
