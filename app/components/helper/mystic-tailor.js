import * as THREE from "three";
import { breathe } from "./breathe";

// Fits the model before it is dressed: legs, sleeves, trousers and shoes in proportion to his head.
// Points and joints are moved together in the pose he was built in, in metres, looking down -Z.
export const SOLES = -0.26; // the ground under his shoes
const step = (v, a, b) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const shorten = (y) => (y < 1 ? 1 - (1 - y) * 0.932 : y); // legs of a real man, not of a drawing

const longer = (x) => (x < 0.68 ? x : x < 0.75 ? 0.68 + (x - 0.68) * 1.2 : 0.764 + (x - 0.75) * 1.03); // the palm of a grown man, and fingers a little longer than it

const SHOES = ["shoes", "sole", "spat", "stitch"], SLEEVES = ["ptorso", "pcoat", "lining"];
function fit(p, name, shirt) {
  const side = Math.sign(p.x) || 1, x = Math.abs(p.x);
  if (SHOES.includes(name) || (name === "gold" && p.y < 0)) {
    p.x = side * (0.046 + (x - 0.046) * 1.17);
    p.z = -0.02 + (p.z + 0.02) * 1.04;
  } else if (name === "trousers") { // fuller calves and thighs, round the bone
    const t = step(p.y, -0.2, 0.86), cx = mix(0.044, 0.071, t), cz = mix(0.03, -0.004, t), k = 1 + 0.13 * step(p.y, -0.24, 0.02) * (1 - 0.65 * step(p.y, 0.45, 0.8));
    p.x = side * (cx + (x - cx) * k);
    p.z = cz + (p.z - cz) * k;
  } else if (SLEEVES.includes(name) && x > 0.24 && p.y > 1.12) { // sleeves that follow the arm and narrow to the wrist
    const k = 1 - 0.1 * step(x, 0.26, 0.36) - 0.07 * step(x, 0.44, 0.6) * (1 - step(x, 0.63, 0.66));
    p.y = 1.264 + (p.y - 1.264) * k;
    p.z = 0.012 + (p.z - 0.012) * k;
  }
  if ((name !== "glove" || shirt) && x > 0.44 && x < 0.7 && p.y > 1.1) { // a cuff that closes round the wrist, with the wrist in its middle
    const k = 1 - 0.24 * step(x, 0.5, 0.62), t = step(x, 0.44, 0.63);
    p.y = 1.264 + (p.y - 1.264) * k - 0.008 * t;
    p.z = 0.012 + (p.z - 0.012) * k - 0.024 * t;
  } else if (name !== "glove" && x > 0.75) { // his ring sits down on the finger
    p.y = 1.268 + Math.min(p.y - 1.268, 0.0075 + (p.y - 1.2755) * 0.3) * 0.8; // with a flat stone
    p.z = 0.004 + (p.z - 0.004) * 0.72;
  }
  if (name === "glove" && !shirt && x < 0.69) { // the end of the glove stays inside the cuff when the wrist bends
    const k = 1.06 - 0.06 * step(x, 0.66, 0.69);
    p.y = 1.264 + (p.y - 1.264) * k;
    p.z = -0.002 + (p.z + 0.002) * k;
  }
  p.x = side * longer(Math.abs(p.x));
  p.y = shorten(p.y);
}

// Gives every finger a drawn shape: slender, a little fuller at the joints, with a smooth round tip instead of a nail.
const FULL = [[0, 1.02], [0.2, 0.95], [0.42, 1], [0.58, 0.9], [0.72, 0.92], [0.88, 0.84], [1, 0.8]];
const fullness = (t) => { const i = Math.max(1, FULL.findIndex(([at]) => at >= Math.min(1, t))), [a, b] = [FULL[i - 1], FULL[i]]; return mix(a[1], b[1], step(t, a[0], b[0])); };
async function shapeFingers(o) {
  const { position, skinIndex, skinWeight } = o.geometry.attributes, { bones } = o.skeleton, p = new THREE.Vector3(), out = new THREE.Vector3();
  // Points that lie on the same spot (either side of a seam in the texture) move as one.
  const spots = new Map(), spot = [], beside = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 4e3)).join();
    if (!spots.has(key)) { spots.set(key, beside.length); beside.push(new Set()); }
    spot.push(spots.get(key));
  }
  const { array } = o.geometry.index;
  for (let i = 0; i < array.length; i += 3) for (let n = 0; n < 3; n++) for (const m of [1, 2]) beside[spot[array[i + n]]].add(spot[array[i + ((n + m) % 3)]]);
  await breathe();
  const even = (weights, rounds) => { // relaxes the surface, which takes the nails away
    let at = beside.map(() => new THREE.Vector3());
    for (let i = 0; i < position.count; i++) at[spot[i]].fromBufferAttribute(position, i);
    for (let r = 0; r < rounds; r++) at = at.map((v, i) => (weights[i] ? [...beside[i]].reduce((sum, j) => sum.add(at[j]), new THREE.Vector3()).divideScalar(beside[i].size || 1).lerp(v, 1 - 0.6 * weights[i]) : v));
    for (let i = 0; i < position.count; i++) position.setXYZ(i, ...at[spot[i]].toArray());
  };
  const soft = beside.map(() => 0);
  for (let i = 0; i < position.count; i++) { // the webs between his fingers
    const x = Math.abs(position.getX(i));
    if (position.getZ(i) > -0.062) soft[spot[i]] = step(x, 0.755, 0.77) * (1 - step(x, 0.785, 0.8));
  }
  even(soft, 6);
  await breathe();
  soft.fill(0);
  for (const side of ["R", "L"]) for (const name of ["Index", "Middle", "Ring", "Little", "Thumb"]) {
    const [first, second, third] = [1, 2, 3].map((n) => bones.findIndex((b) => b.name === `J_Bip_${side}_${name}${n}`)), mine = [first, second, third];
    const root = bones[name === "Thumb" ? second : first].userData.fitted, along = bones[third].userData.fitted.clone().sub(root).normalize();
    const points = [];
    let reach = 0;
    for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === third && skinWeight.getX(i) > 0.5) reach = Math.max(reach, p.fromBufferAttribute(position, i).sub(root).dot(along));
    for (let i = 0; i < position.count; i++) if (mine.includes(skinIndex.getX(i)) && skinWeight.getX(i) > 0.6) soft[spot[i]] = step(p.fromBufferAttribute(position, i).sub(root).dot(along) / reach, 0.5, 0.75);
    even(soft, 14);
    soft.fill(0);
    for (let i = 0; i < position.count; i++) {
      let share = 0;
      for (let n = 0; n < 4; n++) if (mine.includes(skinIndex.getComponent(i, n))) share += skinWeight.getComponent(i, n);
      if (share < 0.5) continue;
      const t = p.fromBufferAttribute(position, i).sub(root).dot(along);
      if (t > 0) points.push({ i, t, share, from: p.clone().addScaledVector(along, -t) });
    }
    const long = Math.max(...points.map(({ t }) => t)), slices = Array.from({ length: 13 }, () => new THREE.Box3());
    points.forEach(({ t, from }) => slices[Math.round((t / long) * 12)].expandByPoint(from));
    const middle = slices.map((_, n) => { // the line through the middle of the finger, evened out
      const box = slices.slice(Math.max(0, n - 1), n + 2).filter((b) => !b.isEmpty());
      return box.reduce((sum, b) => sum.add(b.getCenter(new THREE.Vector3())), new THREE.Vector3()).divideScalar(box.length || 1);
    });
    const size = slices[5].isEmpty() ? slices[6] : slices[5], thick = size.getSize(new THREE.Vector3()).length() * 0.5 * 0.64;
    points.forEach(({ i, t, share, from }) => {
      const s = (t / long) * 12, n = Math.min(11, Math.floor(s)), centre = p.copy(middle[n]).lerp(middle[n + 1], s - n);
      out.copy(from).sub(centre);
      const left = (long - t) / (thick * 0.95), cap = left < 1 ? Math.sqrt(Math.max(0.0004, 1 - (1 - left) ** 2)) : 1;
      const want = thick * fullness(t / long) * cap, sure = step(t / long, 0.3, 0.5) * step(share, 0.7, 0.98);
      out.setLength(mix(out.length(), want, sure * 0.9)).add(centre).addScaledVector(along, t).add(root);
      position.setXYZ(i, out.x, out.y, out.z);
    });
    // Where the nail was tucked in, the surface folds back on itself: those hidden faces go.
    const tip = new Map(points.filter(({ t }) => t > long * 0.6).map(({ i, t }) => {
      const at = Math.min(t, long - thick), n = Math.min(11, Math.floor((at / long) * 12));
      return [i, middle[n].clone().lerp(middle[n + 1], (at / long) * 12 - n).addScaledVector(along, at).add(root)];
    }));
    const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0; i < array.length; i += 3) {
      if (!tip.has(array[i]) || !tip.has(array[i + 1]) || !tip.has(array[i + 2])) continue;
      [a, b, c].forEach((v, n) => v.fromBufferAttribute(position, array[i + n]));
      p.subVectors(a, tip.get(array[i]));
      if (b.sub(a).cross(c.sub(a)).dot(p) < 0) array[i + 1] = array[i + 2] = array[i];
    }
    await breathe();
  }
  // New light for the new shape, shared by the points on both sides of a seam in the texture.
  o.geometry.deleteAttribute("normal");
  o.geometry.computeVertexNormals();
  const { normal } = o.geometry.attributes;
  const met = beside.map(() => new THREE.Vector3());
  for (let i = 0; i < position.count; i++) met[spot[i]].add(p.fromBufferAttribute(normal, i));
  for (let i = 0; i < position.count; i++) normal.setXYZ(i, ...p.copy(met[spot[i]]).normalize().toArray());
}

export async function tailor(model) {
  model.updateMatrixWorld(true);
  const p = new THREE.Vector3(), skeletons = new Map(), dressed = [];
  model.traverse((o) => o.isSkinnedMesh && dressed.push(o));
  for (const o of dressed) {
    const { position } = o.geometry.attributes, made = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      o.applyBoneTransform(i, p.fromBufferAttribute(position, i));
      fit(p, o.material.name, Math.abs(p.x) > 0.651 && o.geometry.attributes.skinWeight.getX(i) > 0.999); // his shirt cuff is part of the gloves, but moves with the forearm alone
      p.toArray(made, i * 3);
    }
    o.geometry.setAttribute("position", new THREE.BufferAttribute(made, 3));
    skeletons.set(o.skeleton, o);
    await breathe();
  }
  const parent = new THREE.Matrix4(), gloves = [];
  model.traverse((o) => { // parents come before their children
    if (!o.isBone) return;
    p.setFromMatrixPosition(o.matrixWorld); // still where it was built
    p.y = shorten(p.y);
    p.x = Math.sign(p.x) * longer(Math.abs(p.x));
    o.userData.fitted = p.clone();
  });
  model.traverse((o) => {
    if (!o.isBone) return;
    o.position.copy(o.userData.fitted).applyMatrix4(parent.copy(o.parent.matrixWorld).invert());
    o.updateWorldMatrix(false, false);
  });
  model.traverse((o) => o.isSkinnedMesh && o.material.name === "glove" && gloves.push(o));
  for (const glove of gloves) await shapeFingers(glove);
  model.updateMatrixWorld(true);
  skeletons.forEach((_, skeleton) => skeleton.calculateInverses());
}
