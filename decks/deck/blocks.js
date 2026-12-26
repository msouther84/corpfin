/* Pieces shared by the decks for Topics 5 to 11: drawing helpers, simple chart forms, and one public-data
 * estimate of each company's market value and cost of capital. Load after lib.js, deck.js and header.js.
 * Colors come from deck.css; the extra greens and ochres are the ones Topic 1 introduced. */
const BX = (() => {
  const {el, scale, nz, $} = CF;
  const MINUS = "\u2212", OCHRE = "#a8842c", OCHRE_LIGHT = "#dcc98f", GREEN = "#1f4d3a", GREEN_MID = "#5f9a83", SLATE_MID = "#5683a0";
  const C = {g: "var(--garnet)", s: "var(--slate)", sl: "var(--slate-light)", st: "var(--stone)", ink: "var(--ink)", ink2: "var(--ink2)", rule: "var(--rule)", soft: "var(--soft)", MINUS, OCHRE, OCHRE_LIGHT, GREEN, GREEN_MID, SLATE_MID};
  const byId = id => document.getElementById(id);
  const ok = v => v != null && isFinite(v);
  const rnd = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

  /* ---------- numbers ---------- */
  const group = (v, d = 0) => Math.abs(v).toLocaleString("en-US", {minimumFractionDigits: d, maximumFractionDigits: d});
  const sign = v => v < 0 ? MINUS : "";
  const n0 = (v, d = 0) => sign(rnd(v, d)) + group(v, d);
  const usd = (v, d = 0) => sign(rnd(v, d)) + "$" + group(v, d);
  const pc = (v, d = 1) => !ok(v) ? "none" : sign(rnd(v * 100, d)) + group(v * 100, d) + "%";
  // $ millions as "$1,234.5B" or "$123M"
  const money = (v, d = 1) => Math.abs(v) < 1000 ? usd(v) + "M" : usd(v / 1000, d) + "B";
  const poss = n => /'s$/.test(n) ? n : /s$/.test(n) ? n + "'" : n + "'s";
  const SHORT = {DAL: "Delta", DUK: "Duke", LLY: "Eli Lilly", LMT: "Lockheed", FCX: "Freeport", VKTX: "Viking"};
  const sn = t => SHORT[t] || (CF.data.firms[t] || (CF.extra && CF.extra.peer_firms[t]) || {name: t}).name;

  /* ---------- drawing ---------- */
  const T = (p, x, y, text, a = {}) => el("text", {x, y, text, ...a}, p);
  const lines = (p, x, y, arr, a = {}, lh = 18) => arr.map((s, i) => T(p, x, y + i * lh, s, a));
  const G = (p, a = {}) => el("g", a, p);
  const R = (p, x, y, w, h, fill, a = {}) => el("rect", {x, y, width: Math.max(0, w), height: Math.max(0, h), fill, ...a}, p);
  const L = (p, x1, y1, x2, y2, stroke = C.ink, w = 1.5, a = {}) => el("line", {x1, y1, x2, y2, stroke, "stroke-width": w, ...a}, p);
  const path = pts => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const line = (p, pts, stroke, w = 3, a = {}) => el("path", {d: path(pts), fill: "none", stroke, "stroke-width": w, "stroke-linejoin": "round", ...(a["stroke-dasharray"] ? {} : {class: "draw", pathLength: 1}), ...a}, p);
  const dot = (p, x, y, r, fill, a = {}) => el("circle", {cx: x, cy: y, r, fill, ...a}, p);
  const arrow = (p, x1, y1, x2, y2, color = C.ink, w = 3) => {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len, h = 6 + w * 2, g = G(p);
    L(g, x1, y1, x2 - ux * h * 0.8, y2 - uy * h * 0.8, color, w);
    el("polygon", {fill: color, points: [[x2, y2], [x2 - ux * h - uy * h * 0.55, y2 - uy * h + ux * h * 0.55], [x2 - ux * h + uy * h * 0.55, y2 - uy * h - ux * h * 0.55]].map(q => q.map(v => v.toFixed(1)).join(",")).join(" ")}, g);
    return g;
  };
  // A box with a title and lines of smaller text, centered. o: {fill, color, ts, ss, stroke}
  const box = (p, x, y, w, h, title, sub = [], o = {}) => {
    const g = G(p), ts = o.ts || 17, ss = o.ss || 14, lh = ss * 1.28, tall = ts + (sub.length ? 6 + sub.length * lh : 0);
    R(g, x, y, w, h, o.fill || "#fff", {stroke: o.stroke || (o.fill ? "none" : C.rule), "stroke-width": 1.5, rx: 3});
    const yy = y + (h - tall) / 2 + ts * 0.85, col = o.color || (o.fill ? "#fff" : C.ink);
    T(g, x + w / 2, yy, title, {class: "h", "font-size": ts, fill: col, "text-anchor": "middle"});
    sub.forEach((s, i) => T(g, x + w / 2, yy + 5 + (i + 1) * lh, s, {"font-size": ss, fill: col, "text-anchor": "middle"}));
    return g;
  };
  const show = (e, on) => { const was = e.classList.contains("on"); e.classList.add("rv"); e.classList.toggle("on", !!on); if (on && !was) pop(e); return e; };
  const dim = (e, on) => { e.classList.add("dimmable"); e.classList.toggle("dim", !!on); return e; };
  const legend = (p, x, y, items, fs = 14) => {
    const g = G(p); let cx = x;
    items.forEach(([color, label]) => { R(g, cx, y - 11, 13, 13, color); T(g, cx + 19, y, label, {"font-size": fs}); cx += 40 + label.length * fs * 0.54; });
    return g;
  };

  /* ---------- chart forms ---------- */
  // Ranked horizontal bars. rows: [{name, v, text, color, bold}]. o: {x0, x1, top, bottom, max, min, fs}
  function hbars(svg, rows, o = {}) {
    const x0 = o.x0 ?? 170, x1 = o.x1 ?? 900, top = o.top ?? 10, bottom = o.bottom ?? 400, fs = o.fs ?? 14.5;
    const lo = Math.min(0, o.min ?? 0, ...rows.map(r => ok(r.v) ? r.v : 0)), hi = Math.max(o.max ?? 0, ...rows.map(r => ok(r.v) ? r.v : 0));
    const x = scale(lo, hi || 1, x0, x1), band = (bottom - top) / rows.length, h = Math.min(o.h ?? 26, band * 0.72);
    const gs = rows.map((r, i) => {
      const g = G(svg), y = top + band * i + (band - h) / 2, neg = ok(r.v) && r.v < 0;
      T(g, x0 - 10, y + h / 2 + fs * 0.36, r.name, {"text-anchor": "end", "font-size": fs, "font-weight": r.bold ? 700 : 500});
      if (ok(r.v)) R(g, Math.min(x(0), x(r.v)), y, Math.max(1.5, Math.abs(x(r.v) - x(0))), h, r.color || C.s, {class: "anim gx" + (neg ? " neg" : ""), style: `animation-delay:${i * 35}ms`});
      T(g, (neg ? x(0) : Math.max(x(0), ok(r.v) ? x(r.v) : x(0))) + 8, y + h / 2 + fs * 0.36, r.text, {class: "val", "font-size": fs});
      return g;
    });
    L(svg, x(0), top, x(0), bottom, C.ink, 1.2);
    return {x, band, gs, y: i => top + band * (i + 0.5)};
  }
  // Grouped columns. series: [{vals, color, fmt}]
  function cols(svg, o) {
    const x0 = o.x0 ?? 60, x1 = o.x1 ?? 960, top = o.top ?? 40, bottom = o.bottom ?? 320, k = o.series.length, n = o.labels.length, fs = o.fs ?? 14;
    const all = o.series.flatMap(s => s.vals.filter(ok)).concat(o.include || []), y = scale(Math.min(0, ...all), Math.max(0, ...all) || 1, bottom, top);
    const band = (x1 - x0) / n, bw = band * (o.fill ?? 0.66) / k, base = G(svg);
    const gs = o.series.map((s, j) => s.vals.map((v, i) => {
      const g = G(svg); if (!ok(v)) return g;
      const x = x0 + band * i + (band - bw * k) / 2 + bw * j, yy = Math.min(y(0), y(v)), h = Math.max(1.5, Math.abs(y(v) - y(0)));
      R(g, x + 1, yy, bw - 2, h, typeof s.color === "function" ? s.color(v, i) : s.color, {class: v < 0 ? "gy neg" : "gy", style: `animation-delay:${i * 45}ms`});
      if (s.fmt !== false) T(g, x + bw / 2, v >= 0 ? yy - 6 : yy + h + fs, (s.fmt || n0)(v, i), {"text-anchor": "middle", class: "val halo2", "font-size": fs});
      return g;
    }));
    L(base, x0, y(0), x1, y(0), C.ink, 1.2);
    o.labels.forEach((t, i) => [].concat(t).forEach((s, j) => T(base, x0 + band * (i + 0.5), (o.labelY ?? bottom + 20) + j * 16, s, {"text-anchor": "middle", "font-size": fs, fill: "var(--ink2)"})));
    return {y, band, gs, x: i => x0 + band * (i + 0.5)};
  }
  // One stacked column, parts from the top down: [label, value, color, textColor]. px: picture units per unit of value.
  function stack(p, x, w, bottom, px, parts, o = {}) {
    const g = G(p, {class: "gw"}), total = parts.reduce((a, q) => a + q[1], 0), top = bottom - total * px; let y = top;
    parts.forEach(([label, v, color, tc]) => {
      const h = v * px;
      if (v > 0) {
        R(g, x, y, w, h, color, {stroke: "var(--bg)", "stroke-width": 1.5});
        const t = [].concat(label), fs = o.fs || 14.5;
        if (h > t.length * fs * 1.2) t.forEach((s, j) => T(g, x + w / 2, y + h / 2 + fs * 0.36 + (j - (t.length - 1) / 2) * fs * 1.2, s, {"text-anchor": "middle", "font-size": fs, "font-weight": 600, fill: tc || "#fff"}));
        else T(g, x + w + 8, y + h / 2 + fs * 0.36, t.join(" "), {"font-size": fs, "font-weight": 600});
      }
      y += h;
    });
    return {top, g};
  }


  /* ---------- motion ---------- */
  // Marks arrive with their slide or build step: columns grow from the axis, lines are drawn, large figures count up.
  // Nothing here runs when the reader asks for reduced motion, which is also how the fit check loads a deck.
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clocks = new WeakMap();
  // Put a class on an element for a moment, restarting whatever the class animates.
  function again(e, cls, ms) {
    if (still || !e) return;
    e.classList.remove(cls); void e.getBoundingClientRect(); e.classList.add(cls);
    const k = clocks.get(e) || {}; clearTimeout(k[cls]); k[cls] = setTimeout(() => e.classList.remove(cls), ms); clocks.set(e, k);
  }
  const pop = e => { if (!still && e.closest && e.closest(".slide.now")) again(e, "pop", 1100); };
  // "$1,234.5B" -> what comes before the number, the number, its decimals and what follows
  const parse = s => { const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)([^\d]*)$/.exec(String(s).trim()); if (!m) return null; const raw = m[2].replace(/,/g, ""); return {pre: m[1], v: +raw, d: (raw.split(".")[1] || "").length, sep: m[2].includes(","), post: m[3]}; };
  const halt = e => { if (e._tw) { cancelAnimationFrame(e._tw.id); e._tw = null; } };
  function count(e, from, b, text, ms) {
    halt(e); const t0 = performance.now(), tw = e._tw = {text, cur: from, id: 0};
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), q = 1 - (1 - k) ** 3; tw.cur = from + (b.v - from) * q;
      if (k >= 1) { e.textContent = text; e._tw = null; return; }
      e.textContent = b.pre + tw.cur.toLocaleString("en-US", {minimumFractionDigits: b.d, maximumFractionDigits: b.d, useGrouping: b.sep}) + b.post;
      tw.id = requestAnimationFrame(step);
    };
    tw.id = requestAnimationFrame(step);
  }
  // A play button beside every slider runs it up to its highest value, down to its lowest and back to where it was.
  const running = new Set();
  function stopSweep(inp) { if (!inp._sw) return; cancelAnimationFrame(inp._sw.id); const {v0, btn} = inp._sw; inp._sw = null; running.delete(inp); btn.classList.remove("on"); btn.setAttribute("aria-pressed", "false"); setRange(inp, v0); }
  function setRange(inp, v) { const lo = +inp.min, st = +inp.step || 1, s = String(+(Math.round((v - lo) / st) * st + lo).toFixed(6)); if (inp.value !== s) { inp.value = s; inp.dispatchEvent(new Event("input", {bubbles: true})); } }
  function sweep(inp, btn) {
    if (inp._sw) return stopSweep(inp);
    const lo = +inp.min, hi = +inp.max, v0 = +inp.value, legs = [[v0, hi], [hi, lo], [lo, v0]], total = legs.reduce((a, [p, q]) => a + Math.abs(q - p), 0) || 1, ms = 5600, t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / ms); let d = (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2) * total;
      if (k >= 1) return stopSweep(inp);
      for (let i = 0; i < 3; i++) { const [p, q] = legs[i], len = Math.abs(q - p); if (d <= len || i === 2) { setRange(inp, len ? p + (q - p) * Math.min(1, d / len) : q); break; } d -= len; }
      inp._sw.id = requestAnimationFrame(tick);
    };
    inp._sw = {v0, btn, id: requestAnimationFrame(tick)}; running.add(inp); btn.classList.add("on"); btn.setAttribute("aria-pressed", "true");
  }
  function playable(s) {
    s.querySelectorAll(".controls input[type=range]").forEach(inp => {
      const lab = inp.closest("label"); if (!lab || lab.querySelector(".play")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "play"; b.setAttribute("aria-pressed", "false");
      b.title = "Play: run this slider through its range and back"; b.setAttribute("aria-label", b.title); lab.append(b);
      b.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); sweep(inp, b); });
      inp.addEventListener("pointerdown", () => stopSweep(inp));
    });
  }
  const prog = document.createElement("div"); prog.id = "bx-prog"; document.body.append(prog);
  document.addEventListener("deck:slide", ev => {
    const all = [...document.querySelectorAll("#deck .slide")], s = all[ev.detail]; if (!s) return;
    [...running].forEach(stopSweep);
    all.forEach(q => q.classList.toggle("now", q === s));
    prog.style.width = (all.length > 1 ? ev.detail / (all.length - 1) * 100 : 100) + "%";
    playable(s); again(s, "enter", 1700);
    if (!still) s.querySelectorAll(".big").forEach(e => { if (e.children.length || e.classList.contains("veil")) return; const text = e._tw ? e._tw.text : e.textContent, b = parse(text); if (b && b.v) count(e, 0, b, text, 750); });
  });

  /* ---------- a slide and its company ---------- */
  // draw(svg, s, t) runs again for each company and returns the function to call on each build step.
  function slide(id, draw, o = {}) {
    const s = byId(id), svg = $(s, "svg"); if (svg) svg.setAttribute("preserveAspectRatio", "xMidYMin meet");   // pictures start level with the text beside them
    let onstep = null, first = true;
    if (o.pick) {
      let c = $(s, ".controls"); if (!c) { c = el("div", {class: "controls"}); $(s, ".body .col:last-child").prepend(c); }
      c.prepend(CF.firmPicker(o.pick === true ? undefined : o.pick));
      CF.onFirm(t => { if (svg) svg.textContent = ""; onstep = draw(svg, s, t); if (!first) { Deck.reset(s); again(s, "swap", 1300); playable(s); } first = false; }, s);
    } else onstep = draw(svg, s);
    Deck.onStep(s, k => { if (typeof onstep === "function") onstep(k); });
  }
  // A large figure counts to its new value while its slide is on screen; everything else is set at once.
  const put = (s, q, html) => {
    const e = $(s, q); if (!e) return e; const h = String(html);
    if (!still && e.classList.contains("big") && s.classList.contains("now") && !/[<&]/.test(h)) {
      const a = parse(e._tw ? e._tw.text : e.textContent), b = parse(h);
      if (a && b && a.pre === b.pre && a.post === b.post && a.d === b.d && a.v !== b.v) { count(e, e._tw ? e._tw.cur : a.v, b, h, 240); return e; }
    }
    halt(e); e.innerHTML = h; return e;
  };
  // rows: arrays of cells, or {cells, cls}
  const table = (host, head, rows, cls = "") => {
    host.textContent = ""; const t = el("table", {class: "dtable " + cls}, host);
    if (head) { const r = el("tr", {}, el("thead", {}, t)); head.forEach(h => el("th", {html: h}, r)); }
    const b = el("tbody", {}, t);
    return rows.map(r => { const tr = el("tr", {class: r.cls || ""}, b); (r.cells || r).forEach(c => el("td", {html: c}, tr)); return tr; });
  };

  /* ---------- market values and cost of capital, from public sources ---------- */
  // The Damodaran industry whose unlevered beta stands for each company's business.
  const RET = "Retail (General)", SOFT = "Software (System & Application)";
  const IND = {AAPL: [["Computers/Peripherals", 1]], MSFT: [[SOFT, 1]], AMZN: [[RET, 0.5], [SOFT, 0.5]], COST: [[RET, 1]], WMT: [[RET, 1]], HD: [["Retail (Building Supply)", 1]],
    KSS: [[RET, 1]], TSLA: [["Auto & Truck", 1]], DAL: [["Air Transport", 1]], DUK: [["Power", 1]], LLY: [["Drugs (Pharmaceutical)", 1]], LMT: [["Aerospace/Defense", 1]],
    FCX: [["Metals & Mining", 1]], VKTX: [["Drugs (Biotechnology)", 1]]};
  const M = {tax: 0.21, data: null};
  async function load() {
    const m = M.data = await (await fetch("../data/public/market.json", {cache: "no-store"})).json(), im = m.implied;
    M.rf = rnd(m.rf, 4);
    // the premium that makes the S&P 500's expected cash flows worth today's index level, computed as in Topic 3
    const worth = r => { let cf = im.cash, tot = 0; for (let t = 1; t <= 5; t++) { cf *= 1 + im.growth; tot += cf / (1 + r) ** t; } return tot + cf * (1 + M.rf) / (r - M.rf) / (1 + r) ** 5; };
    let lo = M.rf + 1e-4, hi = 0.6;
    for (let i = 0; i < 80; i++) { const q = (lo + hi) / 2; if (worth(q) > im.index) lo = q; else hi = q; }
    M.erp = rnd(rnd(lo, 4) - M.rf, 4);
  }
  const cache = {};
  // Debt includes leases, counted as in Topic 3. Market value of equity = a recent price from a Form 4 x diluted shares.
  function firm(t) {
    if (cache[t]) return cache[t];
    const p = M.data.prices[t], y = CF.data.firms[t].years[0], x = M.data.leases[t] || {};
    const borrow = CF.debtOf(y) - (x.fin_in_debt ? nz(x.fin_lease) : 0), leases = nz(x.op_lease) + nz(x.fin_lease) + nz(x.fin_oblig), E = p.mktcap;
    let D = borrow + leases; if (D / E < 0.0005) D = 0;
    const betaU = rnd(IND[t].reduce((a, [k, w]) => a + w * M.data.betas[k]["Unlevered beta corrected for cash"], 0), 2);
    const V = E + D, small = E < 5000, tbl = small ? M.data.ratings.small : M.data.ratings.large;
    const f = {t, name: CF.data.firms[t].name, y, price: p.price, date: p.date, shares: p.shares, E, D, borrow, leases, V, ebit: y.operating_income, betaU, small, tbl,
      cash: CF.cashOf(y), wD: D / V, industry: IND[t].map(k => k[0]).join(" and ")};
    f.at = (d, e = f.ebit) => point(f, d, e);
    f.interest = D ? nz(x.interest) || nz(y.interest_expense) || nz(x.interest_paid) : 0;
    f.now = actual(f);
    f.grid = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => f.at(d / 10));
    f.best = f.grid.reduce((a, b) => b.wacc < a.wacc - 1e-9 ? b : a);
    return cache[t] = f;
  }
  // Cost of capital if debt were the share d of the firm's present market value. The rating depends on the interest
  // bill and the interest bill on the rating, so the two are solved together, starting from the best rating.
  function point(f, d, ebit) {
    const tbl = f.tbl, debt = d * f.V, rounds = []; let i = 0;
    for (let n = 0; n <= tbl.length; n++) {
      const rate = M.rf + tbl[i].spread, int = debt * rate, cov = int > 0 ? ebit / int : null;
      let j = cov == null ? (ebit > 0 ? 0 : tbl.length - 1) : tbl.findIndex(q => cov >= q.lo); if (j < 0) j = tbl.length - 1;
      rounds.push({rating: tbl[i].rating.split("/")[1], rate, int, cov, next: tbl[Math.max(i, j)].rating.split("/")[1]});
      if (debt === 0 || j <= i) break;     // the rating holds at its own interest rate
      i = j;
    }
    const kd = M.rf + tbl[i].spread, int = debt * kd, t = int > 0 ? M.tax * Math.min(int, Math.max(0, ebit)) / int : M.tax;
    const de = d / (1 - d), betaL = f.betaU * (1 + (1 - t) * de), ke = M.rf + betaL * M.erp, kdAT = kd * (1 - t);
    return {d, de, debt, int, cov: int > 0 ? ebit / int : null, rating: tbl[i].rating.split("/")[1], kd, kdAT, taxRate: t, betaL, ke, wacc: (1 - d) * ke + d * kdAT, rounds};
  }

  // Where the company stands today: its rating comes from the interest it really pays. Much of its debt was
  // borrowed at older, lower rates, so this can sit below the curve, which reprices every dollar of debt at today's rates.
  function actual(f) {
    const d = f.wD, cov = f.interest > 0 ? f.ebit / f.interest : null, tbl = f.tbl;
    let i = cov == null ? (f.ebit > 0 || !f.D ? 0 : tbl.length - 1) : tbl.findIndex(q => cov >= q.lo); if (i < 0) i = tbl.length - 1;
    const kd = M.rf + tbl[i].spread, t = f.interest > 0 ? M.tax * Math.min(f.interest, Math.max(0, f.ebit)) / f.interest : M.tax;
    const de = d / (1 - d), betaL = f.betaU * (1 + (1 - t) * de), ke = M.rf + betaL * M.erp, kdAT = kd * (1 - t);
    return {d, de, debt: f.D, int: f.interest, cov, rating: tbl[i].rating.split("/")[1], kd, kdAT, taxRate: t, betaL, ke, wacc: (1 - d) * ke + d * kdAT};
  }

  /* ---------- start a deck ---------- */
  // o: {source, open: {slide: ticker}, usual, build(data), header}
  async function deck(o) {
    const data = await CF.load(); await load(); await CF.loadExtra();
    byId("src").textContent = o.source;
    CF.openOn(o.open || {}, o.usual || "AAPL");
    o.build(data);
    CF.header(o.header || null);
    Deck.start();
  }
  return {C, byId, ok, rnd, n0, usd, pc, money, poss, sn, T, lines, G, R, L, path, line, dot, arrow, box, show, dim, legend, hbars, cols, stack, slide, put, table, M, load, firm, deck};
})();
