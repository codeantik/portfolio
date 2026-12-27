// The desk he talks from: his real resume, a red pencil that writes by itself, notes, and a tablet with his products on it.
// One unit is a point of the resume, so everything is life-size next to it. x runs right, y up the page, z towards the lens.
// A frame is the average of many, each with the lens, the lamp and the clock moved a little: that is what makes the blur and the shadows soft.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BACK, BLOOD, FPS, H, W, clamp, el, image, into, mix, out, rand, reseed, smooth, span } from "./stage.js";

const SAMPLES = +(new URLSearchParams(location.search).get("samples") ?? 24), FOV = 26;
const resume = await (await fetch("screens/resume.json")).json(), scan = await image("screens/resume.png"), PW = resume.width, PH = resume.height;
/** From a place on the page, in points from its top left, to a place on the desk. */
export const spot = (x, y) => [x - PW / 2, PH / 2 - y];
/** Where a phrase stands on the resume: [x, y, w, h]. It stops the film if the resume no longer says it. `after` skips to the words behind an earlier phrase. */
export function find(phrase, after = "") {
  const bare = (s) => s.replace(/^[(•]+|[.,;:)]+$/g, ""), list = resume.words, seek = (text, from) => { const want = text.split(" ").map(bare); for (let i = from; i <= list.length - want.length; i++) if (want.every((w, j) => bare(list[i + j][0]) === w)) return [i, want.length]; throw new Error(`The resume does not say "${text}"`); };
  const [i, n] = seek(phrase, after ? seek(after, 0)[0] : 0), hit = list.slice(i, i + n), x = Math.min(...hit.map((w) => w[1])), y = Math.min(...hit.map((w) => w[2])); return [x, y, Math.max(...hit.map((w) => w[1] + w[3])) - x, Math.max(...hit.map((w) => w[2] + w[4])) - y];
}

reseed(31);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }); renderer.setSize(W, H, false); renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, W / H, 60, 9000), aniso = renderer.capabilities.getMaxAnisotropy();
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture; scene.environmentIntensity = 0.1; }
scene.add(new THREE.HemisphereLight("#b9a6cc", "#2a0f1c", 0.42));
const texture = (c, color = true) => Object.assign(new THREE.CanvasTexture(c), { colorSpace: color ? THREE.SRGBColorSpace : THREE.NoColorSpace, anisotropy: aniso, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const lampAt = new THREE.Vector3(-820, 900, 1500), lamp = new THREE.SpotLight("#fff0e0", 2.95, 0, 0.44, 1, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0006; lamp.shadow.radius = 2; Object.assign(lamp.shadow.camera, { near: 400, far: 4200 }); scene.add(lamp, lamp.target);
// Moonlight through the window: red, and cut by the frame.
const pane = el(512, 512, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 512, 512); c.filter = "blur(5px)"; c.fillStyle = "#fff"; c.fill(new Path2D("M120 470V190Q256 -10 392 190V470Z")); c.fillStyle = "#000"; for (const [x, y, w, h] of [[246, 0, 20, 512], [100, 200, 312, 18], [100, 330, 312, 18]]) c.fillRect(x, y, w, h); });
const moon = new THREE.SpotLight("#ff2f4c", 1.5, 0, 0.34, 0.2, 0); moon.position.set(2300, 1500, 1700); moon.map = texture(pane); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0008; Object.assign(moon.shadow.camera, { near: 900, far: 5200 }); scene.add(moon, moon.target);

// ---------- materials
const smoothNoise = (w, h) => { const grid = Float32Array.from({ length: w * h }, Math.random); return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = smooth(x - a), v = smooth(y - b), at = (i, j) => grid[((j % h + h) % h) * w + ((i % w + w) % w)]; return mix(mix(at(a, b), at(a + 1, b), u), mix(at(a, b + 1), at(a + 1, b + 1), u), v); }; };
const pixels = (w, h, fn) => el(w, h, (c) => { const d = c.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const [r, g, b] = fn(x, y); d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); });
const n1 = smoothNoise(64, 64), n2 = smoothNoise(256, 256);
const wood = pixels(2048, 2048, (x, y) => { const plank = Math.floor(y / 512), wave = n1(x / 160 + plank * 17, y / 90) * 46, line = n2(x / 260 + plank * 31, (y + wave) / 7), fine = n2(x / 46 + plank * 9, y / 2.1), ring = 0.5 + 0.5 * Math.sin((y + wave * 1.6) / 11 + n1(x / 300, plank * 5) * 9), gap = y % 512 < 5 ? 0.25 : 1, k = (0.42 + 0.34 * line + 0.18 * fine + 0.16 * ring + 0.12 * rand(plank, 3)) * gap; return [74 * k, 36 * k, 40 * k]; });
const hide = pixels(1024, 1024, (x, y) => { const v = n2(x / 4, y / 4) * 0.5 + n2(x / 9 + 40, y / 9) * 0.5, k = 128 + 110 * (v - 0.5); return [k, k, k]; }), fibre = pixels(512, 512, (x, y) => { const k = 128 + 60 * (n2(x / 2, y / 2) - 0.5) + 40 * (n2(x / 7, y / 3) - 0.5); return [k, k, k]; });
const tile = (t, x, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const solid = (color, roughness = 0.6, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const paper = (map, more) => new THREE.MeshStandardMaterial({ map, roughness: 0.93, bumpMap: tile(texture(fibre, false), 3), bumpScale: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.5, ...more });
const add = (geometry, material, { cast = true, on = scene } = {}) => { const m = new THREE.Mesh(geometry, material); m.castShadow = cast; m.receiveShadow = true; on.add(m); return m; };
/** A sheet that does not lie quite flat: `z(u, v)` lifts it, with u and v from -1 to 1. */
const sheet = (w, h, z, n = 36) => { const s = new THREE.PlaneGeometry(w, h, n, n), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z(p.getX(i) / w * 2, p.getY(i) / h * 2)); s.computeVertexNormals(); return s; };

// ---------- what always lies here
{ const top = add(new THREE.PlaneGeometry(5200, 5200), solid("#ffffff", 0.5, { map: tile(texture(wood), 2.6), bumpMap: tile(texture(wood, false), 2.6), bumpScale: 1.4 }), { cast: false }); top.position.z = -9; top.rotation.z = Math.PI / 2; }
{ const mat = add(new RoundedBoxGeometry(860, 1130, 8, 4, 4), solid("#4a0d22", 0.7, { bumpMap: tile(texture(hide, false), 5, 6.5), bumpScale: 2.2 })); mat.position.z = -4.4;
  const seam = el(1024, 1346, (c, w, h) => { c.strokeStyle = "rgba(226,140,150,.75)"; c.lineWidth = 3; c.lineCap = "round"; c.setLineDash([13, 11]); c.strokeRect(20, 20, w - 40, h - 40); }); const s = add(new THREE.PlaneGeometry(860, 1130), new THREE.MeshStandardMaterial({ map: texture(seam), transparent: true, roughness: 0.8 }), { cast: false }); s.position.z = -0.25; }
{ // a deck of the site's own cards, not quite straight
  const back = paper(texture(BACK), { side: THREE.FrontSide }), edge = solid("#cfc6d4", 0.9); for (let i = 0; i < 9; i++) { const c = add(new THREE.BoxGeometry(198, 335, 2.2), [edge, edge, edge, edge, back, edge]); c.position.set(-585 + rand(i, 1) * 9, -330 + rand(i, 2) * 9, i * 2.4 - 7); c.rotation.z = 0.22 + (rand(i, 3) - 0.5) * (i === 8 ? 0.34 : 0.07); }
}
{ // tea, going cold
  const cup = new THREE.Group(), glaze = solid("#7c1329", 0.24, { envMapIntensity: 2.4, side: THREE.DoubleSide }), r = (a) => a.map(([x, y]) => new THREE.Vector2(x, y)); add(new THREE.LatheGeometry(r([[0, 0], [78, 0], [86, 6], [96, 60], [101, 150], [104, 222], [101, 226], [96, 221], [92, 150], [86, 40], [0, 34]]), 72), glaze, { on: cup });
  const tea = add(new THREE.CircleGeometry(95, 60), solid("#5b2a12", 0.12, { envMapIntensity: 2.5 }), { cast: false, on: cup }); tea.rotation.x = -Math.PI / 2; tea.position.y = 184; const grip = add(new THREE.TorusGeometry(56, 13, 18, 48, Math.PI * 1.15), glaze, { on: cup }); grip.position.set(98, 122, 0); grip.rotation.z = -Math.PI * 0.575; cup.rotation.x = Math.PI / 2; cup.rotation.y = 0; cup.position.set(-640, 420, -9); cup.rotateY(2.6); scene.add(cup);
  const saucer = add(new THREE.CylinderGeometry(168, 120, 14, 72), solid("#d9cfd8", 0.35)); saucer.rotation.x = Math.PI / 2; saucer.position.set(-640, 420, -4); cup.position.z = 3;
}

// ---------- his resume
export const page = new THREE.Group(); scene.add(page); page.position.z = 0.6;
const rise = (u, v) => 13 * clamp((Math.abs(u) + Math.abs(v) - 1.62) / 0.38) ** 2 * (u > 0 === v > 0 ? 1 : 0.45);
{ // Replace the omitted job block, including its dates, before mapping the page.
  const sheetImage = document.createElement("canvas");
  sheetImage.width = scan.width; sheetImage.height = scan.height;
  const ctx = sheetImage.getContext("2d");
  ctx.scale(scan.width / PW, scan.height / PH);
  ctx.drawImage(scan, 0, 0, PW, PH);
  const top = find("Full Stack Developer Intern")[1] - 5;
  const bottom = find("Projects", "Full Stack Developer Intern")[1] - 6;
  ctx.fillStyle = "white"; ctx.fillRect(0, top, PW, bottom-top);
  ctx.fillStyle = "#231931"; ctx.fillRect(45, top+9, PW-90, bottom-top-18);
  ctx.fillStyle = "#dcfa54"; ctx.font = "bold 14px monospace"; ctx.textAlign = "center";
  ctx.fillText("DESIGN    →    BUILD    →    SHIP    →    MAINTAIN", PW/2, (top+bottom)/2+5);
  const map = new THREE.Texture(sheetImage); Object.assign(map, { colorSpace: THREE.SRGBColorSpace, anisotropy: aniso, needsUpdate: true }); add(sheet(PW, PH, rise, 60), paper(map, { color: "#fbf7f2" }), { on: page }); }

/** Everything that makes a noise here, for the score: [what, from, to]. */
export const noises = [];
const things = [], live = []; // things move with the clock, live ones are repainted once a frame
/** Puts something on the desk. `pose(t, object)` places it, and hides it by returning false. */
export const put = (object, pose) => { scene.add(object); things.push((t) => { object.visible = pose(t, object) !== false; }); return object; };
/** A picture that is drawn again whenever `key(t)` changes. */
const picture = (w, h, key, draw) => { const c = el(w, h), map = texture(c); let last; live.push((t) => { const k = key(t); if (k === last) return; last = k; const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); draw(x, k, t); map.needsUpdate = true; }); return map; };
const grain = pixels(256, 256, () => [0, 0, 0]); { const c = grain.getContext("2d"), d = c.getImageData(0, 0, 256, 256); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.random() ** 3 * 235; c.putImageData(d, 0, 0); }

// ---------- the pencil and its marks
const strokes = [];
/** The red pencil goes over the resume between two moments: a "line" under the words or a "ring" around them. */
export function mark(kind, [x, y, w, h], from, to) {
  noises.push(["scratch", from, to]); const seed = strokes.length, path = [], wob = (i, s) => (n1(i / 7 + seed * 13, s + seed) - 0.5) * 2;
  if (kind === "line") { const n = Math.ceil(w / 1.2); for (let i = 0; i <= n; i++) path.push([x - 1 + (w + 3) * i / n, y + h + 0.2 + wob(i, 1) * 0.9 - i / n * 0.8]); }
  else { const n = 90, rx = w / 2 + 7, ry = h / 2 + 4.5; for (let i = 0; i <= n; i++) { const a = -2.2 - (i / n) * Math.PI * 2.16, k = 1 + 0.07 * (i / n) + wob(i, 2) * 0.03; path.push([x + w / 2 + Math.cos(a) * rx * k, y + h / 2 - Math.sin(a) * ry * k * -1]); } }
  const m = 14, S = 10, X = x - m, Y = y - m, cw = w + 2 * m, ch = h + 2 * m, along = (t) => smooth(span(t, from, to - from)) * (path.length - 1);
  const map = picture(cw * S, ch * S, (t) => Math.ceil(along(t)), (c, n) => { c.scale(S, S); c.translate(-X, -Y); c.lineCap = "round"; c.strokeStyle = "#c3102c"; for (let i = 0; i < n; i++) { c.lineWidth = 1.5 + 0.7 * n1(i / 5, seed + 7); c.globalAlpha = 0.95; c.beginPath(); c.moveTo(...path[i]); c.lineTo(...path[i + 1]); c.stroke(); } c.globalAlpha = 0.6; c.globalCompositeOperation = "destination-out"; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(grain, "repeat"); c.fillRect(0, 0, cw * S, ch * S); });
  const at = add(new THREE.PlaneGeometry(cw, ch), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.8 }), { cast: false, on: page }); [at.position.x, at.position.y] = spot(X + cw / 2, Y + ch / 2); at.position.z = 0.35;
  strokes.push({ from, to, tip: (t) => { const s = along(t), i = Math.min(Math.floor(s), path.length - 2), k = s - i, [a, b] = [path[i], path[i + 1]]; return spot(mix(a[0], b[0], k), mix(a[1], b[1], k)); } }); strokes.sort((a, b) => a.from - b.from);
}
/** A swipe of a highlighter over the words. */
export function swipe([x, y, w, h], from, dur = 0.24) {
  noises.push(["swipe", from, from + dur]); const S = 6, cw = w + 12, ch = h + 6, map = picture(cw * S, ch * S, (t) => Math.round(out(span(t, from, dur)) * 60), (c, k) => { c.fillStyle = "#fff"; c.fillRect(0, 0, cw * S, ch * S); if (!k) return; c.fillStyle = "#d3ea4e"; const r = (k / 60) * (cw - 4) * S; c.beginPath(); c.moveTo(10, 14); c.lineTo(8 + r, 8); c.lineTo(13 + r, ch * S - 12); c.lineTo(7, ch * S - 7); c.fill(); });
  const m = add(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ map, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, depthWrite: false, transparent: true }), { cast: false, on: page }); [m.position.x, m.position.y] = spot(x + w / 2, y + h / 2); m.position.z = 0.3;
}
{
  const pencil = new THREE.Group(), red = solid("#b3122c", 0.34, { envMapIntensity: 1.8, flatShading: true }), turned = (g, z) => { g.rotateX(Math.PI / 2); g.translate(0, 0, z); return g; };
  add(turned(new THREE.CylinderGeometry(10, 10, 430, 6), 253), red, { on: pencil }); add(turned(new THREE.CylinderGeometry(9.7, 3, 30, 24), 23.5), solid("#d9ab7c", 0.85), { on: pencil }); add(turned(new THREE.CylinderGeometry(3, 0.7, 9, 18), 4.5), solid("#c3102c", 0.5), { on: pencil }); add(turned(new THREE.CylinderGeometry(10.4, 10.4, 26, 6), 480), solid("#17101b", 0.4), { on: pencil });
  const axis = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  put(pencil, (t) => { // it writes; between two marks it hops; when there is nothing to do it leaves
    const next = strokes.find((s) => s.to + 0.12 >= t), last = strokes.findLast((s) => s.to + 0.12 < t), rest = ([x, y]) => [x + 330, y - 260, 330]; let p;
    if (next && t >= next.from) p = [...next.tip(t), 0.9];
    else { const a = last && last.tip(last.to), b = next && next.tip(next.from), gap = next && last ? next.from - last.to - 0.12 : 9;
      if (gap < 1.3) { const k = smooth(clamp((t - last.to - 0.12) / gap)); p = [mix(a[0], b[0], k), mix(a[1], b[1], k), 0.9 + Math.sin(Math.PI * k) * Math.min(70, 14 + Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.25)]; }
      else { const go = last ? smooth(span(t, last.to + 0.12, 0.6)) : 1, come = next ? smooth(clamp((t - next.from + 0.6) / 0.6)) : 0; if (go >= 1 && come <= 0) return false; const [k, from, away] = go < 1 ? [go, a, rest(a)] : [1 - come, b, rest(b)]; p = [mix(from[0], away[0], k), mix(from[1], away[1], k), 0.9 + away[2] * k]; } }
    pencil.position.set(...p); const sway = (n1(t * 5, 3) - 0.5) * 0.16; axis.set(Math.sin(0.86) * Math.cos(-0.62 + sway), Math.sin(0.86) * Math.sin(-0.62 + sway), Math.cos(0.86)); pencil.quaternion.setFromUnitVectors(up, axis);
  });
}

// ---------- paper that comes and goes
/** Paper on the desk, drawn by `draw(c, k)` on w by h points: it drops in at `from` and is lifted off at `to`. `key(t)` says when the drawing changes, `also(t, sheet)` moves it further. */
export function leaf({ x, y, z = 1.5, w = 190, h = 190, turn = 0, from, to = 1e9, key = () => 0, draw, scale = 5, curl = 16, seeThrough = false, also }) {
  noises.push(["pat", from, to]);
  const map = picture(w * scale, h * scale, key, (c, k, t) => { c.scale(scale, scale); draw(c, k, t); }), m = add(sheet(w, h, (u, v) => curl * clamp((0.2 - v) / 1.2) ** 2 * (1 + 0.5 * u) + 2.5 * clamp(Math.abs(u) - 0.8) * 5 * clamp(-v), 24), paper(map, seeThrough ? { transparent: true, alphaTest: 0.4 } : {}));
  return put(m, (t) => { if (t < from - 0.3 || t > to + 0.5) return false; const k = 1 - into(clamp((t - from + 0.3) / 0.3)), g = into(span(t, to, 0.5)); m.position.set(x + k * 60 + g * 260, y + k * 90 + g * 420, z + k * 420 + g * 640); m.rotation.set(-0.7 * k - 0.9 * g, 0.35 * k + 0.4 * g, turn + 0.3 * k - 0.4 * g); also?.(t, m); });
}
/** His handwriting: `c` in points. */
export const pen = (c, text, x, y, size, { color = "#1b1230", align = "center", weight = 700 } = {}) => { c.font = `${weight} ${size}px "Kalam"`; c.textAlign = align; c.fillStyle = color; c.fillText(text, x, y); };
/** Bare square of yellow-green note paper. */
export const note = (c, w = 190, h = 190) => { const a = c.createLinearGradient(0, 0, w * 0.2, h); a.addColorStop(0, "#c4d452"); a.addColorStop(0.16, "#d6e56c"); a.addColorStop(1, "#dcea7a"); c.fillStyle = a; c.fillRect(0, 0, w, h); };

/** A tablet whose screen is `screen`, a canvas of 1600 by 1000 that is redrawn whenever `key(t)` changes. */
export function tablet({ x, y, turn = 0, key, draw }) {
  const slab = new THREE.Group(); add(new RoundedBoxGeometry(716, 462, 15, 6, 7), solid("#19131d", 0.3, { metalness: 0.5, envMapIntensity: 2 }), { on: slab }); const map = picture(1600, 1000, key, draw), glass = add(new THREE.PlaneGeometry(684, 427.5), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.4, 1.38, 1.42) }), { on: slab, cast: false }); glass.position.z = 7.7; slab.position.set(x, y, 0); slab.rotation.z = turn; scene.add(slab);
}

// ---------- the lens
const one = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false }), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fragment, uniforms, more) => { const material = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: "varying vec2 p; void main(){ p=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: `uniform sampler2D map; uniform float k; varying vec2 p; void main(){ ${fragment} }`, ...more }), s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)); return s; };
const gather = pass("gl_FragColor=vec4(texture2D(map,p).rgb*k,1.);", { map: { value: one.texture }, k: { value: 1 / SAMPLES } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
// Bright paper rolls off instead of clipping; a trace of noise keeps the dark from banding.
const develop = pass("vec3 c=texture2D(map,p).rgb; vec3 x=max(c-.72,0.); c=min(c,.72)+.28*x/(x+.28); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.);", { map: { value: sum.texture }, k: { value: 1 } });
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3();
/** Films the desk at t. `view(t)` is { x, y, wide, tilt, yaw, roll, lens }: the point in focus, how many points of desk the picture spans there, and how far the lens is open. */
export function film(t, view) {
  for (const paint of live) paint(t);
  renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < SAMPLES; i++) {
    const at = t + (halton(i + 1, 2) - 0.5) * 0.5 / FPS, v = view(at), far = v.wide / 2 / (Math.tan(FOV * Math.PI / 360) * W / H), r = Math.sqrt(halton(i + 1, 3)) * (v.lens ?? 7) * v.wide / 500, a = halton(i + 1, 5) * Math.PI * 2;
    for (const move of things) move(at);
    aim.set(v.x, v.y, v.z ?? 0); eye.set(Math.sin(v.yaw ?? 0) * Math.sin(v.tilt), -Math.cos(v.yaw ?? 0) * Math.sin(v.tilt), Math.cos(v.tilt)).multiplyScalar(far).add(aim); camera.up.set(Math.sin(v.roll ?? 0), Math.cos(v.roll ?? 0), 0); camera.position.copy(eye); camera.lookAt(aim); camera.updateMatrix(); side.setFromMatrixColumn(camera.matrix, 0); over.setFromMatrixColumn(camera.matrix, 1);
    camera.position.addScaledVector(side, Math.cos(a) * r).addScaledVector(over, Math.sin(a) * r); camera.lookAt(aim); camera.setViewOffset(W, H, halton(i + 1, 7) - 0.5, halton(i + 1, 11) - 0.5, W, H);
    lamp.target.position.set(mix(60, v.x, 0.7), mix(0, v.y, 0.7), 0); const b = halton(i + 1, 13) * 6.283, q = Math.sqrt(halton(i + 1, 17)) * 95; lamp.position.copy(lampAt).add(lamp.target.position); lamp.position.x += Math.cos(b) * q; lamp.position.y += Math.sin(b) * q; moon.target.position.set(v.x * 0.8 + 90, v.y * 0.8 + 60, 0); moon.position.set(2300 + Math.cos(b) * q * 0.7 + v.x * 0.8, 1500 + Math.sin(b) * q * 0.7 + v.y * 0.8, 1700);
    renderer.setRenderTarget(one); renderer.setClearColor(0x0a060c, 1); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(sum); renderer.render(gather, flat);
  }
  renderer.setRenderTarget(null); renderer.render(develop, flat); return renderer.domElement;
}
