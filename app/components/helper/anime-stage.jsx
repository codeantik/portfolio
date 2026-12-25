"use client";

import { useEffect, useRef } from "react";
import { breathe, warm } from "./breathe";

// One WebGL layer behind the whole page. The DOM directs it:
//   [data-night]   gets the 3D night sky (scissored to that element)
//   [data-moon]    is where the moon hangs
//   [data-rest]    is where the tarot cards rest while that element is on screen; the value is their lean
//   [data-nudge]   "x,y" moves that resting spot, as a share of the element
//   [data-storm]   is the scene the cards storm through; it keeps its progress (0 to 1) in element.progress
// Without WebGL or with reduced motion it never starts, and the flat SVG scenery stays.
export default function AnimeStage() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop, cancelled = false;
    const begin = () => {
      if (cancelled) return;
      start(ref.current)
        .then((dispose) => (cancelled ? dispose() : (stop = dispose)))
        .catch((error) => console.warn("3D scenery is off:", error.message));
    };
    // The page comes first; the drawn scenery covers until there is time for this.
    const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 200));
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      stop?.();
    };
  }, []);

  return <div ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[100lvh]" />;
}

const DISTANCE = 10;
const FOV = 35;

// Four octaves of tileable noise, drawn once.
async function bakeSmoke(THREE) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const layers = [[8, 0.5], [16, 0.27], [32, 0.15], [64, 0.08]].map(([cells, weight]) => ({ cells, weight, grid: Float32Array.from({ length: cells * cells }, Math.random) }));
  const soft = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    if (y % 32 === 0) await breathe();
    for (let x = 0; x < size; x++) {
      let value = 0;
      for (const { cells, weight, grid } of layers) {
        const u = (x / size) * cells, v = (y / size) * cells;
        const x0 = Math.floor(u), y0 = Math.floor(v), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        const fx = soft(u - x0), fy = soft(v - y0);
        value += weight * ((grid[y0 * cells + x0] * (1 - fx) + grid[y0 * cells + x1] * fx) * (1 - fy) + (grid[y1 * cells + x0] * (1 - fx) + grid[y1 * cells + x1] * fx) * fy);
      }
      data.fill(value * 255, (y * size + x) * 4, (y * size + x) * 4 + 4);
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

async function start(host) {
  const [THREE, { createTarot }] = await Promise.all([import("./three-parts"), import("./tarot"), document.fonts.ready]);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  host.append(renderer.domElement);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const small = window.innerWidth < 768;
  let sharpness = Math.min(window.devicePixelRatio, small ? 1.25 : 1.5);
  renderer.setPixelRatio(sharpness);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120);

  // Night set: sky, moon, fog banks at different depths.
  const night = new THREE.Group();
  scene.add(night);
  const smoke = await bakeSmoke(THREE);
  const shader = (fragmentShader, extra) =>
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, smoke: { value: smoke } },
      vertexShader: "varying vec2 vUv; varying vec3 vPos; varying vec3 vNormalView; void main(){ vUv=uv; vPos=position; vNormalView=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform float time; varying vec2 vUv; varying vec3 vPos; varying vec3 vNormalView;
        uniform sampler2D smoke;
        // Two drifting samples; z moves them apart, so the smoke changes shape as well as sliding.
        float fbm(vec3 p){ return .5*(texture2D(smoke,p.xy/8.+p.z*vec2(.21,.13)).r+texture2D(smoke,p.yx/8.*vec2(1.,-1.)+.37-p.z*vec2(.11,.17)).r); }
        ${fragmentShader}`,
      ...extra,
    });

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 70),
    shader(`void main(){
      float y=smoothstep(.2,.85,vUv.y);
      vec3 c=mix(vec3(.32,.07,.17),vec3(.050,.028,.063),y);
      float smoke=fbm(vec3(vUv*vec2(9.,5.)+vec2(time*.03,0.),time*.04));
      c+=vec3(.13,.03,.09)*smoothstep(.45,.8,smoke);
      gl_FragColor=vec4(c,1.); }`)
  );
  sky.position.z = -45;

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 48),
    // Stepped light and ink-wash seas, so it reads as drawn rather than rendered.
    shader(`void main(){
      float light=dot(vNormalView,normalize(vec3(-.35,.5,.8)));
      vec3 c=mix(vec3(.34,.02,.10),vec3(.70,.05,.17),step(.32,light));
      c=mix(c,vec3(.88,.14,.26),step(.80,light));
      float seas=fbm(vPos*2.6+3.);
      c*=mix(1.,.62,smoothstep(.50,.56,seas));
      gl_FragColor=vec4(c,1.); }`)
  );
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    shader("void main(){ float d=length(vUv-.5)*2.; gl_FragColor=vec4(.95,.12,.14,.55*pow(max(0.,1.-d),1.8)); }", { transparent: true, depthWrite: false })
  );
  night.add(sky, halo, moon);

  const fog = Array.from({ length: small ? 4 : 7 }, (_, i) => {
    const bank = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 7),
      shader(`void main(){ vec2 p=vUv-.5; float edge=smoothstep(.5,.05,length(p*vec2(1.,1.15)));
        float n=fbm(vec3(vUv*vec2(5.,2.4)+${(i * 7.3).toFixed(1)}+vec2(time*.05,0.),time*.07));
        gl_FragColor=vec4(vec3(.76,.68,.80),edge*smoothstep(.36,.78,n)*.72); }`, { transparent: true, depthWrite: false })
    );
    bank.position.set((i % 3) * 7 - 7, -3.4 + (i % 2) * 0.9, -9 + i * 1.7);
    night.add(bank);
    return bank;
  });

  // The watchers: eyes that open in the dark, follow the visitor, and shut when looked at too closely.
  const count = small ? 7 : 20;
  const gaze = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); // open, look x, look y, brightness
  const lids = new THREE.PlaneGeometry(2, 1.6);
  lids.setAttribute("gaze", gaze);
  const watchers = new THREE.InstancedMesh(lids, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "attribute vec4 gaze; varying vec4 g; varying vec2 p; void main(){ g=gaze; p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec4 g; varying vec2 p;
      void main(){
        float arch=max(0.,1.-p.x*p.x), lid=g.x*.58*arch, soft=fwidth(p.y)*1.2;
        float inside=smoothstep(-soft,soft,lid-abs(p.y))*step(.03,g.x);
        vec2 q=p-g.yz*vec2(.42,.2);
        vec3 c=mix(vec3(.89,.87,.92)*(.72+.28*smoothstep(1.,.2,abs(p.x))),vec3(.72,.06,.17),1.-smoothstep(.36,.36+soft,length(q)));
        c=mix(c,vec3(.08,.045,.09),1.-smoothstep(1.,1.12,length(q/vec2(.09,.3))));
        float crease=mix(-.16*arch,lid,step(.03,g.x));
        float line=(1.-smoothstep(.025,.025+soft*1.5,abs(p.y-crease)))*step(abs(p.x),.98);
        float a=max(inside,line*.6)*g.w;
        gl_FragColor=vec4(mix(vec3(.55,.45,.62),c,inside),a); }`,
  }), count);
  watchers.frustumCulled = false;
  scene.add(watchers);
  // They keep to the edges, out of the way of the words.
  const eyes = Array.from({ length: count }, (_, i) => {
    const near = Math.random();
    return { u: (i % 2 ? 1 : -1) * (small ? 0.97 : 0.7 + Math.random() * 0.27), v: (i / count) * 2.6 - 1.3, z: -6 + near * 5, size: (0.1 + near * near * 0.2) * (small ? 0.7 : 1), near, lean: Math.random() * 0.6 - 0.3, open: 0, wake: 1 + Math.random() * 6, sleep: 9 + Math.random() * 8 };
  });

  // The tarot cards that travel the page, and the storm of them.
  await breathe();
  const { fan: cards, storm } = createTarot(small ? 18 : 36);
  const relic = new THREE.Group();
  relic.add(cards);
  relic.position.set(-14, 0, 0);
  relic.scale.setScalar(0.01);
  scene.add(relic, storm);

  let width, height, viewW, viewH;
  const resize = () => {
    // Phones resize the window whenever the address bar hides; the host does not change, so neither does the scene.
    if (width === host.clientWidth && height === host.clientHeight) return;
    width = host.clientWidth;
    height = host.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    viewH = 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    viewW = viewH * camera.aspect;
  };
  resize();

  const pointer = { x: 0, y: 0 };
  const look = (e) => {
    if (e.pointerType === "touch") return;
    pointer.x = (e.clientX / width) * 2 - 1;
    pointer.y = (e.clientY / height) * 2 - 1;
  };
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", look);

  // Page pixels to world units on a plane `depth` behind the page.
  const place = (x, y, depth = 0) => {
    const k = (DISTANCE + depth) / DISTANCE;
    return [(x / width - 0.5) * viewW * k, (0.5 - y / height) * viewH * k, -depth];
  };
  const visible = (r) => r.bottom > 0 && r.top < height && r.width > 0;
  const { clamp, lerp, smoothstep } = THREE.MathUtils;
  const dummy = new THREE.Object3D();
  const goal = { position: new THREE.Vector3(), turn: new THREE.Quaternion(), scale: 1 };
  const euler = new THREE.Euler();
  const upright = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.25);
  let before = performance.now();
  let dealt = Infinity; // seconds since the cards were last dealt
  const deal = () => (dealt = 0);
  window.addEventListener("mystic:deal", deal);
  const spinning = new THREE.Quaternion(), longways = new THREE.Vector3(1, 0, 0);
  let time = 0, lastScroll = window.scrollY, side = -1, slow = 0, frame;

  // Every card flies the same spiral towards the camera, each a step behind the last.
  const STORM_END = 0.62;
  const whirl = (p, middle) => {
    const total = storm.children.length * storm.children[0].count;
    const show = smoothstep(p, 0, 0.12) * (1 - smoothstep(p, 0.86, 1));
    for (let i = 0; i < total; i++) {
      const t = (i / total + p * 1.7) % 1, angle = i * 2.399 + p * 5, radius = 2 + (i % 5) * 0.6;
      dummy.position.set(Math.cos(angle) * radius * Math.max(0.6, viewW / 9), middle + Math.sin(angle) * radius, lerp(-34, 9.5, t * t));
      dummy.rotation.set(i + p * 11, i * 2 + p * 8, angle);
      dummy.scale.setScalar(0.36 * show * smoothstep(t, 0, 0.12));
      dummy.updateMatrix();
      storm.children[i % 3].setMatrixAt(Math.floor(i / 3), dummy.matrix);
    }
    storm.children.forEach((swarm) => (swarm.instanceMatrix.needsUpdate = true));
  };

  const direct = () => {
    const scenery = document.querySelector("[data-storm]");
    const p = scenery?.progress ?? 0;
    storm.visible = p > 0 && p < STORM_END;
    if (storm.visible) {
      const r = scenery.getBoundingClientRect();
      const middle = (0.5 - (r.top + r.height / 2) / height) * viewH;
      whirl(p / STORM_END, middle);
      // The three cards come in from the horizon spinning, hold, and burst towards the visitor.
      const arrive = smoothstep(p, 0, 0.3), burst = smoothstep(p, 0.44, STORM_END);
      goal.position.set(lerp(viewW * 0.9, 0, arrive), middle + lerp(3, 0, arrive), lerp(-26, 1, arrive) + burst * 11);
      euler.set((1 - arrive) * 9 + burst * 2, (1 - arrive) * 7, Math.PI / 2 + (1 - arrive) * 12);
      goal.turn.setFromEuler(euler);
      goal.scale = Math.min(1.25, viewW / 7) * 0.55;
      return { ease: burst > 0 ? 30 : 9, front: true };
    }
    const rest = [...document.querySelectorAll("[data-rest]")].map((el) => [el, el.getBoundingClientRect()]).find(([, r]) => visible(r));
    if (rest) {
      const [el, r] = rest;
      const [shiftX, shiftY] = el.dataset.nudge ? el.dataset.nudge.split(",").map(Number) : [0.12, 0];
      const [x, y] = place(r.left + r.width * (0.5 + shiftX), r.top + r.height * (0.5 + shiftY));
      const through = (r.top + r.height / 2) / height - 0.5;
      const lean = Number(el.dataset.rest);
      side = Math.sign(x) || side;
      goal.position.set(x, y, -0.5);
      euler.set(Math.sin(time * 0.7) * 0.3 + through * 0.8, Math.sin(time * 0.5) * 0.5 + through * 1.4, Math.PI / 2 - Math.sign(lean) * 0.14 + Math.sin(time * 0.8) * 0.06);
      goal.turn.setFromEuler(euler);
      goal.scale = (el.dataset.nudge ? 0.55 : 0.8) * clamp((Math.hypot(r.width, r.height) / height) * viewH * 0.95 / 6, 0.4, 1.5);
      return { ease: 5 };
    }
    goal.position.set(side * (viewW / 2 + 5), 0, -2);
    return { ease: 1.8 };
  };

  const tick = () => {
    frame = requestAnimationFrame(tick);
    const now = performance.now(), elapsed = (now - before) / 1000;
    before = now;
    const dt = Math.min(elapsed, 0.05);
    // Below ~50fps for about a second: trade sharpness for smoothness. Long gaps are hidden tabs, not slowness.
    if (elapsed < 0.2) slow = Math.max(0, slow + (elapsed > 0.02 ? 1 : -1));
    if (slow > 40 && sharpness > 0.7) {
      slow = 0;
      sharpness *= 0.8;
      renderer.setPixelRatio(sharpness);
    }
    time += dt;
    const moved = ((window.scrollY - lastScroll) / height) * 2;
    lastScroll = window.scrollY;

    const { ease, front = false } = direct();
    const k = 1 - Math.exp(-ease * dt);
    // After a jump the cards appear in place instead of crossing the words on the way.
    if (Math.abs(moved) > 1.5) {
      relic.position.copy(goal.position);
      relic.scale.setScalar(0.01);
    }
    relic.position.lerp(goal.position, k);
    dealt += dt;
    const spread = dealt < 2 ? Math.sin((dealt / 2) * Math.PI) : 0;
    cards.children.forEach((arm, i) => (arm.rotation.z = (1 - i) * (0.34 + 0.42 * spread)));
    cards.quaternion.copy(spinning.setFromAxisAngle(longways, dealt < 2 ? smoothstep(dealt, 0, 2) * Math.PI * 2 : 0));
    relic.quaternion.slerp(goal.turn, k);
    relic.scale.setScalar(lerp(relic.scale.x, goal.scale, k));
    host.style.zIndex = front ? 60 : -10;

    camera.position.x = lerp(camera.position.x, pointer.x * 0.7, 0.05);
    camera.position.y = lerp(camera.position.y, -pointer.y * 0.4, 0.05);
    camera.position.z = DISTANCE;
    camera.lookAt(0, 0, -2);

    watchers.visible = !front;
    eyes.forEach((e, i) => {
      const depth = (DISTANCE - e.z) / DISTANCE;
      e.v += moved * (0.25 + e.near * 0.45);
      if (Math.abs(e.v) > 1.3) e.v -= Math.sign(e.v) * 2.6;
      if (time > e.sleep) { e.wake = time + 1 + Math.random() * 4; e.sleep = e.wake + 5 + Math.random() * 9; }
      const dx = pointer.x - e.u, dy = -pointer.y - e.v, seen = Math.hypot(dx * camera.aspect, dy) < 0.3;
      if (seen) e.wake = Math.max(e.wake, time + 1.2);
      const blink = Math.sin(time * 0.9 + i * 2.1) > 0.996;
      const open = time > e.wake && !seen && !blink;
      e.open += ((open ? 1 : 0) - e.open) * (1 - Math.exp(-dt * (open ? 5 : 22)));
      gaze.setXYZW(i, e.open, clamp(dx * 0.9, -1, 1), clamp(dy, -1, 1), (0.35 + e.near * 0.5) * Math.min(1, e.open * 3 + 0.12));
      dummy.position.set((e.u * viewW * depth) / 2, (e.v * viewH * depth) / 2, e.z);
      dummy.rotation.set(0, 0, e.lean);
      dummy.scale.setScalar(e.size * depth);
      dummy.updateMatrix();
      watchers.setMatrixAt(i, dummy.matrix);
    });
    gaze.needsUpdate = watchers.instanceMatrix.needsUpdate = true;

    renderer.setScissorTest(false);
    renderer.clear();
    night.visible = false;
    renderer.render(scene, camera);

    if (front) return;
    watchers.visible = false; // the night scenes have the mystic and the moths
    renderer.setScissorTest(true);
    for (const el of document.querySelectorAll("[data-night]")) {
      const r = el.getBoundingClientRect();
      if (!visible(r)) continue;
      const m = el.querySelector("[data-moon]")?.getBoundingClientRect();
      if (m) {
        const depth = 8;
        moon.position.set(...place(m.left + m.width / 2, m.top + m.height / 2, depth));
        moon.scale.setScalar(((m.width / height) * viewH * ((DISTANCE + depth) / DISTANCE)) / 2);
        moon.rotation.y = time * 0.05;
        halo.position.copy(moon.position);
        halo.scale.copy(moon.scale);
      }
      const [, floor] = place(0, r.bottom);
      fog.forEach((bank, i) => {
        bank.position.x = ((i * 7 + time * (0.25 + i * 0.05) + 16) % 32) - 16;
        bank.position.y = floor + 1.2 + (i % 2) * 0.8;
        bank.material.uniforms.time.value = time;
      });
      sky.position.y = floor + viewH * 0.5;
      sky.material.uniforms.time.value = time;
      night.visible = true;
      // Scissor counts from the bottom of the canvas.
      renderer.setScissor(0, height - r.bottom, width, r.height);
      renderer.clear();
      renderer.render(scene, camera);
    }
  };
  await warm(renderer, scene, camera);
  tick();
  document.documentElement.classList.add("gl");

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", look);
    window.removeEventListener("mystic:deal", deal);
    document.documentElement.classList.remove("gl");
    scene.traverse((o) => {
      o.geometry?.dispose();
      [o.material].flat().forEach((m) => {
        m?.map?.dispose();
        m?.dispose();
      });
    });
    smoke.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
