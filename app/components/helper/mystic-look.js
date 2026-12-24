import * as THREE from "three";

// His face wears the painting itself, so blinks, glances and the smirk are drawn by moving its paint.
// Positions are pixels of the 896x1200 painting; the left eye is the right one mirrored about x = 449.
const FACE = `
  vec2 p = vec2(289., 400.) + vMapUv * 320.;
  float mouth = spotlight(p, vec2(455., 634.), vec2(74., 26.)) * (smirk > 0. ? smirk : smirk * 2.1), along = (p.x - 455.) / 58.;
  float crease2 = (spotlight(p, vec2(380., 612.), vec2(4., 15.)) + spotlight(p, vec2(531., 602.), vec2(4., 15.))) * smirk;
  float brim = smoothstep(55., -55., p.y - mix(300., 790., veil)); // the shadow of the hat, which leaves his chin first and his eyes last
  p.y += mouth * (16. * min(along * along, 1.4) - 3.) * (1. + max(grin, 0.) * (.12 + .38 * clamp(along, -1., 1.))); // a grin climbs higher on one side
  p.x -= (p.x - 455.) * .09 * mouth;
  // Lips part along the painted line; everything below them, chin included, gives way.
  float w = (p.x - 455.) / 58., lips = 641. - 10. * w * w - 7. * w, clench = max(bite, clamp(grin, 0., 1.) * (1. - smoothstep(.1, .5, open))), gap = (open * 23. * (1. - .3 * stretch) + 3. * pucker * smoothstep(.05, .3, open) + 7.5 * clench + 4. * bite) * (1. - press) * pow(max(0., 1. - w * w * (1.25 + 2.2 * pucker - .3 * stretch)), .8), into = p.y - lips;
  float inside = smoothstep(-.6, .6, into) * smoothstep(-.6, .6, gap - into) * smoothstep(0., 1.6, gap);
  float below = step(0., into) * (1. - smoothstep(.75, 1., abs(w)));
  p.y -= below * min(into, gap) * (1. - .5 * smoothstep(gap, 72., into));
  p.y += (1. - below) * (open * 4.2 + 2. * bite) * spotlight(p, vec2(455., 632.), vec2(40., 9.));
  p.x -= (p.x - 455.) * .19 * grin * spotlight(p, vec2(455., 638.), vec2(84., 26.)); // a grin pulls the corners out
  p.x -= (p.x - 455.) * .2 * stretch * spotlight(p, vec2(455., 638.), vec2(80., 24.)); // "ee" draws them wide
  p.y += (p.y - 640.) * .55 * press * spotlight(p, vec2(455., 640.), vec2(60., 11.)); // lips closed on m, b and p
  p.x -= (p.x - 452.) * .1 * max(grin, wide * .6) * spotlight(p, vec2(452., 606.), vec2(24., 10.)); // nostrils flare
  p.x += (p.x - 455.) * .36 * pucker * spotlight(p, vec2(455., 640.), vec2(62., 26.)); // lips drawn together
  float flip = p.x < 449. ? -1. : 1.;
  vec2 half_ = vec2(449. + abs(p.x - 449.), p.y);
  // Brows lift or knit, lids open wider, and a smile pushes the lower lid up.
  p.y += spotlight(half_, vec2(514., 462.), vec2(42., 13.)) * (3. * smirk + 8. * max(brow, 0.) + 6.5 * min(brow, 0.));
  p.y += spotlight(half_, vec2(484., 470.), vec2(18., 12.)) * 8. * min(brow, 0.);
  p.y += spotlight(half_, vec2(486., 469.), vec2(17., 11.)) * 10. * sad - spotlight(half_, vec2(545., 466.), vec2(18., 12.)) * 6. * sad; // sorrow lifts the inner end of a brow
  p.y += spotlight(half_, vec2(517., 485.), vec2(34., 7.)) * 3.2 * wide;
  p.y -= spotlight(half_, vec2(517., 512.), vec2(34., 7.)) * (2.6 * wide - 2.8 * smirk - 2.6 * max(grin, 0.));
  vec2 eye = vec2(449. + abs(p.x - 449.), p.y);
  float across = (eye.x - 516.) / 34.;
  float lash = 487. + across * across * 8., under = max(lash, 506. - across * across * 9.);
  float shut = max(max(blink, .3 * sad), wink * step(449., p.x)) * (1. - smoothstep(1., 1.2, abs(across)));
  float lid = mix(lash, under, shut);
  float white = 1. - smoothstep(.4, 1., length((eye - vec2(517., 496.)) / vec2(31., 11.)));
  vec2 from = p - step(lid, eye.y) * white * gaze * vec2(7., 1.5);
  vec2 iris = vec2(449. + flip * 65., 496.) + gaze * vec2(7., 1.5);
  from += (from - iris) * .28 * max(grin, 0.) * white * (1. - smoothstep(9., 17., length(p - iris))); // his iris narrows with the thrill
  vec4 paint = texture2D(map, (from - vec2(289., 400.)) / 320.);
  // The painting is sharpened where it is seen up close, and quietly softened where it is not.
  vec3 near_ = (texture2D(map, (from + vec2(1.1, 0.) - vec2(289., 400.)) / 320.) + texture2D(map, (from - vec2(1.1, 0.) - vec2(289., 400.)) / 320.) + texture2D(map, (from + vec2(0., 1.1) - vec2(289., 400.)) / 320.) + texture2D(map, (from - vec2(0., 1.1) - vec2(289., 400.)) / 320.)).rgb * .25;
  paint.rgb = clamp(paint.rgb + (paint.rgb - near_) * 1.1 * (1. - smoothstep(.6, 2.2, fwidth(p.x))), 0., 1.);
  float crease = 480. + across * across * 11.;
  float cover = smoothstep(crease, crease + 3., eye.y) * (1. - smoothstep(lid - .8, lid + .8, eye.y)) * smoothstep(.02, .2, shut) * (1. - smoothstep(.82, 1.05, abs(across)));
  vec3 skin = texture2D(map, (vec2(449. + flip * (mix(eye.x, 522., .8) - 449.), 481.3) - vec2(289., 400.)) / 320.).rgb * vec3(1., .9, .84) * (.9 - .5 * across * across);
  paint.rgb = mix(paint.rgb, mix(skin, vec3(.008, .005, .006), smoothstep(lid - 4.5, lid - 2.3, eye.y)), cover);
  paint.rgb *= 1. - .3 * crease2;
  // Lines that come and go with a feeling: the frown between his brows, the fold under a smiling eye, the pull beside his nose.
  float knit = max(-brow, 0.) + .5 * sad;
  paint.rgb *= 1. - .5 * knit * spotlight(half_ - vec2((half_.y - 478.) * -.2, 0.), vec2(461., 478.), vec2(1.7, 10.));
  paint.rgb *= 1. - vec3(.2, .3, .3) * clamp(smirk + grin, 0., 1.6) * spotlight(half_ - vec2(0., .006 * (half_.x - 517.) * (half_.x - 517.)), vec2(517., 517.), vec2(24., 1.7));
  paint.rgb *= 1. - .2 * clamp(grin + .4 * max(smirk - .6, 0.), 0., 1.) * spotlight(half_ - vec2((half_.y - 606.) * .55, 0.), vec2(494., 606.), vec2(4.5, 15.));
  paint.rgb *= mix(vec3(1.), vec3(.3, .22, .24), exp(-pow((p.x - 446.) / 34., 2.)) * (1. - smoothstep(500., 540., p.y))); // his hair shades the bridge of his nose
  // Light and shadow that carve the bones: cheeks, jaw, nose, lips, and the shade under his hair.
  float aside = abs(p.x - 449.);
  float carve = .34 * spotlight(half_, vec2(536., 596.), vec2(17., 46.)) + .2 * spotlight(half_, vec2(469., 566.), vec2(7., 30.)) + .22 * spotlight(p, vec2(455., 664.), vec2(26., 6.)) + .2 * spotlight(half_, vec2(478., 512.), vec2(12., 9.)) + .16 * spotlight(p, vec2(452., 613.), vec2(9., 9.))
    + .75 * smoothstep(80., 106., aside) * (1. - smoothstep(590., 660., p.y)) + .3 * smoothstep(20., 0., p.y - 442.);
  paint.rgb *= 1. - min(.8, carve) * vec3(.82, 1., .96);
  paint.rgb += vec3(.17, .145, .125) * (spotlight(half_, vec2(521., 541.), vec2(20., 9.)) + .8 * spotlight(p, vec2(449., 575.), vec2(3.5, 16.)) + .9 * spotlight(p, vec2(455., 650.), vec2(15., 2.6)) + .5 * spotlight(p, vec2(455., 690.), vec2(15., 7.)));
  paint.rgb *= 1. + .55 * white * step(lid, eye.y) * (1. - cover);
  paint.rgb += vec3(1., .95, .85) * spotlight(p - gaze * vec2(4., 1.), vec2(513., 491.5), vec2(2.1)) * step(lid + 1., eye.y) * (1. - cover);
  float teeth = mix(min(gap * (.3 + .2 * grin), 8.) * (1. - .5 * w * w), gap, clench), tooth = (p.x - 455.) / (7.6 - 1.6 * abs(w));
  vec3 mouthful = mix(vec3(.86, .77, .68) * (1. - .75 * smoothstep(.25, .85, abs(w))) * (.72 + .28 * smoothstep(.02, .14, abs(fract(tooth) - .5) < .5 ? .5 - abs(fract(tooth) - .5) : 0.)) * smoothstep(-.5, 2.5, into), vec3(.022, .004, .006), smoothstep(teeth, teeth + 1.2, into));
  mouthful = mix(mouthful, vec3(.2, .045, .045), smoothstep(gap * .7, gap, into) * .7 * (1. - clench));
  paint.rgb = mix(paint.rgb, mouthful, inside);
  // Fibres and a dark ring in the iris, and a wet line along the lower lid.
  vec2 into_ = p - iris; float ring = length(into_), seen_ = white * step(lid, eye.y) * (1. - cover);
  paint.rgb *= 1. + seen_ * (.22 * sin(atan(into_.y, into_.x) * 22.) * smoothstep(3., 6., ring) * (1. - smoothstep(9., 11., ring)) - .4 * smoothstep(9., 11., ring) * (1. - smoothstep(11.5, 13.5, ring)));
  paint.rgb += vec3(.32, .27, .25) * exp(-pow((eye.y - under + 1.) / 1.1, 2.)) * (1. - smoothstep(.55, .95, abs(across))) * (1. - shut);
  float ember = white * step(lid, eye.y) * (1. - cover) * smoothstep(.12, .4, paint.r - paint.b);
  diffuseColor *= vec4(paint.rgb, 1.);`;

// Cloth and hair move in the vertex shader. Hair hangs from its roots (the top of its texture),
// and the coat swings more the further it is below his waist.
const blow = (free, reach) => `
  float free = ${free}, wind = sin(time * 1.6 + mvPosition.x * 14. + mvPosition.y * 7.) + .5 * sin(time * 2.7 + mvPosition.x * 31.);
  mvPosition.x += free * (${reach} * wind + swing * ${reach} * 7.);
  mvPosition.z += free * ${reach} * .6 * cos(time * 1.9 + mvPosition.x * 11.);
  gl_Position = projectionMatrix * mvPosition;`;
const SWAY = {
  hair: blow("pow(smoothstep(.2, 1., vMapUv.y), 1.6)", ".0032"),
  // `rest` is where a point sits when he stands still, in metres. The skirts of the coat trail behind him,
  // swing with his steps and settle late; the collar and the ends of the cravat stir in the wind.
  coat: `
  float free = pow(smoothstep(1.04, .4, rest.y), 1.2), down = 1. - rest.y;
  float wave = sin(rest.x * 9. + rest.z * 7. - down * 6. + beat * 2.), wind = sin(time * 1.5 + rest.x * 8. + down * 4.) + .5 * sin(time * 2.6 + rest.x * 19.);
  mvPosition.x += free * (cloth.x + .009 * wind + .026 * cloth.z * wave + .03 * cloth.z * sign(rest.x) * smoothstep(.03, .2, abs(rest.x)) + (.012 + .085 * cloth.z) * sign(rest.x) * smoothstep(-.01, -.06, rest.z) * (1. - .75 * smoothstep(.05, .22, abs(rest.x)))); // the front opens for his legs
  mvPosition.z += free * (min(cloth.y, mix(.02, .2, smoothstep(-.08, .08, rest.z))) - .06 * cloth.z * smoothstep(.0, -.08, rest.z) + .02 * cloth.z * cos(rest.x * 14. + beat * 2. - down * 5.) + .008 * cos(time * 1.7 + rest.x * 11.));
  float knee = mix(knees.y, knees.x, smoothstep(-.05, .05, rest.x)), before = smoothstep(.04, -.06, rest.z);
  mvPosition.z += smoothstep(.98, .5, rest.y) * before * max(0., knee - .05) * .62; // a knee lifts the front panel on its side
  mvPosition.z -= free * (1. - before) * max(0., -knee) * .2;
  mvPosition.xyz += normalize(transformedNormal) * .0042 * chest * spotlight_(vec2(rest.y - 1.27, abs(rest.x) - .07), vec2(.13, .1)) * smoothstep(.02, -.06, rest.z); // he breathes
  mvPosition.y += free * free * .035 * cloth.z * (.5 + .5 * wave);
  float loose = smoothstep(.1, .16, abs(rest.x)) * smoothstep(1.3, 1.44, rest.y) * step(rest.y, 1.56) * step(abs(rest.x), .22) + smoothstep(1.26, 1.17, rest.y) * step(1.1, rest.y) * smoothstep(.06, .02, abs(rest.x));
  mvPosition.x += loose * (.0022 * wind + cloth.x * .05);
  fold = free * sin(rest.x * 40. * (1. - .25 * down) + 1.4 * sin(down * 6. - time * 1.1 - beat) + cloth.x * 30.) * (.45 + .55 * cloth.z);
  gl_Position = projectionMatrix * mvPosition;`,
  legs: "",
  neck: "",
};

// Ink-and-paint shading: soft light over the painted parts, flat tones on the rest, a warm edge light,
// and an outline drawn by a slightly larger copy turned inside out.
export function createLook() {
  const shared = { shade: { value: 0 }, gone: { value: 0 }, rim: { value: new THREE.Color("#ff9a5c") }, time: { value: 0 }, blink: { value: 0 }, smirk: { value: 0 }, open: { value: 0 }, brow: { value: 0 }, wide: { value: 0 }, wink: { value: 0 }, pucker: { value: 0 }, sad: { value: 0 }, grin: { value: 0 }, swing: { value: 0 }, gaze: { value: new THREE.Vector2() }, lamps: { value: new THREE.Vector2() }, cloth: { value: new THREE.Vector3() }, knees: { value: new THREE.Vector2() }, chest: { value: 0 }, veil: { value: 0 }, stretch: { value: 0 }, press: { value: 0 }, bite: { value: 0 }, beat: { value: 0 } };
  const ramp = new THREE.DataTexture(new Uint8Array([70, 150, 255, 255]), 4, 1, THREE.RedFormat);
  ramp.needsUpdate = true;

  const patch = (material, { outline = 0, glow = 0, late = 0, thin = 0, painted = 0, face = 0, plain = 0, glove = 0, gloss = 0, fringe = 0, sway = "" } = {}) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 seen, stood; varying float fold; attribute vec3 rest; uniform float time, swing, beat, open, chest; uniform vec3 cloth; uniform vec2 knees; float spotlight_(vec2 d, vec2 size) { d /= size; return exp(-dot(d, d)); }")
        .replace("#include <project_vertex>", `#include <project_vertex>
          fold = 0.; stood = rest;
          ${SWAY[sway] ?? ""}
          ${face || outline ? "#ifdef USE_MAP\n mvPosition.y -= open * .0075 * smoothstep(640., 676., 400. + vMapUv.y * 320.);\n#endif" : ""} // his jaw drops with his lips
          ${face ? "gl_Position = projectionMatrix * mvPosition;" : ""}
          ${outline ? `mvPosition.xyz -= normalize(transformedNormal) * ${outline.toFixed(5)} * clamp(-mvPosition.z * .5, .3, 1.4); gl_Position = projectionMatrix * mvPosition;` : ""}
          ${sway === "legs" ? "vec4 deeper = projectionMatrix * (mvPosition - vec4(0., 0., .1, 0.)); gl_Position.z = deeper.z / deeper.w * gl_Position.w;" : ""} // 10 cm deeper than they are, so a knee never shows through the coat
          seen = mvPosition.xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 seen, stood; varying float fold; uniform float shade, gone, time, veil; uniform vec3 rim;
          uniform float blink, smirk, open, brow, wide, wink, pucker, sad, grin, stretch, press, bite; uniform vec2 gaze, lamps;
          float spotlight(vec2 p, vec2 at, vec2 size) { vec2 d = (p - at) / size; return exp(-dot(d, d)); }
          float spot(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float cloud(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(mix(spot(i), spot(i + vec3(1,0,0)), f.x), mix(spot(i + vec3(0,1,0)), spot(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(spot(i + vec3(0,0,1)), spot(i + vec3(1,0,1)), f.x), mix(spot(i + vec3(0,1,1)), spot(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace("#include <map_fragment>", face ? FACE : `#include <map_fragment>\n${fringe ? "diffuseColor.a *= smoothstep(.27, .3, vMapUv.y + .11 * smoothstep(.2, .3, abs(vMapUv.x - .5)) + .035 * sin(vMapUv.x * 70.) + .02 * sin(vMapUv.x * 37.));" : ""}`) // above that the painting shows his hat
        .replace("#include <opaque_fragment>", `
          float burnt = 1.;
          if (gone > 0.) {
            float grain = cloud(seen * 24. + vec3(0., time * .25, 0.)) * .6 + cloud(seen * 80.) * .4; // an edge of fire that climbs from his coat to his hat
            burnt = seen.y + .5 + (grain - .5) * .26 - max(0., gone - ${late.toFixed(2)}) * 1.5 / (1. - ${late.toFixed(2)}) + .22;
            if (burnt < 0.) discard;
          }
          ${outline ? "outgoingLight = vec3(.018, .008, .02);" : ""}
          ${glove ? "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .75, .76), vMapUv.x > .5 ? .72 : .3); float round_ = dot(normal, normalize(vec3(-.5, .55, .67))); outgoingLight = diffuseColor.rgb * mix(vec3(.36, .27, .34), vec3(.98, .94, .9), smoothstep(-.3, .95, round_)) * (.42 + .58 * smoothstep(.05, .85, abs(dot(normal, normalize(seen)))));" : ""}
          ${sway === "legs" && !outline ? `
          // Wool trousers: a pressed crease down the front, fine stripes, and folds at the knee and over the shoe.
          float round_ = atan(abs(stood.x) - mix(.046, .07, smoothstep(-.28, .4, stood.y)), .02 - stood.z);
          float folds = sin(stood.y * 95. + round_ * 1.6) * exp(-pow((stood.y + .118) / .055, 2.)) + .7 * sin(stood.y * 62. - round_ * 2.) * exp(-pow((stood.y - .161) / .05, 2.));
          outgoingLight = vec3(.021, .018, .03) * (1. + 1.3 * smoothstep(-.2, .95, dot(normal, normalize(vec3(-.5, .45, .74))))) + vec3(.03, .027, .038) * exp(-round_ * round_ * 160.) + vec3(.017, .015, .02) * smoothstep(.95, .995, cos(round_ * 22.)) + vec3(.014, .012, .018) * folds;` : ""}
          ${gloss ? "vec3 shine = reflect(normalize(seen), normal); outgoingLight += vec3(.55, .5, .56) * smoothstep(.86, .93, dot(shine, normalize(vec3(-.35, .8, .5)))) + vec3(.1, .07, .1) * smoothstep(.55, .75, dot(shine, normalize(vec3(.6, .5, .6))));" : ""}
          ${plain ? "outgoingLight = diffuseColor.rgb * .97;" : painted ? "outgoingLight = diffuseColor.rgb * (.72 + .33 * smoothstep(-.25, .75, dot(normal, normalize(vec3(-.55, .5, .7)))));" : ""}
          ${painted && !face && !plain ? "outgoingLight = outgoingLight * (.78 + .5 * fold) + vec3(.017, .017, .025) * max(fold, 0.) + vec3(.02, .02, .03) * smoothstep(.35, 1., dot(normal, normalize(vec3(-.6, .35, .7))));" : ""}
          ${!outline && !glow ? `
          float edge = 1. - abs(dot(normal, normalize(-seen)));
          float lit = smoothstep(${(0.68 + thin).toFixed(2)}, ${(0.78 + thin).toFixed(2)}, edge) * smoothstep(.05, .5, abs(normal.x) * .8 + normal.y * .55) * (1. - smoothstep(.65, .92, normal.y));
          outgoingLight = outgoingLight * (1. - .97 * shade) + rim * lit * ${plain ? "0." : `(${face ? ".1" : painted ? ".04" : ".06"} + .5 * shade)`}; // the thin edges of the collar and tie would only sparkle
          // street lamps on his left and the moon on his right run along his edges
          float side_ = abs(normal.x), wrap = smoothstep(.45, .98, side_) * (.1 * edge + 2.3 * pow(edge, 4.));
          outgoingLight += (normal.x < 0. ? vec3(1., .56, .27) * lamps.x : vec3(.95, .2, .24) * lamps.y) * wrap * ${plain ? "0." : face ? ".5" : "1."};` : ""}
          ${face ? "outgoingLight *= 1. - .955 * brim;" : ["hair", "neck"].includes(sway) ? "outgoingLight *= 1. - .85 * veil;" : ""}
          ${face ? "outgoingLight += vec3(1.5, .72, .16) * ember * max(shade, brim) * 1.3;" : ""}
          outgoingLight = mix(outgoingLight, vec3(.035, .012, .014), smoothstep(.2, .03, burnt) * step(.001, gone) * .92); // chars before it burns
          outgoingLight += (vec3(.9, .16, .03) * smoothstep(.075, 0., burnt) + vec3(2.4, 1.1, .3) * smoothstep(.016, 0., burnt)) * step(.001, gone);
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `mystic${outline}${glow}${late}${thin}${painted}${face}${plain}${glove}${gloss}${fringe}${sway}`;
    return material;
  };

  return {
    shared,
    toon: (settings, options) => patch(new THREE.MeshToonMaterial({ gradientMap: ramp, ...settings }), options),
    flat: (settings) => patch(new THREE.MeshBasicMaterial(settings), { glow: 1 }),
    outline: (width, late, sway) => patch(new THREE.MeshToonMaterial({ side: THREE.BackSide }), { outline: width, late, sway }),
  };
}
