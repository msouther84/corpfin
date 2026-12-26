/* Deck engine: navigation, step builds, full screen. No dependencies.
 *
 * A slide is <section class="slide" data-steps="N">. Elements inside with data-step="k"
 * appear once the slide has reached step k. A slide can also listen for its step:
 *   Deck.onStep(sectionElement, step => { ... })
 * Next advances the build before it advances the slide, so a clicker steps through builds.
 */
const Deck = (() => {
  const deck = document.getElementById("deck");
  const slides = [...deck.querySelectorAll(".slide")];
  const listeners = new Map();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0;

  const count = document.getElementById("count");
  const msg = document.getElementById("msg");

  const steps = s => +(s.dataset.steps || 0);
  const cur = s => +(s.dataset.cur || 0);

  function setStep(s, k) {
    s.dataset.cur = k;
    s.querySelectorAll("[data-step]").forEach(el => el.classList.toggle("on", +el.dataset.step <= k));
    (listeners.get(s) || []).forEach(fn => fn(k));
  }

  // Tell other scripts (present.js) that a different slide is up.
  let told = -1;
  const tell = () => { if (index !== told) { told = index; document.dispatchEvent(new CustomEvent("deck:slide", {detail: index})); } };

  function show(i, opts = {}) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    deck.scrollTo({left: slides[index].offsetLeft, behavior: reduce || opts.jump ? "auto" : "smooth"});
    count.textContent = `${index + 1} / ${slides.length}`;
    history.replaceState(null, "", "#" + (index + 1));
    tell();
  }

  function next() {
    const s = slides[index];
    if (cur(s) < steps(s)) return setStep(s, cur(s) + 1);
    if (index < slides.length - 1) show(index + 1);
  }

  function prev() {
    const s = slides[index];
    if (cur(s) > 0) return setStep(s, cur(s) - 1);
    if (index > 0) show(index - 1);
  }

  function fullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    document.documentElement.requestFullscreen().catch(() => {
      msg.textContent = "Full screen was blocked by the browser. Try pressing F11.";
      setTimeout(() => (msg.textContent = ""), 5000);
    });
  }

  document.addEventListener("keydown", e => {
    const inControl = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || "");
    // Clickers send Page Up / Page Down, so those always navigate.
    if (e.key === "PageDown") { e.preventDefault(); return next(); }
    if (e.key === "PageUp") { e.preventDefault(); return prev(); }
    if (inControl) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    else if (e.key === "f" || e.key === "F") fullscreen();
    else if (e.key === "Home") show(0);
    else if (e.key === "End") show(slides.length - 1);
  });

  document.getElementById("prev").addEventListener("click", prev);
  document.getElementById("next").addEventListener("click", next);
  document.getElementById("full").addEventListener("click", fullscreen);
  addEventListener("resize", () => show(index, {jump: true}));

  // Keep the counter right if the presenter swipes or drags the deck.
  let t;
  deck.addEventListener("scroll", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const i = Math.round(deck.scrollLeft / deck.clientWidth);
      if (i !== index) { index = i; count.textContent = `${index + 1} / ${slides.length}`; history.replaceState(null, "", "#" + (index + 1)); tell(); }
    }, 120);
  });

  function start() {
    slides.forEach(s => setStep(s, 0));
    const fromHash = parseInt(location.hash.slice(1), 10);
    show(isFinite(fromHash) ? fromHash - 1 : 0, {jump: true});
  }

  return {
    start, next, prev, show,
    current: () => index,
    reset(section) { setStep(section, 0); },   // back to the first step of one slide
    onStep(section, fn) {
      if (!listeners.has(section)) listeners.set(section, []);
      listeners.get(section).push(fn);
      fn(cur(section));
    }
  };
})();
