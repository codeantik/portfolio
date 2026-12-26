// The night of the site, for a camera: its sky, moon and fog, its rooftops, the back of its cards, and its lettering.
// Everything is a pure function of time, so any frame can be drawn on its own.
import * as THREE from "three";

export const W = 2560, H = 1440, FPS = 30, INK = "#150c18", PAPER = "#e4deea", BLOOD = "#b8102c", BRIGHT = "#ff5c6c", GAS = "#cede62", MIST = "#c8bad6";
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, span = (t, at, dur) => clamp((t - at) / dur);
export const out = (x) => 1 - (1 - x) ** 4, into = (x) => x ** 3, smooth = (x) => x * x * (3 - 2 * x), back = (x, s = 1.7) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
export const rand = (i, n = 0) => { const x = Math.sin(i * 127.1 + n * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
/** Several pages render the film side by side, so chance has to fall the same way in each: call it before anything that uses Math.random. */
export const reseed = (seed) => { Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; };
export const el = (w, h, draw) => { const c = Object.assign(document.createElement("canvas"), { width: Math.ceil(w), height: Math.ceil(h) }); draw?.(c.getContext("2d"), c.width, c.height); return c; };
export const canvas = el(W, H), g = canvas.getContext("2d", { alpha: false });
export async function image(src) { const i = new Image(); i.src = src; await i.decode(); return i; }

reseed(11);
const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
gl.setSize(W, H, false); gl.autoClear = false; gl.setClearColor(0, 0);
const paint = (texture) => Object.assign(texture, { anisotropy: 8, needsUpdate: true });

// ---------- the sky, with the shaders of app/components/helper/anime-stage.jsx
const smoke = (() => {
  const size = 256, data = new Uint8Array(size * size * 4), soft = (t) => t * t * (3 - 2 * t);
  const layers = [[8, 0.5], [16, 0.27], [32, 0.15], [64, 0.08]].map(([n, k]) => ({ n, k, grid: Float32Array.from({ length: n * n }, Math.random) }));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0;
    for (const { n, k, grid } of layers) { const u = x / size * n, w = y / size * n, a = Math.floor(u), b = Math.floor(w), c = (a + 1) % n, d = (b + 1) % n, fx = soft(u - a), fy = soft(w - b); v += k * ((grid[b * n + a] * (1 - fx) + grid[b * n + c] * fx) * (1 - fy) + (grid[d * n + a] * (1 - fx) + grid[d * n + c] * fx) * fy); }
    data.fill(v * 255, (y * size + x) * 4, (y * size + x) * 4 + 4);
  }
  return paint(Object.assign(new THREE.DataTexture(data, size, size), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }));
})();
const FBM = "uniform sampler2D smoke; uniform float time; float fbm(vec3 p){ return .5*(texture2D(smoke,p.xy/8.+p.z*vec2(.21,.13)).r+texture2D(smoke,p.yx/8.*vec2(1.,-1.)+.37-p.z*vec2(.11,.17)).r); }";
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const sheet = (body, uniforms) => { const material = new THREE.ShaderMaterial({ uniforms: { smoke: { value: smoke }, time: { value: 0 }, ...uniforms }, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 p; void main(){ p=vec2(uv.x*2560.,(1.-uv.y)*1440.); gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: `varying vec2 p; ${FBM} ${body}` }), scene = new THREE.Scene(); scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)); return { scene, u: material.uniforms }; };
const sky = sheet(`uniform vec3 moon; uniform vec2 pan; uniform float glow, low, phase;
  void main(){
    float y=smoothstep(.15,.95,1.-p.y/1440.); vec3 c=mix(vec3(.32,.07,.17)*low,vec3(.050,.028,.063),y);
    c+=vec3(.13,.03,.09)*smoothstep(.45,.8,fbm(vec3((p+pan*.2)*vec2(.0035,-.0035)+vec2(time*.03,0.),time*.04)));
    vec2 q=(p-moon.xy)/moon.z; float d=length(q);
    c+=vec3(.95,.12,.14)*glow*.62*pow(max(0.,1.-d/2.5),2.2);
    if(d<1.02 && moon.z>1.){
      vec3 n=vec3(q.x,-q.y,sqrt(max(0.,1.-d*d))); float a=time*.05, light=dot(n,normalize(vec3(-.35,.5,.8)));
      vec3 m=mix(vec3(.34,.02,.10),vec3(.70,.05,.17),smoothstep(.312,.328,light)); m=mix(m,vec3(.88,.14,.26),smoothstep(.792,.808,light));
      vec3 s=vec3(n.x*cos(a)+n.z*sin(a),n.y,n.z*cos(a)-n.x*sin(a)); m*=mix(1.,.62,smoothstep(.50,.56,fbm(s*2.6+3.)));
      float dark=smoothstep(.99,1.01,length(q-vec2(phase*2.1,-phase*.35))); m=mix(vec3(.075,.03,.07),m,phase<-1.5?1.:dark);
      c=mix(c,m*mix(.25,1.,glow),1.-smoothstep(1.-1.6/moon.z,1.,d));
    }
    gl_FragColor=vec4(c,1.);
  }`, { moon: { value: new THREE.Vector3() }, pan: { value: new THREE.Vector2() }, glow: { value: 1 }, low: { value: 1 }, phase: { value: -9 } });
const fog = sheet(`uniform float amount, top; uniform vec2 pan; uniform vec3 tint;
  void main(){ vec2 q=(p+pan)*vec2(.0021,-.0036); float n=fbm(vec3(q+vec2(time*.05,0.),time*.07))*.6+fbm(vec3(q*1.9+7.+vec2(-time*.03,0.),time*.05))*.4;
    float a=smoothstep(.36,.74,n)*smoothstep(top,1.35,p.y/1440.)*amount; a=clamp(a,0.,1.); gl_FragColor=vec4(tint*a,a); }`, { amount: { value: 1 }, top: { value: 0.3 }, pan: { value: new THREE.Vector2() }, tint: { value: new THREE.Color(0.76, 0.68, 0.8) } });
const run = (what, camera) => { gl.clear(); gl.render(what, camera); };
/** Sky and moon over the whole picture. `phase` slides a shadow across the moon: 0 new, 1 full. */
export function drawSky(t, { moon = [W / 2, 640, 560], glow = 1, low = 1, phase, pan = [0, 0] } = {}) { const { u } = sky; u.time.value = t; u.moon.value.set(...moon); u.pan.value.set(...pan); u.glow.value = glow; u.low.value = low; u.phase.value = phase ?? -9; run(sky.scene, flat); g.drawImage(gl.domElement, 0, 0); }
/** A bank of fog in front of whatever is already drawn. `top` is where it starts, as a share of the height. */
export function drawFog(t, amount = 0.7, top = 0.35, pan = [0, 0], tint = [0.76, 0.68, 0.8]) { if (amount <= 0) return; const { u } = fog; u.time.value = t; u.amount.value = amount; u.top.value = top; u.pan.value.set(...pan); u.tint.value.setRGB(...tint, THREE.NoColorSpace); run(fog.scene, flat); g.drawImage(gl.domElement, 0, 0); }

// ---------- rooftops, from app/components/helper/night.jsx (1440 wide there)
const BLOCKS = [[0, 90, 96, 26], [90, 60, 132, 0], [150, 110, 84, 34], [260, 70, 118, 22], [330, 120, 70, 0], [450, 80, 60, 24], [530, 130, 44, 0], [660, 110, 40, 18], [770, 120, 50, 0], [890, 90, 62, 26], [980, 110, 74, 0], [1090, 70, 110, 30], [1160, 100, 88, 0], [1260, 80, 128, 28], [1340, 100, 100, 0]];
const FAR = new Path2D("M0 460V150H50V120H96V150H150V96L176 60L202 96V140H280V108H330V140H420V84H434V40L446 10L458 40V84H472V140H560V112H620V136H700V100L726 70L752 100V136H850V104H910V130H980V74H994V96H1040V130H1120V90L1150 52L1180 90V126H1270V98H1330V130H1440V460Z");
const NEAR = new Path2D(BLOCKS.map(([x, w, h, r]) => `M${x} 460V${230 - h}L${x + w / 2} ${230 - h - r}L${x + w} ${230 - h}V460ZM${x + w * 0.7} ${230 - h}v-26h12v26Z`).join("") + "M196 260V60H190V52H200L223 6L246 52H256V60H250V260Z");
const WINDOWS = BLOCKS.flatMap(([x, w, h], i) => [0.22, 0.52].map((at, j) => [x + w * at, 244 - h + ((i * 7 + j * 11) % 20), i * 2 + j]));
/** `lit` is the share of windows that are lit, from left to right, or a function that says how bright window i is; `y` moves the skyline down. */
export function ridge(far, { y = 0, scale = W / 1440, lit = 0, color, x = 0 } = {}) {
  g.save(); g.translate(x + W / 2 - 720 * scale, H - 260 * scale + y); g.scale(scale, scale); g.fillStyle = color ?? (far ? "#3a1430" : "#0d0710"); g.fill(far ? FAR : NEAR);
  if (!far) { WINDOWS.forEach(([wx, wy], i) => { const k = lit.call ? lit(i) : clamp(lit * WINDOWS.length - i); if (!k) return; g.globalAlpha = 0.9 * k; g.shadowColor = GAS; g.shadowBlur = 26 * scale * k; g.fillStyle = GAS; g.fillRect(wx, wy, 9, 14); }); g.shadowBlur = 0; if (lit && !lit.call) { g.globalAlpha = clamp(lit * 6); g.fillStyle = GAS; g.beginPath(); g.arc(223, 82, 17, 0, 7); g.fill(); g.strokeStyle = "#0d0710"; g.lineWidth = 3; g.beginPath(); g.moveTo(223, 70); g.lineTo(223, 82); g.lineTo(231, 86); g.stroke(); } }
  g.restore();
}
// ---------- the deck of the site, and lettering
export const FONT = '"Grenze Gotisch"', BODY = "Grenze";
/** Pointed rays around a middle, every other one shorter. */
export const rays = (c, count, from, to, short = to * 0.86) => { c.beginPath(); for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2, r = i % 2 ? to : short; c.moveTo(Math.cos(a) * from, Math.sin(a) * from); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); };
export const eyeArt = (c, r, { open = 1, white = PAPER, iris = BLOOD, pupil = INK, line = INK, look: dx = 0 } = {}) => { c.save(); c.strokeStyle = c.fillStyle = line; c.lineWidth = r * 0.045; rays(c, 36, r * 1.18, r * 1.7); const lid = new Path2D(`M${-r} 0Q0 ${-r * 1.15 * open} ${r} 0Q0 ${r * 1.15 * open} ${-r} 0Z`); c.save(); c.clip(lid); c.fillStyle = white; c.fillRect(-r, -r, 2 * r, 2 * r); c.fillStyle = iris; c.beginPath(); c.arc(dx * r * 0.35, 0, r * 0.38, 0, 7); c.fill(); c.fillStyle = pupil; c.beginPath(); c.arc(dx * r * 0.35, 0, r * 0.15, 0, 7); c.fill(); c.restore(); c.lineWidth = r * 0.07; c.stroke(lid); c.restore(); };
/** A card of the site's deck: double crimson line, numeral, art, title. `draw(c)` paints with the middle of the card at 0,0. Pass `on` to repaint a live one. */
export const face = (numeral, title, draw, { paper = PAPER, ink = INK, line = BLOOD, size = 58, top = 84, on } = {}) => {
  const card = on ?? el(1040, 1760), c = card.getContext("2d"); c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = paper; c.fillRect(0, 0, 520, 880); c.strokeStyle = line; for (const [inset, w] of [[16, 14], [38, 4]]) { c.lineWidth = w; c.strokeRect(inset, inset, 520 - inset * 2, 880 - inset * 2); }
  c.fillStyle = ink; c.textAlign = "center"; c.font = `700 ${top}px ${FONT}`; if (numeral) c.fillText(numeral, 260, 128); c.font = `700 ${size}px ${FONT}`; if (title) c.fillText(title, 260, 812); c.translate(260, 440); draw?.(c); return card;
};
/** The back of every card: a net, and one tired, watching eye. */
export const BACK = face("", "", (c) => { c.save(); c.beginPath(); c.rect(-210, -390, 420, 780); c.clip(); c.strokeStyle = BLOOD; c.lineWidth = 2; for (let i = -880; i < 880; i += 44) { c.beginPath(); c.moveTo(-210, i - 440); c.lineTo(210, i - 20); c.moveTo(210, i - 440); c.lineTo(-210, i - 20); c.stroke(); } c.restore(); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 196, 0, 7); c.fill(); eyeArt(c, 104, { open: 0.72, line: PAPER, pupil: INK }); }, { paper: INK });

/** A line of lettering whose letters stand up one after another, as the chapter titles of the site do. */
export function words(text, x, y, size, { k = 1, color = PAPER, align = "left", font = FONT, weight = 700, gap = 0, shadow = 0.55, gone = 0 } = {}) {
  if (k <= 0 || gone >= 1) return 0; g.save(); g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${gap}px`; g.textBaseline = "alphabetic"; const total = g.measureText(text).width, left = x - (align === "center" ? total / 2 : align === "right" ? total : 0), n = text.length; g.fillStyle = color; g.shadowColor = `rgba(13,7,16,${shadow})`; g.shadowBlur = size * 0.22; g.shadowOffsetY = size * 0.03;
  if (k >= 1 && !gone) g.fillText(text, left, y);
  else [...text].forEach((ch, i) => { const q = out(clamp(k * (n * 0.55 + 6) / 6 - i * 0.55 / 6)), r = 1 - into(clamp(gone * 1.6 - i / n * 0.6)); if (q <= 0 || r <= 0 || ch === " ") return; const at = left + g.measureText(text.slice(0, i + 1)).width - g.measureText(ch).width; g.save(); g.globalAlpha *= clamp(q * 1.6) * r; g.translate(at, y + (1 - q) * size * 0.4 - (1 - r) * size * 0.3); g.scale(1, Math.max(0.02, q)); g.fillText(ch, 0, 0); g.restore(); });
  g.restore(); return total;
}
const noise = el(512, 512, (c) => { const d = c.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() + Math.random() - 1; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.abs(v) * 6; } c.putImageData(d, 0, 0); });
const edge = el(W / 4, H / 4, (c, w, h) => { const a = c.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.62); a.addColorStop(0, "rgba(8,3,10,0)"); a.addColorStop(1, "rgba(8,3,10,.62)"); c.fillStyle = a; c.fillRect(0, 0, w, h); });
/** Last thing on every frame: darker corners, and grain so that the dark never bands. */
export function finish(t) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(edge, 0, 0, W, H); const f = Math.round(t * FPS); g.save(); g.translate(-rand(f) * 512, -rand(f, 1) * 512); g.fillStyle = g.createPattern(noise, "repeat"); g.fillRect(0, 0, W + 512, H + 512); g.restore(); }
export const glow = (x, y, r, color, alpha = 1) => { if (alpha <= 0) return; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = alpha; const a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, color); a.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = a; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
