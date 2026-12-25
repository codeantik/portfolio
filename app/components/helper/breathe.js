// Lets the page answer taps and scrolls between two pieces of heavy work.
export const breathe = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((done) => setTimeout(done)));

// Hands the pictures and shaders of a scene to the graphics card one by one, so its first frame does not freeze the page.
export async function warm(renderer, scene, camera) {
  const maps = new Set();
  scene.traverse((o) => [o.material].flat().forEach((m) => m?.map && maps.add(m.map)));
  for (const map of maps) {
    renderer.initTexture(map);
    await breathe();
  }
  await renderer.compileAsync(scene, camera); // shaders are built off the main thread
}
