import * as THREE from "./three-parts";

const RED = "#b8102c", INK = "#150c18", PAPER = "#e4deea", GAS = "#cede62";

// Card art is drawn here, so there are no image files to load.
const motifs = {
  eye(c) {
    for (let i = 0; i < 32; i++) {
      c.rotate(Math.PI / 16);
      c.fillStyle = i % 2 ? RED : INK;
      c.beginPath(); c.moveTo(-7, -128); c.lineTo(7, -128); c.lineTo(0, i % 2 ? -185 : -220); c.fill();
    }
    c.fillStyle = INK; c.beginPath(); c.moveTo(-125, 0); c.quadraticCurveTo(0, -120, 125, 0); c.quadraticCurveTo(0, 120, -125, 0); c.fill();
    c.fillStyle = PAPER; c.beginPath(); c.moveTo(-100, 0); c.quadraticCurveTo(0, -88, 100, 0); c.quadraticCurveTo(0, 88, -100, 0); c.fill();
    c.fillStyle = RED; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill();
  },
  moon(c) {
    c.fillStyle = RED; c.beginPath(); c.arc(0, -40, 140, 0, 7); c.fill();
    c.fillStyle = PAPER; c.beginPath(); c.arc(55, -65, 118, 0, 7); c.fill();
    c.fillStyle = INK;
    for (const [x, h] of [[-170, 90], [-120, 150], [-70, 110], [-20, 200], [30, 120], [80, 160], [130, 100]]) { c.fillRect(x, 230 - h, 44, h); c.beginPath(); c.moveTo(x - 6, 230 - h); c.lineTo(x + 22, 190 - h); c.lineTo(x + 50, 230 - h); c.fill(); }
  },
  lantern(c) {
    c.strokeStyle = RED; c.lineWidth = 5;
    for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.beginPath(); c.moveTo(0, 120); c.lineTo(0, i % 2 ? 170 : 215); c.stroke(); }
    c.fillStyle = INK; c.fillRect(-60, -80, 120, 160); c.beginPath(); c.moveTo(-80, -78); c.lineTo(0, -140); c.lineTo(80, -78); c.fill(); c.fillRect(-78, 78, 156, 20);
    c.fillStyle = GAS; c.fillRect(-44, -64, 88, 128);
    c.fillStyle = RED; c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(38, 20, 0, 50); c.quadraticCurveTo(-38, 20, 0, -46); c.fill();
  },
};

// The page font, so the cards match the titles.
const font = `${getComputedStyle(document.body).getPropertyValue("--font-brush") || "Georgia"}, serif`;

function face(numeral, title, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = 880;
  canvas.height = 520;
  const c = canvas.getContext("2d");
  // The card lies along X, so its portrait art is painted turned: top towards +X.
  c.translate(880, 0);
  c.rotate(Math.PI / 2);
  c.fillStyle = title ? PAPER : INK;
  c.fillRect(0, 0, 520, 880);
  c.strokeStyle = RED;
  for (const [inset, line] of [[16, 14], [38, 4]]) { c.lineWidth = line; c.strokeRect(inset, inset, 520 - inset * 2, 880 - inset * 2); }
  if (title) {
    c.fillStyle = INK;
    c.textAlign = "center";
    c.font = `700 84px ${font}`;
    c.fillText(numeral, 260, 118);
    c.font = `700 58px ${font}`;
    c.fillText(title, 260, 818);
    c.translate(260, 440);
  } else {
    c.lineWidth = 2;
    for (let i = -880; i < 880; i += 44) { c.beginPath(); c.moveTo(50, i); c.lineTo(470, i + 420); c.moveTo(470, i); c.lineTo(50, i + 420); c.stroke(); }

    c.translate(260, 440);
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.fill();
    c.fillStyle = RED;
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-22, 0); c.lineTo(0, i % 2 ? -80 : -140); c.lineTo(22, 0); c.fill(); }
  }
  draw?.(c);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Three cards fanned from their lower end, 6 units long, and a storm of copies that share their art.
export function createTarot(count) {
  const fan = new THREE.Group(), storm = new THREE.Group();
  const back = new THREE.MeshBasicMaterial({ map: face() });
  const edge = new THREE.MeshBasicMaterial({ color: RED });
  const geometry = new THREE.BoxGeometry(4.4, 2.6, 0.05);
  [["XVIII", "The Moon", motifs.moon], ["IX", "The Hermit", motifs.lantern], ["0", "The Builder", motifs.eye]].forEach((card, i) => {
    const front = new THREE.MeshBasicMaterial({ map: face(...card) });
    const sides = [edge, edge, edge, edge, front, back];
    const mesh = new THREE.Mesh(geometry, sides);
    const arm = new THREE.Group();
    mesh.position.x = 2.2;
    arm.position.set(-2.2, 0, i * 0.16);
    arm.rotation.z = (1 - i) * 0.34;
    arm.add(mesh);
    fan.add(arm);
    const swarm = new THREE.InstancedMesh(geometry, sides, count / 3);
    swarm.frustumCulled = false;
    storm.add(swarm);
  });
  return { fan, storm };
}
