/* Applications in Corporate Finance: interactive textbook engine. Shared by every chapter.
   Scrolling drives everything: the text column moves, and each figure is told which step is on screen. */
const Book = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // A .scrolly block holds .step elements and one pinned figure. onStep(k) runs when step k reaches mid-screen.
  function scrolly(root, onStep) {
    const steps = [...root.querySelectorAll(".step")];
    let cur = -1;
    const go = k => {
      if (k === cur) return;
      cur = k; steps.forEach((s, i) => s.classList.toggle("on", i === k)); onStep(k);
    };
    const pick = () => {
      const mid = innerHeight * 0.55;
      let best = 0;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top + s.offsetHeight * 0.35 < mid) best = i; });
      go(best);
    };
    addEventListener("scroll", pick, {passive: true}); addEventListener("resize", pick);
    pick();
    return {step: () => cur};
  }

  // Elements with .reveal (and figures with .play) get the class "in" the first time they are seen.
  function reveals() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      {rootMargin: "0px 0px -12% 0px", threshold: 0.15});
    document.querySelectorAll(".reveal, .play").forEach(e => io.observe(e));
  }

  // Reading progress, and which section the reader is in.
  function chrome() {
    const bar = document.querySelector(".progress"), where = document.querySelector(".topbar .where");
    const secs = [...document.querySelectorAll("section[data-title]")], dots = [...document.querySelectorAll(".rail a")];
    const tick = () => {
      const h = document.documentElement;
      if (bar) bar.style.transform = `scaleX(${Math.min(1, h.scrollTop / (h.scrollHeight - innerHeight))})`;
      let on = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) on = i; });
      dots.forEach((d, i) => d.classList.toggle("on", i === on));
      if (where) where.textContent = on < 0 ? "" : secs[on].dataset.title;
    };
    addEventListener("scroll", tick, {passive: true}); tick();
  }

  // Count a number from one value to another, formatting each frame.
  function tween(node, from, to, format, ms = 700) {
    cancelAnimationFrame(node._raf);
    if (still || from === to) { node.textContent = format(to); return; }
    const t0 = performance.now();
    const frame = t => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      node.textContent = format(p === 1 ? to : from + (to - from) * e);
      if (p < 1) node._raf = requestAnimationFrame(frame);
    };
    node._raf = requestAnimationFrame(frame);
  }

  // Multiple-choice check: buttons carry data-ok on the right answer and data-fb with the explanation.
  function quizzes() {
    document.querySelectorAll(".quiz").forEach(q => {
      const fb = q.querySelector(".fb");
      q.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        q.querySelectorAll("button").forEach(x => x.classList.remove("right", "wrong"));
        b.classList.add(b.hasAttribute("data-ok") ? "right" : "wrong");
        fb.textContent = b.dataset.fb;
      }));
    });
  }

  // Company buttons under a figure: the chapter's featured companies, plus a list of the rest.
  function switcher(host, featured, all, colors, onPick) {
    const lbl = document.createElement("span"); lbl.className = "lbl"; lbl.textContent = "Try"; host.appendChild(lbl);
    const btns = featured.map(t => {
      const b = document.createElement("button"); b.textContent = all[t].name; b.style.setProperty("--c", colors[t]);
      b.addEventListener("click", () => onPick(t)); host.appendChild(b); return b;
    });
    const sel = document.createElement("select"), o0 = document.createElement("option");
    o0.textContent = "Another company…"; o0.value = ""; sel.appendChild(o0);
    Object.keys(all).filter(t => !featured.includes(t)).forEach(t => { const o = document.createElement("option"); o.value = t; o.textContent = all[t].name; sel.appendChild(o); });
    sel.addEventListener("change", () => sel.value && onPick(sel.value)); host.appendChild(sel);
    return t => { btns.forEach((b, i) => b.classList.toggle("on", featured[i] === t)); sel.value = featured.includes(t) ? "" : t; };
  }

  // Replace {{TICKER.key}} in the chapter text with figures computed from the data file.
  function fill(root, values) {
    root.innerHTML = root.innerHTML.replace(/\{\{([A-Z]+)\.(\w+)\}\}/g, (m, t, k) => (values[t] && values[t][k] != null) ? values[t][k] : m);
  }

  return {scrolly, reveals, chrome, tween, quizzes, switcher, fill};
})();
