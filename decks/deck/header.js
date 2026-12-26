/* The fixed slide header used with large.css. Call CF.header(map) once, after every slide is built and
 * before Deck.start():
 *   - the company picker moves out of each slide's body to the same place at the top right;
 *   - map draws a small marker beside it that shows which part of the topic a slide belongs to.
 * map: {lead: "ROE =", parts: [{name, color, before: "×"}, ...], on: {"slide-id": [index, ...]}}
 */
CF.header = map => {
  const {el} = CF;
  document.querySelectorAll("#deck .slide").forEach(s => {
    const stage = s.querySelector(".stage"), pick = s.querySelector(".controls > label.pick");
    if (pick) {
      const box = pick.parentNode;
      pick.classList.add("top");
      stage.appendChild(pick);
      if (!box.children.length) box.remove();
    }
    const on = map && map.on[s.id];
    if (!on) return;
    const w = el("div", {class: "where" + (pick ? "" : " alone"), role: "img",
      "aria-label": "This slide is about: " + on.map(i => map.parts[i].name).join(", ")}, stage);
    if (map.lead) el("span", {text: map.lead}, w);
    map.parts.forEach((p, i) => {
      if (p.before != null) el("span", {class: p.before ? "" : "gap", text: p.before}, w);
      el("span", {class: "p" + (on.includes(i) ? " on" : ""), style: `--c:${p.color}`, text: p.name}, w);
    });
  });
};

/* Each slide keeps its own company, so each can open on the one that shows its point best.
 * Call CF.openOn(map, usual) right after the data loads and before any slide is built:
 *   map: {"slide-id": ticker, ...}; usual: the company for a slide the map leaves out.
 * Then register with CF.onFirm(fn, section). A company picked by hand changes that slide only.
 * CF.setFirm(t) still changes every slide; check_decks.py uses it.
 */
CF.openOn = (map, usual) => {
  const slides = new Map();        // section -> {firm, subs}
  const own = s => {
    if (!slides.has(s)) slides.set(s, {firm: map[s.id] || usual || CF.state.firm, subs: []});
    return slides.get(s);
  };
  const enter = s => { CF.state.firm = own(s).firm; };
  const change = (s, t) => {
    const o = own(s);
    o.firm = t;
    enter(s);
    const sel = s.querySelector("select[data-firm]");
    if (sel) sel.value = t;
    o.subs.forEach(fn => { enter(s); fn(t); });
  };
  CF.onFirm = (fn, s) => { own(s).subs.push(fn); enter(s); fn(own(s).firm); };
  CF.setFirm = t => { [...slides.keys()].forEach(s => change(s, t)); CF.state.firm = t; };

  const picker = CF.firmPicker;
  CF.firmPicker = filter => {
    const label = picker(filter).cloneNode(true), sel = label.querySelector("select");   // a copy, without the deck-wide listener
    sel.dataset.firm = "";
    sel.addEventListener("change", () => change(sel.closest(".slide"), sel.value));
    return label;
  };

  // Whatever a slide does, on a step or a click, it does for its own company.
  const onStep = Deck.onStep;
  Deck.onStep = (s, fn) => onStep(s, k => { enter(s); fn(k); });
  document.querySelectorAll("#deck .slide").forEach(s => {
    ["pointerdown", "click", "input", "change", "keydown"].forEach(e => s.addEventListener(e, () => enter(s), true));
  });

  const header = CF.header;
  CF.header = m => {
    header(m);
    slides.forEach((o, s) => { const sel = s.querySelector("select[data-firm]"); if (sel) sel.value = o.firm; });
  };
};
