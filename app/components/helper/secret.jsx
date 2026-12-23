"use client";

// Tell the page a secret was touched. The scene around it gets data-touched for a moment, so its CSS can react.
export function touch(id, element) {
  const scene = element?.closest("section, footer");
  if (scene) {
    scene.dataset.touched = id;
    clearTimeout(scene.touchTimer);
    scene.touchTimer = setTimeout(() => delete scene.dataset.touched, 2600);
  }
  window.dispatchEvent(new CustomEvent("secret", { detail: id }));
}

// An invisible hand-hold over something drawn. `act` is what the mystic does about it, see mystic-mind.js.
export default function Secret({ id, label, act, className = "", ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`secret ${className}`}
      onClick={(e) => {
        if (act) window.dispatchEvent(new CustomEvent("mystic:act", { detail: act }));
        if (id === "cards") window.dispatchEvent(new Event("mystic:deal"));
        touch(id, e.currentTarget);
      }}
      {...props}
    />
  );
}
