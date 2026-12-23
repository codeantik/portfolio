import * as THREE from "three";

const NUMERALS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

function disc(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  c.translate(256, 256);
  draw(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
const ring = (c, r, width, color) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = width; c.strokeStyle = color; c.stroke(); };

const face = () => disc((c) => {
  const old = c.createRadialGradient(-40, -50, 20, 0, 0, 256);
  old.addColorStop(0, "#fff6df"); old.addColorStop(0.7, "#ecd9b0"); old.addColorStop(1, "#a9854d");
  c.fillStyle = old; c.fillRect(-256, -256, 512, 512);
  ring(c, 226, 4, "#2a1518"); ring(c, 208, 2, "#2a1518"); ring(c, 106, 2, "#8e1626");
  c.fillStyle = "#1d0d12"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 50px Georgia, serif";
  for (let i = 0; i < 60; i++) { c.save(); c.rotate((i * Math.PI) / 30); c.fillRect(-1.5, -226, i % 5 ? 3 : 7, 18); if (i % 5 === 0) c.fillText(NUMERALS[i / 5], 0, -168); c.restore(); }
  c.strokeStyle = "#8e1626"; c.lineWidth = 5; c.beginPath(); c.moveTo(-74, 48); c.quadraticCurveTo(0, -18, 74, 48); c.quadraticCurveTo(0, 114, -74, 48); c.stroke();
  c.fillStyle = "#8e1626"; c.beginPath(); c.arc(0, 48, 20, 0, 7); c.fill();
});
const cover = () => disc((c) => {
  const gold = c.createLinearGradient(-200, -220, 200, 220);
  [[0, "#f6d78f"], [0.35, "#b07a2c"], [0.55, "#f0c873"], [1, "#6f4415"]].forEach(([at, tone]) => gold.addColorStop(at, tone));
  c.fillStyle = gold; c.fillRect(-256, -256, 512, 512);
  c.lineCap = "round";
  for (let i = 0; i < 48; i++) { c.save(); c.rotate((i * Math.PI) / 24); c.strokeStyle = "#5b340f"; c.lineWidth = i % 2 ? 3 : 6; c.beginPath(); c.moveTo(0, -122); c.lineTo(0, i % 2 ? -168 : -200); c.stroke(); c.restore(); }
  ring(c, 224, 8, "#5b340f"); ring(c, 112, 5, "#5b340f");
  c.lineWidth = 8; c.beginPath(); c.moveTo(-88, 0); c.quadraticCurveTo(0, -78, 88, 0); c.quadraticCurveTo(0, 78, -88, 0); c.stroke();
  c.fillStyle = "#8e1626"; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill();
});

// His pocket watch: a hunter case that springs open in his palm. `watch` lets it appear, `lid` opens it, `hour` runs the hands to twelve.
export function createWatch() {
  const group = new THREE.Group(), R = 0.056;
  const gold = new THREE.MeshStandardMaterial({ color: "#d79a3c", metalness: 0.35, roughness: 0.38, emissive: "#4a2806" });
  const ink = new THREE.MeshBasicMaterial({ color: "#1d0d12" }), blood = new THREE.MeshBasicMaterial({ color: "#8e1626" });
  const dial = new THREE.MeshBasicMaterial({ map: face() }), lidOut = new THREE.MeshStandardMaterial({ map: cover(), metalness: 0.25, roughness: 0.45, emissive: "#2c1604", side: THREE.DoubleSide });
  const add = (geometry, material, parent = group) => { const o = new THREE.Mesh(geometry, material); parent.add(o); return o; };
  const body = add(new THREE.CylinderGeometry(R, R * 0.9, 0.013, 56), gold);
  body.rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(R, 0.0034, 12, 72), gold).position.z = 0.0066;
  add(new THREE.CircleGeometry(R * 0.95, 56), dial).position.z = 0.0072;
  add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.013, 18), gold).position.y = R + 0.0065;
  add(new THREE.TorusGeometry(0.011, 0.0018, 10, 32), gold).position.y = R + 0.021;
  const hand = (length, width, material, z) => {
    const shape = new THREE.Shape([[0, -0.007], [width, 0.008], [width * 0.5, length * 0.62], [width * 1.5, length * 0.74], [0, length], [-width * 1.5, length * 0.74], [-width * 0.5, length * 0.62], [-width, 0.008]].map(([x, y]) => new THREE.Vector2(x, y)));
    const o = add(new THREE.ShapeGeometry(shape), material);
    o.position.z = z;
    return o;
  };
  const hours = hand(0.029, 0.0019, ink, 0.0086), minutes = hand(0.042, 0.0015, ink, 0.0094), seconds = hand(0.046, 0.0005, blood, 0.0102);
  const hinge = new THREE.Group();
  hinge.position.set(-R, 0, 0.0085);
  group.add(hinge);
  const lid = add(new THREE.CylinderGeometry(R, R * 1.02, 0.0045, 56), [gold, lidOut, lidOut], hinge);
  lid.rotation.set(Math.PI / 2, 0, 0);
  lid.position.set(R, 0, 0.002);
  const links = Array.from({ length: 15 }, () => add(new THREE.TorusGeometry(0.0036, 0.001, 6, 14), gold));
  group.rotation.order = "YXZ";
  const palm = new THREE.Vector3();

  return {
    group,
    pose(k, his) {
      group.visible = k.watch > 0.02 && k.gone < 0.05;
      if (!group.visible) return;
      // It stands in his palm and faces the visitor.
      palm.set(-0.1, -0.012, 0).applyMatrix4(his.matrixWorld);
      const size = Math.min(1, k.watch * 1.6) * (1 + 0.14 * k.ring);
      group.scale.setScalar(size);
      group.position.copy(palm).add({ x: 0, y: R * size + 0.006, z: -0.014 });
      group.rotation.set(-0.1 + 0.02 * Math.sin(k.time * 2), Math.PI + 0.16 * (1 - k.lid) + 0.05 * Math.sin(k.time * 1.3), 0.03 * Math.sin(k.time * 1.7) + k.ring * 0.05 * Math.sin(k.time * 70));
      hinge.rotation.y = -2.25 * k.lid;
      const now = Math.floor(k.hour * 16);
      const left = 1 - k.hour; // turns still to go until twelve
      minutes.rotation.z = left * Math.PI * 2 * 9;
      hours.rotation.z = left * Math.PI * 2 * 0.75;
      seconds.rotation.z = (k.hour < 1 ? -now * (Math.PI / 8) : 0);
      links.forEach((link, i) => {
        const t = i / 14, sway = 0.006 * Math.sin(k.time * 2.4 - t * 3);
        link.position.set(0.05 * t * 1.5 + sway * t, R + 0.03 - 0.17 * t * t + 0.02 * Math.sin(t * Math.PI), -0.004 - 0.012 * t);
        link.rotation.set(0, i % 2 ? Math.PI / 2 : 0, -t);
      });
    },
    dispose() {
      group.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((made) => { made?.map?.dispose(); made?.dispose(); }); });
    },
  };
}
