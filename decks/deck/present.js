/* Presenter tools. Link after deck.js, with present.css. No setup call.
 *   O  all slides at a glance; click one, or use the arrows and Enter, to go to it
 *   B  black screen (also "." as many clickers send); any key or tap brings the slide back
 *   P  pen; drawing belongs to the slide and is wiped when the slide changes
 * While the pen is out: Z undoes the last stroke, C clears.
 */
(() => {
  const bar = document.getElementById("bar"), deck = document.getElementById("deck");
  const make = (tag, props, parent) => { const e = Object.assign(document.createElement(tag), props); if (parent) parent.appendChild(e); return e; };
  const slides = () => [...deck.querySelectorAll(":scope > .slide")];
  const full = document.getElementById("full");
  full.addEventListener("click", () => full.blur());
  const tool = (text, title, fn) => {
    const b = make("button", {type: "button", textContent: text, title});
    b.addEventListener("click", () => { fn(); b.blur(); });
    bar.insertBefore(b, full);
    return b;
  };

  /* ---------- blank screen ---------- */
  const blank = make("div", {id: "blank", hidden: true}, document.body);
  blank.addEventListener("click", () => (blank.hidden = true));

  /* ---------- overview ---------- */
  const over = make("div", {id: "overview", hidden: true}, document.body);
  over.setAttribute("role", "dialog"); over.setAttribute("aria-label", "All slides");
  const close = () => { over.hidden = true; over.textContent = ""; };
  const open = () => {
    penOff();
    const head = make("div", {className: "ov-head"}, over);
    make("b", {textContent: "All slides"}, head);
    make("span", {textContent: "Click a slide to go to it"}, head);
    make("button", {type: "button", textContent: "Close (O)"}, head).addEventListener("click", close);
    const grid = make("div", {className: "ov-grid"}, over);
    const list = slides().map((s, i) => {
      const b = make("button", {type: "button", className: "ov" + (i === Deck.current() ? " here" : "")}, grid);
      const c = s.cloneNode(true);
      // a copied menu or slider starts from its first setting, so set it to what the slide shows
      const from = s.querySelectorAll("select, input");
      c.querySelectorAll("select, input").forEach((e, k) => (e.value = from[k].value));
      c.querySelectorAll(".ink").forEach(e => e.remove());
      c.inert = true;
      make("span", {className: "ov-pic"}, b).appendChild(c);
      const cap = make("span", {className: "ov-name"}, b);
      make("i", {textContent: i + 1}, cap);
      make("span", {textContent: (s.querySelector("h2, h1") || {}).innerText?.replace(/\s+/g, " ") || ""}, cap);
      b.addEventListener("click", () => { close(); Deck.show(i, {jump: true}); });
      return b;
    });
    over.hidden = false;
    list[Deck.current()].focus();
    list[Deck.current()].scrollIntoView({block: "center"});
  };
  const moveIn = key => {
    const list = [...over.querySelectorAll(".ov")], at = Math.max(0, list.indexOf(document.activeElement));
    const cols = list.filter(b => b.offsetTop === list[0].offsetTop).length;
    const by = {ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1, ArrowDown: cols, ArrowUp: -cols}[key];
    const to = key === "Home" ? 0 : key === "End" ? list.length - 1 : at + by;
    if (list[to]) list[to].focus();
  };

  /* ---------- pen ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const KINDS = {pen: {stroke: "#c8102e", "stroke-width": 3.2}, mark: {stroke: "#ffd84d", "stroke-width": 20, opacity: 0.45}};
  let penning = false, kind = "pen", ink = null, stylus = false;
  const box = make("div", {id: "pen", hidden: true}, document.body);
  const pick = k => { kind = k; penB.classList.toggle("on", k === "pen"); markB.classList.toggle("on", k === "mark"); };
  const penBtn = (text, fn, dot) => {
    const b = make("button", {type: "button", textContent: text}, box);
    if (dot) b.style.setProperty("--dot", dot);
    b.addEventListener("click", () => { fn(); b.blur(); });
    return b;
  };
  const penB = penBtn("Pen", () => pick("pen"), KINDS.pen.stroke), markB = penBtn("Highlighter", () => pick("mark"), KINDS.mark.stroke);
  const undo = () => ink && ink.lastChild && ink.lastChild.remove();
  const wipe = () => { if (ink) ink.textContent = ""; };
  penBtn("Undo", undo); penBtn("Clear", wipe); penBtn("Done", () => penOff());
  pick("pen");

  // One transparent sheet over the current slide, in slide units, so ink stays put when the window is resized.
  const sheet = () => {
    if (ink) ink.remove();
    ink = document.createElementNS(NS, "svg");
    ink.setAttribute("class", "ink"); ink.setAttribute("viewBox", "0 0 1600 900"); ink.setAttribute("aria-hidden", "true");
    slides()[Deck.current()].querySelector(".stage").appendChild(ink);
    let path = null, pts = [];
    const at = e => { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1600, (e.clientY - r.top) / r.height * 900]; };
    const line = () => {       // a smooth curve through the midpoints of what was drawn
      const f = p => p.map(v => v.toFixed(1)).join(",");
      let d = `M${f(pts[0])}`;
      for (let i = 1; i < pts.length - 1; i++) d += ` Q${f(pts[i])} ${f([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2])}`;
      path.setAttribute("d", d + ` L${f(pts[pts.length - 1])}`);
    };
    ink.addEventListener("pointerdown", e => {
      if (e.button || !penning) return;
      if (e.pointerType === "pen") stylus = true;
      if (e.pointerType === "touch" && stylus) return;       // a palm resting beside a stylus
      e.preventDefault();
      try { ink.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already lifted */ }
      path = document.createElementNS(NS, "path");
      Object.entries(KINDS[kind]).forEach(([k, v]) => path.setAttribute(k, v));
      ink.appendChild(path); pts = [at(e)]; line();
    });
    ink.addEventListener("pointermove", e => {
      if (!path) return;
      const more = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (more.length ? more : [e]).forEach(m => pts.push(at(m)));
      line();
    });
    ["pointerup", "pointercancel"].forEach(n => ink.addEventListener(n, () => (path = null)));
  };
  const penOn = () => { penning = true; if (!ink) sheet(); document.body.classList.add("penning"); box.hidden = false; penBar.classList.add("on"); };
  function penOff() { penning = false; document.body.classList.remove("penning"); box.hidden = true; penBar.classList.remove("on"); }
  const penToggle = () => (penning ? penOff() : penOn());
  document.addEventListener("deck:slide", () => { if (ink) { ink.remove(); ink = null; } if (penning) sheet(); });

  /* ---------- buttons and keys ---------- */
  tool("Slides (O)", "See all slides and jump to one", open);
  tool("Blank (B)", "Black screen; any key or tap brings the slide back", () => (blank.hidden = false));
  const penBar = tool("Pen (P)", "Draw on the slide", penToggle);

  // Runs before the deck's own keys, so an open overview or a blank screen keeps the slide where it is.
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!blank.hidden) { stop(); blank.hidden = true; return; }
    if (!over.hidden) {
      if (k === "o" || k === "Escape") { stop(); close(); }
      else if (/^(Arrow|Page|Home|End)/.test(k)) { stop(); moveIn(k); }
      else if (k !== "Enter" && k !== "Tab" && k !== "Shift" && k !== " ") stop();
      else e.stopImmediatePropagation();
      return;
    }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || "")) return;
    if (k === "o") { stop(); open(); }
    else if (k === "b" || k === ".") { stop(); blank.hidden = false; }
    else if (k === "p") { stop(); penToggle(); }
    else if (penning && k === "Escape") { stop(); penOff(); }
    else if (penning && k === "z") { stop(); undo(); }
    else if (penning && k === "c") { stop(); wipe(); }
  }, true);

  // After a company is chosen from a menu, the arrow keys go back to moving the slides.
  let byKey = false;
  deck.addEventListener("keydown", () => (byKey = true), true);
  deck.addEventListener("pointerdown", () => (byKey = false), true);
  deck.addEventListener("change", e => { if (e.target.matches("select") && !byKey) e.target.blur(); });

  // Full screen: the bar appears when the pointer or a finger is near the bottom edge.
  const near = e => bar.classList.toggle("near", innerHeight - e.clientY < 56);
  ["pointermove", "pointerdown"].forEach(n => addEventListener(n, near, true));
})();
