import * as THREE from "three";

// The top of his head, which only shows when he lifts his hat: loose locks that grow from a whorl at the back,
// fall over each other and end on the painted fringe. In metres, in the pose he was built in, looking down -Z.
const CENTRE = new THREE.Vector3(0, 1.585, 0.008), SIZE = new THREE.Vector3(0.105, 0.128, 0.111);
const WHORL = new THREE.Vector3(0.12, 0.9, 0.42).normalize(), LONG = 14, WIDE = 6;
const BLACK = [0.007, 0.006, 0.009], SHEEN = [0.08, 0.075, 0.092], BROWN = [0.13, 0.06, 0.03];
const chance = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
const near = (v, at, size) => Math.exp(-(((v - at) / size) ** 2));

const round = (v) => { const wide = Math.hypot(v.x, v.z) || 1, k = wide ** -0.3; return v.set(v.x * k, v.y, v.z * k).multiply(SIZE); }; // fuller at the sides than an egg

export function createHair(head) {
  const place = [], tone = [], faces = [], dir = new THREE.Vector3(), next = new THREE.Vector3(), across = new THREE.Vector3(), p = new THREE.Vector3();
  const side = new THREE.Vector3(1, 0, 0).cross(WHORL).normalize(), fore = new THREE.Vector3().crossVectors(WHORL, side);
  const towards = (angle, away, out) => out.copy(WHORL).multiplyScalar(Math.cos(away)).addScaledVector(side, Math.sin(away) * Math.cos(angle)).addScaledVector(fore, Math.sin(away) * Math.sin(angle));
  const sheet = (rows, columns, point) => {
    const from = place.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
      const colour = point(i / rows, j / columns);
      place.push(p.x, p.y, p.z);
      tone.push(...colour);
      if (i && j) { const a = from + i * (columns + 1) + j, b = a - columns - 1; faces.push(b - 1, a - 1, a, b - 1, a, b); }
    }
  };
  sheet(14, 32, (t, u) => { towards(u * 2 * Math.PI, t * 2.1, dir); round(p.copy(dir)).multiplyScalar(0.965).add(CENTRE); return BLACK; });
  [[30, 0.5, 0.01, 0.062], [24, 0.28, 0.04, 0.056], [17, 0.03, 0.07, 0.05]].forEach(([count, start, rise, width], layer) => {
    for (let n = 0; n < count; n++) {
      const seed = layer * 100 + n, [a, b, c, d] = [1, 2, 3, 4].map((k) => chance(seed + k * 0.37));
      const angle = ((n + 0.7 * a) / count) * 2 * Math.PI, turn = 0.9 * (b - 0.25), begin = start + 0.16 * c, ends = 1.562 + 0.04 * d + layer * 0.014 - 0.012 * (Math.cos(angle) < 0 ? 0 : 1);
      let far = begin + 0.4;
      while (far < 2.4 && towards(angle + turn, far, dir).y * SIZE.y + CENTRE.y > ends) far += 0.02;
      const at = (t, out) => towards(angle + turn * t * t, begin + (far - begin) * t, out);
      sheet(LONG, WIDE, (t, u) => {
        at(t, dir);
        at(t + 0.02, next).sub(dir);
        across.crossVectors(next, dir).normalize();
        const v = u * 2 - 1, full = width * (0.55 + 0.45 * Math.min(1, t * 3)) * (1 - t ** 2.6) ** 0.8;
        const lift = 1.02 + rise + 0.05 * Math.sin(Math.PI * t) * b + (0.02 + 0.13 * d * a) * t ** 4 + (layer ? 0.42 : 0.2) * dir.x * dir.x * t * t - 0.05 * v * v; // out over the ears
        round(p.copy(dir)).multiplyScalar(lift).addScaledVector(across, (v * full) / 2).add(CENTRE);
        const strand = 0.55 + 0.45 * Math.sin(v * 13 + a * 6), shine = near(t, 0.3 + 0.12 * a, 0.12) * strand * (1 - v * v) * (0.4 + 0.6 * c), warm = Math.max(0, t - 0.55) * (0.4 + Math.abs(v)) * b;
        return BLACK.map((k, i) => k * (1 - 0.6 * v ** 4) * (0.7 + 0.6 * strand) + SHEEN[i] * shine + BROWN[i] * warm);
      });
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  shape.setAttribute("color", new THREE.Float32BufferAttribute(tone, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  shape.translate(-head.x, -head.y, -head.z);
  return shape;
}
