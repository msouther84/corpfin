/* Chapter 2: financial statement analysis. Every figure on the page is drawn here from the public data files. */
(async () => {
  const data = await CF.load(), X = await CF.loadExtra();
  const {fmt, el, keyed, set, prune, scale, niceTicks, nz, ratios} = CF;
  const $ = (s, r = document) => r.querySelector(s), main = $("main");
  const FEAT = ["HD", "MSFT", "COST"];
  const COLOR = {HD: "var(--hd)", MSFT: "var(--msft)", COST: "var(--cost)"}, HEX = {HD: "#e8641b", MSFT: "#2378c9", COST: "#12946b"};
  const hex = t => HEX[t] || "#6b6480";
  const INK = "#1b1a1f", INK2 = "#56535c", RULE = "#e4dfd8", CM = "#b3203a", CT = "#c98a1b", CL = "#5b5bd6", GREEN = "#12946b", GARNET = "#8c1027";
  const tickers = Object.keys(data.firms);
  const SHORT = {DAL: "Delta", DUK: "Duke", LLY: "Lilly", LMT: "Lockheed", FCX: "Freeport", VKTX: "Viking", HD: "Home Depot"};
  const name = t => (data.firms[t] || X.peer_firms[t]).name, sn = t => SHORT[t] || name(t);
  const yrs = t => data.firms[t].years, R = (t, i = 0) => ratios(yrs(t)[i], yrs(t)[i + 1]);
  const pc = (v, d = 1) => fmt.pct(v, d), xx = (v, d = 2) => fmt.x(v, d), M = v => fmt.m(v), days = v => fmt.days(v);
  const bil = v => `${v < 0 ? "\u2212" : ""}$${(Math.abs(v) / 1000).toFixed(1)} billion`, B1 = v => Math.round(v / 100) / 10, usdB = v => `${v < 0 ? "\u2212" : ""}$${Math.abs(v).toFixed(1)}B`;
  const perDollar = v => Math.abs(v) >= 1 ? `$${Math.abs(v).toFixed(2)}` : `${Math.round(Math.abs(v) * 100)} cents`;
  const src = `Source: SEC EDGAR company filings, as of ${fmt.date(data.as_of)}.`;
  const SALES = tickers.filter(t => yrs(t)[0].revenue > 0 && yrs(t)[0].equity > 0);
  const sub = list => Object.fromEntries(list.map(t => [t, data.firms[t]]));
  const T = (parent, x, y, text, a = {}) => el("text", {x, y, "font-size": 16, fill: INK, ...a, text}, parent);
  const kt = (svg, k, a) => set(keyed(svg, k, "text", {class: "anim", "font-size": 16, fill: INK}), a);
  const cycleOf = q => { const i = Math.round(q.invDays), c = Math.round(nz(q.recDays)), p = Math.round(q.payDays); return {i, c, p, n: i + c - p}; };

  /* ---------- figures quoted in the text ---------- */
  const V = {}, f = (v, fn) => v == null || !isFinite(v) ? "n/a" : fn(v);
  tickers.forEach(t => {
    const r = yrs(t)[0], q = R(t), pf = CF.note(t).public_float, cy = q.invDays != null && q.payDays != null ? cycleOf(q) : null;
    V[t] = {
      name: name(t), fy: r.fy, niM: M(r.net_income), eqM: M(r.equity), ni: bil(r.net_income), eq: bil(r.equity), sales: bil(nz(r.revenue)), assets: bil(r.total_assets),
      roe: f(q.roe, pc), roe0: f(q.roe, v => pc(v, 0)), per: f(q.roe, perDollar), margin: f(q.margin, pc), cents: f(q.margin, v => Math.round(v * 100)),
      turnover: f(q.turnover, xx), turnD: f(q.turnover, perDollar), mult: f(q.multiplier, xx), multD: f(q.multiplier, v => `$${v.toFixed(2)}`),
      roa: f(q.roa, pc), roic: f(q.roic, pc), gross: f(q.gross, pc), gross0: f(q.gross, v => pc(v, 0)), op: f(q.operating, pc),
      invDays: f(q.invDays, days), recDays: f(q.recDays, days), payDays: f(q.payDays, days), cycle: cy ? days(cy.n) : "n/a", cycleAbs: cy ? days(Math.abs(cy.n)) : "n/a",
      current: f(q.current, v => v.toFixed(2)), quick: f(q.quick, v => v.toFixed(2)), cashR: f(q.cashRatio, v => v.toFixed(2)),
      debtA: f(q.debtAssets, pc), debtE: f(q.debtEquity, xx), cov: f(q.coverage, v => xx(v, 1)), cashCov: f(q.cashCoverage, v => xx(v, 1)),
      fall: f(q.coverage, v => pc(1 - 1 / v, 0)), interest: f(r.interest_expense, bil), opinc: f(r.operating_income, bil),
      mb: pf && r.equity > 0 ? (pf.value / r.equity).toFixed(1) : "n/a", pe: pf && r.net_income > 0 ? (pf.value / r.net_income).toFixed(1) : "n/a",
      ppe: pc(nz(r.ppe_net) / r.total_assets, 0), buybacks: bil(nz(r.buybacks)), invTurn: f(q.invTurn, v => v.toFixed(1))
    };
  });
  {
    const H = Object.fromEntries(X.history.DAL.map(r => [r.fy, r])), h20 = H[2020], h19 = H[2019];
    V.DALH = {sales19: bil(h19.revenue), sales20: bil(h20.revenue), loss: bil(Math.abs(h20.operating_income)), borrowed: bil(h20.debt_issued),
      cur19: (h19.current_assets / h19.current_liabilities).toFixed(2), cur20: (h20.current_assets / h20.current_liabilities).toFixed(2),
      cov19: (h19.operating_income / h19.interest_expense).toFixed(1), cash19: bil(nz(h19.cash) + nz(h19.short_term_investments)), cash20: bil(nz(h20.cash) + nz(h20.short_term_investments))};
    const pts = X.market_pe.months, sorted = pts.map(p => p[2]).sort((a, b) => a - b), last = pts[pts.length - 1];
    V.MKT = {median: sorted[Math.floor(sorted.length / 2)].toFixed(1), last: last[2].toFixed(1), lastYear: last[0], lo: Math.round(sorted[0]), hi: Math.round(sorted[sorted.length - 1])};
  }
  Book.fill(main, V);

  // One figure: a card, an optional scroll sequence, and company buttons. draw(ticker, step) repaints it.
  function wire(cardId, scId, firms, plan, draw) {
    const card = document.getElementById(cardId), s = $(".fig-src", card), sw = $(".switch", card);
    if (s) s.textContent = src;
    let mark = () => {};
    const go = (t, k) => { card.style.setProperty("--firm", hex(t)); const b = $(".fig-q b", card); if (b) b.textContent = name(t); draw(t, k); mark(t); };
    if (sw) mark = Book.switcher(sw, FEAT.filter(x => firms.includes(x)), sub(firms), COLOR, t => go(t, 99));
    if (scId) Book.scrolly(document.getElementById(scId), k => go(...plan[k])); else go(...plan[0]);
  }

  /* ---------- 2.1: profit this year against value ---------- */
  {
    const card = $("#f-goal"), svg = $("svg", card), note = $(".fig-note", card);
    const plan = [100, 104, 108, 112, 117, 122], cut = [110, 100, 100, 100, 100, 100];
    const x = i => 40 + i * 110, bw = 76, y = scale(0, 135, 300, 30);
    el("line", {x1: 20, x2: 700, y1: y(0), y2: y(0), stroke: INK}, svg);
    const bars = plan.map((v, i) => {
      const solid = el("rect", {class: "anim", x: x(i), width: bw, y: y(v), height: y(0) - y(v), fill: "#2378c9", rx: 4}, svg);
      const extra = el("rect", {class: "anim", x: x(i), width: bw, y: y(v), height: 0, fill: i ? "none" : GARNET, stroke: i ? GARNET : "none", "stroke-dasharray": "5 4", "stroke-width": 2, rx: 4}, svg);
      const val = T(svg, x(i) + bw / 2, y(v) - 8, "", {class: "anim th", "text-anchor": "middle"});
      T(svg, x(i) + bw / 2, y(0) + 22, i ? `Year ${i + 1}` : "This year", {"text-anchor": "middle", "font-size": 15, fill: INK2});
      return {solid, extra, val};
    });
    Book.scrolly($("#sc-goal"), k => {
      const after = k >= 1;
      note.textContent = after ? "The manager cuts research spending by $10 this year. Profit: +$10 now, \u2212$63 over the next five years." : "The plan: spend on research every year, and profit grows.";
      bars.forEach((b, i) => {
        const v = after ? cut[i] : plan[i];
        if (i === 0) {
          set(b.solid, {y: y(plan[0]), height: y(0) - y(plan[0])});
          set(b.extra, {y: y(v), height: after ? y(plan[0]) - y(cut[0]) : 0});
          set(b.val, {y: y(v) - 8, text: after ? "$110 (+$10)" : "$100", fill: after ? GARNET : INK});
        } else {
          set(b.solid, {y: y(v), height: y(0) - y(v)});
          set(b.extra, {y: y(plan[i]), height: after ? y(cut[i]) - y(plan[i]) : 0});
          set(b.val, {y: y(plan[i]) - 8, text: after ? `\u2212$${plan[i] - cut[i]}` : `$${plan[i]}`, fill: after ? GARNET : INK});
        }
      });
    });
  }

  /* ---------- 2.1: ROE for every company, ranked ---------- */
  {
    const card = $("#f-rank"), svg = $("svg", card);
    $(".fig-src", card).textContent = src;
    const rows = tickers.map(t => ({t, v: R(t).roe})).filter(d => d.v != null).sort((a, b) => b.v - a.v);
    const rh = 36, top = 8, lo = Math.min(0, ...rows.map(d => d.v)) * 100, hi = Math.max(...rows.map(d => d.v)) * 100;
    const ticks = niceTicks(lo, hi, 5), x = scale(ticks[0], ticks[ticks.length - 1], 190, 640);
    svg.setAttribute("viewBox", `0 0 720 ${top + rows.length * rh + 30}`);
    ticks.forEach(v => {
      el("line", {x1: x(v), x2: x(v), y1: top, y2: top + rows.length * rh, stroke: v ? RULE : INK}, svg);
      T(svg, x(v), top + rows.length * rh + 20, `${v}%`, {"text-anchor": "middle", "font-size": 14, fill: INK2});
    });
    const marks = rows.map((d, i) => {
      const yy = top + i * rh, v = d.v * 100, g = el("g", {class: "fade"}, svg);
      T(g, 180, yy + rh / 2 + 5, name(d.t), {"text-anchor": "end"});
      const bar = el("rect", {class: "anim", x: Math.min(x(0), x(v)), y: yy + 6, width: Math.max(2, Math.abs(x(v) - x(0))), height: rh - 12, rx: 4, fill: "#a9a4b8"}, g);
      T(g, v >= 0 ? x(v) + 7 : x(0) + 7, yy + rh / 2 + 5, pc(d.v), {"font-weight": 700, "font-size": 15.5});
      return {g, bar, t: d.t};
    });
    Book.scrolly($("#sc-rank"), k => marks.forEach(m => {
      const lit = k === 0 ? [] : k === 1 ? ["HD", "MSFT"] : FEAT, on = lit.includes(m.t);
      m.g.setAttribute("opacity", k && !on ? 0.3 : 1);
      m.bar.setAttribute("fill", on ? hex(m.t) : "#a9a4b8");
    }));
  }

  /* ---------- 2.2: ROE = margin x turnover x leverage ---------- */
  {
    const card = $("#f-dup"), facs = [...card.querySelectorAll(".fac")], res = $(".dup-res", card), note = $(".fig-note", card);
    const max = ["margin", "turnover", "multiplier"].map(k => Math.max(...SALES.map(t => R(t)[k])));
    wire("f-dup", "sc-dup", SALES, [["HD", 0], ["HD", 1], ["MSFT", 1], ["COST", 1]], (t, k) => {
      const r = yrs(t)[0], q = R(t), on = k >= 1, w = (a, b) => `<span>${a}</span><span>${b}</span>`;
      const words = [["Net income", "<s>Sales</s>"], ["<s>Sales</s>", "<s>Assets</s>"], ["<s>Assets</s>", "Equity"]];
      const nums = [[M(r.net_income), M(r.revenue), pc(q.margin), q.margin], [M(r.revenue), M(r.total_assets), xx(q.turnover), q.turnover], [M(r.total_assets), M(r.equity), xx(q.multiplier), q.multiplier]];
      facs.forEach((fc, i) => {
        $(".frac2", fc).innerHTML = on ? w(nums[i][0], nums[i][1]) : w(...words[i]);
        $(".fv", fc).textContent = on ? nums[i][2] : "?";
        $(".meter i", fc).style.width = on ? Math.max(3, nums[i][3] / max[i] * 100) + "%" : "0%";
      });
      res.innerHTML = on ? `${sn(t)}: ${pc(q.margin)} \u00d7 ${q.turnover.toFixed(2)} \u00d7 ${q.multiplier.toFixed(2)} = <b>${pc(q.roe)}</b>`
        : "Sales cancels sales. Assets cancels assets. What is left is net income \u00f7 equity: <b>ROE</b>.";
      note.textContent = on ? "Dollar figures are in millions. The three factors are rounded, so their product can differ from ROE in the last digit. The bar under each factor compares it with the highest among the course companies." : "";
    });
  }

  /* ---------- 2.2: margin against turnover ---------- */
  {
    const svg = $("#f-routes svg"), W = 720, H = 470, m = {l: 62, r: 20, t: 34, b: 52};
    $("#f-routes .fig-src").textContent = src;
    const pts0 = SALES.map(t => ({t, m: R(t).margin * 100, x: R(t).turnover, q: R(t)}));
    const xmax = Math.ceil(Math.max(...pts0.map(d => d.x)) * 2 + 0.2) / 2, ymax = 45;
    const x = scale(0, xmax, m.l, W - m.r), y = scale(0, ymax, H - m.b, m.t);
    for (let v = 0; v <= ymax; v += 10) { el("line", {x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v ? RULE : INK}, svg); T(svg, m.l - 8, y(v) + 5, `${v}%`, {"text-anchor": "end", "font-size": 14, fill: INK2}); }
    for (let v = 0; v <= xmax; v += 0.5) T(svg, x(v), H - m.b + 20, v.toFixed(1), {"text-anchor": "middle", "font-size": 14, fill: INK2});
    T(svg, (m.l + W - m.r) / 2, H - 8, "Asset turnover: sales per $1 of assets", {"text-anchor": "middle", "font-size": 15});
    T(svg, 16, (m.t + H - m.b) / 2, "Profit margin: net income \u00f7 sales", {"text-anchor": "middle", "font-size": 15, transform: `rotate(-90 16 ${(m.t + H - m.b) / 2})`});
    [5, 10, 20, 30].forEach(roa => {
      let d = "";
      for (let v = roa / ymax; v <= xmax + 1e-9; v += 0.02) d += `${d ? "L" : "M"}${x(v).toFixed(1)},${y(roa / v).toFixed(1)}`;
      el("path", {d, fill: "none", stroke: CT, "stroke-width": 1.6, "stroke-dasharray": "5 5"}, svg);
      T(svg, x(roa / ymax) + (roa === 5 ? -6 : 2), m.t - (roa === 5 ? 20 : 7), `${roa}%`, {"text-anchor": "middle", "font-size": 13.5, fill: "#a26d0d"});
    });
    T(svg, W - m.r, m.t - 7, "dashed curves: equal profit per $1 of assets", {"text-anchor": "end", "font-size": 13.5, fill: "#a26d0d"});
    const ruler = T(svg, -999, -999, "", {opacity: 0}), width = (text, bold) => (set(ruler, {text, "font-weight": bold ? 700 : 400, "font-size": bold ? 16 : 14.5}), ruler.getComputedTextLength() + 6);
    const pts = pts0.map(d => ({...d, x: x(d.x), y: y(d.m), r: FEAT.includes(d.t) ? 9 : 6, text: sn(d.t), w: width(sn(d.t), FEAT.includes(d.t))})).sort((a, b) => FEAT.includes(b.t) - FEAT.includes(a.t));
    const where = CF.placeLabels(pts, 8, 18, {x0: m.l, x1: W - 2, y0: m.t, y1: H - m.b});
    pts.forEach((p, i) => {
      const on = FEAT.includes(p.t);
      if (where[i].far) el("line", {class: "pop", style: `--i:${i}`, x1: p.x, y1: p.y, x2: where[i].x - 2, y2: where[i].y - 5, stroke: "#a9a4b8"}, svg);
      el("circle", {class: "pop", style: `--i:${i}`, cx: p.x, cy: p.y, r: p.r, fill: on ? hex(p.t) : "#a9a4b8"}, svg);
      T(svg, where[i].x, where[i].y, p.text, {class: "pop halo", style: `--i:${i}`, "text-anchor": where[i].anchor, "font-weight": on ? 700 : 400, "font-size": on ? 16 : 14.5, fill: on ? hex(p.t) : INK});
    });
  }

  /* ---------- 2.3: leverage, one business financed two ways ---------- */
  {
    const card = $("#f-lever"), svg = $("svg", card), input = $("input", card), out = $("output", card), EARN = {good: 15, bad: 2}, RATE = 5;
    const roe = (debt, y) => (EARN[y] - RATE / 100 * debt) / (100 - debt) * 100;
    const top = 50, bot = 356, yb = scale(0, 100, bot, top), yr2 = scale(-38, 112, bot, top), x0 = 350;
    T(svg, 20, 24, "Assets", {class: "th"}); T(svg, 150, 24, "Who paid for them", {class: "th"}); T(svg, x0 - 30, 24, "Return on equity", {class: "th"});
    [-25, 0, 25, 50, 75, 100].forEach(v => { el("line", {x1: x0, x2: 636, y1: yr2(v), y2: yr2(v), stroke: v ? RULE : INK}, svg); T(svg, x0 - 7, yr2(v) + 5, `${v}%`, {"text-anchor": "end", "font-size": 14, fill: INK2}); });
    const draw = d => {
      input.value = d; out.textContent = `$${d}`;
      const e = 100 - d, lab = (k, xx0, yy, a, b, show) => { kt(svg, k + "t", {x: xx0, y: yy + 24, fill: "#fff", text: a, opacity: show ? 1 : 0}); kt(svg, k + "v", {x: xx0, y: yy + 45, fill: "#fff", "font-weight": 700, text: b, opacity: show ? 1 : 0}); };
      set(keyed(svg, "a", "rect", {x: 20, width: 115, fill: GREEN, rx: 6}), {y: top, height: bot - top}); lab("a", 30, top, "Assets", "$100", true);
      set(keyed(svg, "d", "rect", {class: "anim", x: 150, width: 125, fill: CL}), {y: top, height: yb(100 - d) - top});
      set(keyed(svg, "e", "rect", {class: "anim", x: 150, width: 125, fill: GARNET}), {y: yb(e), height: bot - yb(e)});
      lab("d", 160, top, "Debt", `$${d}`, d >= 20); lab("e", 160, yb(e), "Equity", `$${e}`, e >= 20);
      ["good", "bad"].forEach((yk, gi) => {
        const gx = x0 + 16 + gi * 142;
        [[0, "No debt", "#b9b4e8"], [d, d ? `$${d} debt` : "No debt", GARNET]].forEach(([debt, label, fill], j) => {
          const v = roe(debt, yk), k = yk + j, bx = gx + j * 64, show = j === 0 || d > 0 ? 1 : 0;
          set(keyed(svg, "b" + k, "rect", {class: "anim", x: bx, width: 54, y: yr2(0), height: 0, rx: 3}), {y: Math.min(yr2(0), yr2(v)), height: Math.max(1, Math.abs(yr2(v) - yr2(0))), fill, opacity: show});
          kt(svg, "v" + k, {x: bx + 27, y: v >= 0 ? yr2(v) - 7 : yr2(v) + 18, "text-anchor": "middle", "font-weight": 700, "font-size": 15, text: pc(v / 100), opacity: show});
          kt(svg, "n" + k, {x: bx + 27, y: bot + 20, "text-anchor": "middle", "font-size": 13.5, fill: INK2, text: label, opacity: show});
        });
        kt(svg, "g" + yk, {x: gx + 59, y: bot + 40, "text-anchor": "middle", "font-weight": 700, "font-size": 15, text: yk === "good" ? "Good year" : "Bad year"});
      });
      const usd = v => `${v < 0 ? "\u2212" : ""}$${Math.abs(v).toFixed(2)}`, int = RATE / 100 * d, both = fn => ["good", "bad"].map(yk => `<td>${fn(yk)}</td>`).join("");
      $(".lev", card).innerHTML = `<tr><th></th><th>Good year</th><th>Bad year</th></tr><tr><td>Assets earn 15% or 2% of $100</td>${both(yk => usd(EARN[yk]))}</tr>`
        + `<tr><td>Interest: ${RATE}% of $${d} of debt</td>${both(() => usd(-int))}</tr><tr><td>Left for the owners</td>${both(yk => usd(EARN[yk] - int))}</tr>`
        + `<tr><td>Owners' equity</td>${both(() => usd(e))}</tr><tr class="tot"><td>Return on equity</td>${both(yk => pc(roe(d, yk) / 100))}</tr>`;
    };
    input.addEventListener("input", () => draw(+input.value));
    Book.scrolly($("#sc-lever"), k => draw([0, 50, 50, 80][k]));
  }

  /* ---------- 2.3: ROE, ROA and ROIC for the three companies ---------- */
  {
    const svg = $("#f-returns svg"); $("#f-returns .fig-src").textContent = src;
    const KEYS = [["roe", "Return on equity", "net income \u00f7 shareholders' equity"], ["roa", "Return on assets", "net income \u00f7 total assets"], ["roic", "Return on invested capital", "operating income after tax \u00f7 (debt + equity)"]];
    const max = Math.max(...FEAT.flatMap(t => KEYS.map(([k]) => R(t)[k]))), x = scale(0, max, 190, 630);
    KEYS.forEach(([k, title, how], gi) => {
      const y0 = 10 + gi * 136;
      T(svg, 20, y0 + 18, title, {class: "th", "font-size": 17}); T(svg, 700, y0 + 18, how, {"text-anchor": "end", "font-size": 14, fill: INK2});
      FEAT.forEach((t, i) => {
        const v = R(t)[k], yy = y0 + 30 + i * 31;
        T(svg, 180, yy + 19, sn(t), {"text-anchor": "end", "font-size": 15.5});
        el("rect", {class: "pop", style: `--i:${gi * 3 + i}`, x: 190, y: yy, width: Math.max(2, x(v) - 190), height: 25, rx: 4, fill: hex(t)}, svg);
        T(svg, x(v) + 8, yy + 19, pc(v), {class: "pop", style: `--i:${gi * 3 + i}`, "font-weight": 700, "font-size": 15.5});
      });
    });
  }

  /* ---------- 2.4: what is left of $100 of sales ---------- */
  const COGS = {AAPL: "parts, assembly by outside manufacturers and the cost of running its services", MSFT: "running its data centers and making its devices",
    AMZN: "the goods it sells and the cost of shipping them. The data centers behind AWS are not here; they are in operating costs",
    COST: "the merchandise. Membership fees are part of sales and have no merchandise cost", WMT: "the merchandise and the cost of getting it to the stores",
    HD: "the merchandise and the cost of getting it to the stores", KSS: "the merchandise. Income from the Kohl's credit card is part of sales and has no merchandise cost",
    TSLA: "materials, labor and the cost of its factories", LLY: "the cost of making the drugs",
    LMT: "labor, materials and subcontractors, plus a share of its office and research costs", FCX: "mining and processing the metal",
    DUK: "an estimate, because Duke reports no cost of goods sold. It counts fuel, purchased power and natural gas",
    DAL: "an estimate, because Delta reports no cost of goods sold. It counts the cost of flying, such as crew, fuel and maintenance"};
  {
    const card = $("#f-margin"), svg = $("svg", card), note = $(".fig-note", card), x = scale(0, 100, 20, 700);
    const ROWS = [["Sales", INK2, ""], ["Gross margin", CM, "cost of goods sold"], ["Operating margin", CT, "operating costs"], ["Net margin", GREEN, "interest, taxes and other items"]];
    wire("f-margin", "sc-margin", SALES.filter(t => R(t).gross != null), [["COST", 1], ["COST", 2], ["COST", 3], ["MSFT", 3], ["HD", 3]], (t, k) => {
      const q = R(t), r1 = v => Math.round(v * 1000) / 10, g = r1(q.gross), o = r1(q.operating), n = r1(q.margin);
      const left = [100, g, o, n], gone = [0, 100 - g, g - o, o - n];
      ROWS.forEach(([label, fill, what], i) => {
        const yy = 34 + i * 86, show = i <= Math.min(k, 3) ? 1 : 0, v = left[i], w = Math.max(2, x(Math.max(v, 0)) - 20);
        set(keyed(svg, "bg" + i, "rect", {class: "fade", x: 20, y: yy, width: 680, height: 38, rx: 6, fill: "#f1ece5"}), {opacity: show});
        set(keyed(svg, "b" + i, "rect", {class: "anim", x: 20, y: yy, height: 38, rx: 6, width: 0}), {width: show ? w : 0, fill, opacity: show});
        kt(svg, "l" + i, {x: 20, y: yy - 9, "font-weight": 700, "font-size": 16.5, fill: i ? fill : INK, opacity: show, text: i ? `${label} ${v.toFixed(1)}%: $${v.toFixed(1)} left of each $100` : "Sales: $100.0"});
        kt(svg, "r" + i, {x: 700, y: yy - 9, "text-anchor": "end", "font-size": 15, fill: INK2, opacity: show && i ? 1 : 0, text: i ? `${gone[i] >= 0 ? "\u2212" : "+"}$${Math.abs(gone[i]).toFixed(1)} ${i === 2 && gone[i] < 0 ? "other operating income" : what}` : ""});
      });
      note.textContent = `Cost of goods sold at ${sn(t)}: ${COGS[t] || "the direct cost of what it sells"}.`;
    });
  }

  /* ---------- "how to use it": one ratio over five years, then against competitors ---------- */
  const SAYP = {
    margin: {HD: "The distributors Home Depot bought, SRS and GMS, earn less on each sale than its stores. Floor & Decor marks goods up more, but rent and payroll take more of each sale.",
      MSFT: "Another copy of software costs almost nothing. Microsoft and Oracle also run data centers, which cost more. Alphabet pays partners such as phone makers to send it searches.",
      COST: "Costco holds its markups down on purpose. Membership fees bring in $5.9 billion, half of its operating income. Kroger's latest profit was cut by $2.5 billion of charges on its delivery warehouses."},
    turn: {HD: "Home Depot and Lowe's run nearly the same kind of store, and both have now bought building-supply distributors. The goodwill from those deals lowered turnover at both.",
      MSFT: "Adobe needs few buildings. Microsoft and Oracle are building data centers. Half of Salesforce's assets are goodwill from companies it bought, such as Slack and Informatica.",
      COST: "Costco stocks fewer than 4,000 items in plain warehouses, so each one sells quickly. A typical supermarket carries many times more."},
    inv: {HD: "Home Depot sells more per store than Lowe's, so its shelves empty sooner. Floor & Decor buys directly from factories around the world, so it has to order in bulk and far ahead.",
      MSFT: "Microsoft sells software and cloud services. Its small inventory is hardware such as game consoles and tablets, so this ratio says little about it.",
      COST: "Only Kroger is faster, because most of what it sells is food. Target sells more clothing and home goods, which move slowly."},
    cycle: {HD: "The others hold goods longer but also take longer to pay for them, so the four cycles end up within about two weeks of each other.",
      MSFT: "About $27 billion of Microsoft's $42 billion of payables is for data centers and equipment, not goods, which is why its days to pay look so long. Most of the others hold no goods, so they have no cash cycle.",
      COST: "All five are paid at the register. The differences come from how fast the goods sell and how long the suppliers wait. Costco often pays early to get a discount."},
    liq: {HD: "Tractor Supply and Floor & Decor hold more goods for each dollar they owe. Without inventory, all four have less than 50 cents for each dollar due.",
      MSFT: "Salesforce collects subscriptions a year ahead, and those count as a liability until the service is delivered. Its ratio is below 1 without any trouble paying its bills.",
      COST: "Costco keeps more cash than the others and owes little. All five are paid at the register, so all of them can run near or below 1."},
    debt: {HD: "Home Depot and Lowe's spent years borrowing to buy back stock, and Lowe's equity is negative as a result. Home Depot stopped its buybacks in March 2024, when it agreed to buy SRS, so its equity is growing again.",
      MSFT: "Oracle is borrowing to build data centers for cloud contracts it has already signed. Microsoft has paid for its growth mostly from the cash it earns. It also leases data centers, which is not counted here.",
      COST: "Costco pays for new warehouses from its own cash and owns most of them. Kroger spent $5 billion at once on its own stock in 2024, which shrank its equity."},
    cover: {HD: "Floor & Decor and Tractor Supply owe little. Home Depot and Lowe's chose to borrow, so their coverage is lower even though they earn more on each sale.",
      MSFT: "Oracle earns a healthy profit too, but it is borrowing to build data centers before the sales from them arrive.",
      COST: "Costco owes little and its profit is steady. Kroger's latest figure is low because of $2.5 billion of charges on its delivery warehouses."}
  };
  function useFig(id, metrics, firms) {
    const card = document.getElementById(id), svg = $("svg", card), tabs = $(".tabs", card), note = $(".fig-note", card);
    let mi = 0, firm = FEAT[0];
    const btns = metrics.map((mt, i) => { const b = el("button", {text: mt[0]}, tabs); b.addEventListener("click", () => { mi = i; draw(firm); }); return b; });
    T(svg, 20, 22, "Over five years", {class: "th"}); T(svg, 390, 22, "Against competitors, latest year", {class: "th"});
    const draw = t => {
      firm = t; btns.forEach((b, i) => b.classList.toggle("on", i === mi));
      const [label, get, show, say] = metrics[mi], keep = new Set(), K = (k, tag, init) => { keep.add(k); return keyed(svg, k, tag, init); };
      const KT = (k, a) => { keep.add(k); return kt(svg, k, a); };
      // left: the company's own five years, oldest first
      const ys = yrs(t).map((r, i) => ({fy: r.fy, v: get(R(t, i))})).reverse(), vals = ys.map(d => d.v).filter(v => v != null);
      const tk = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals), 4), y = scale(tk[0], tk[tk.length - 1], 268, 62);
      set(K("base", "line", {class: "anim", stroke: INK}), {x1: 20, x2: 340, y1: y(0), y2: y(0)});
      ys.forEach((d, i) => {
        const bx = 30 + i * 62, v = d.v;
        set(K("c" + i, "rect", {class: "anim", x: bx, width: 46, y: y(0), height: 0, rx: 4}), {y: v == null ? y(0) : Math.min(y(0), y(v)), height: v == null ? 0 : Math.max(2, Math.abs(y(v) - y(0))), fill: hex(t), opacity: i === ys.length - 1 ? 1 : 0.55});
        KT("cv" + i, {x: bx + 23, y: v == null ? y(0) - 8 : v >= 0 ? y(v) - 8 : y(v) + 19, "text-anchor": "middle", "font-size": 14.5, "font-weight": 700, text: v == null ? "no data" : show(v)});
        KT("cy" + i, {x: bx + 23, y: 300, "text-anchor": "middle", "font-size": 14, fill: INK2, text: d.fy});
      });
      // right: the company and its competitors
      const rows = [{k: t, nm: sn(t), v: get(R(t))}, ...CF.peers(t).map(p => ({k: p.ticker, nm: (data.firms[p.ticker] ? sn(p.ticker) : p.name) + ((X.peer_firms[p.ticker] || {}).currency === "JPY" ? ` (${fmt.shortDate(p.years[0].fy_end).replace(/ \d+,/, "")})` : ""), v: say === "debt" && !data.firms[p.ticker] && p.years[0].long_term_debt == null ? null : get(ratios(p.years[0], p.years[1]))}))]
        .sort((a, b) => (b.v ?? -1e9) - (a.v ?? -1e9));
      const pv = rows.map(d => d.v).filter(v => v != null), px = scale(Math.min(0, ...pv), Math.max(0, ...pv, 1e-9), 530, 680);
      set(K("pz", "line", {class: "anim", stroke: INK}), {x1: px(0), x2: px(0), y1: 40, y2: 46 + rows.length * 50});
      rows.forEach((d, i) => {
        const yy = 48 + i * 50, me = d.k === t, v = d.v;
        KT("pn" + i, {x: 520, y: yy + 23, "text-anchor": "end", "font-size": 15, "font-weight": me ? 700 : 400, text: d.nm});
        set(K("pb" + i, "rect", {class: "anim", y: yy, height: 34, rx: 4, x: px(0), width: 0}), {x: v == null ? px(0) : Math.min(px(0), px(v)), width: v == null ? 0 : Math.max(2, Math.abs(px(v) - px(0))), fill: me ? hex(t) : "#b9b4c4"});
        KT("pv" + i, {x: (v == null || v < 0 ? px(0) : px(v)) + 7, y: yy + 23, "font-size": 15, "font-weight": 700, fill: v == null ? INK2 : INK, text: v == null ? "no data" : show(v)});
      });
      prune(svg, new Set([...keep, "h1", "h2"]));
      const a = ys.find(d => d.v != null), b = ys[ys.length - 1];
      note.textContent = (a && b.v != null ? `${sn(t)}: ${label.toLowerCase()} went from ${show(a.v)} in fiscal ${a.fy} to ${show(b.v)} in fiscal ${b.fy}. ` : "") + ((SAYP[say] || {})[t] || "");
    };
    svg.children[0].setAttribute("data-k", "h1"); svg.children[1].setAttribute("data-k", "h2");
    wire(id, null, firms, [[FEAT[0], 0]], t => draw(t));
  }
  const r2 = v => v.toFixed(2), x1 = v => xx(v, 1);
  useFig("use-margin", [["Gross margin", q => q.gross, pc, "margin"], ["Operating margin", q => q.operating, pc, "margin"], ["Net margin", q => q.margin, pc, "margin"]], SALES);
  useFig("use-eff", [["Asset turnover", q => q.turnover, xx, "turn"], ["Days in inventory", q => q.invDays, days, "inv"], ["Cash conversion cycle", q => q.cycle, days, "cycle"]], SALES);
  useFig("use-safe", [["Current ratio", q => q.current, r2, "liq"], ["Debt \u00f7 assets", q => q.debtAssets, pc, "debt"], ["Interest coverage", q => q.coverage, x1, "cover"]], SALES);

  /* ---------- 2.5: the cash conversion cycle on a timeline ---------- */
  const INVNOTE = {DUK: "Duke's income statement has no cost-of-goods line. The figure used here is fuel and purchased power, a small part of its costs, so its day counts run long.",
    DAL: "Delta's inventory is jet fuel and spare parts, not goods for sale, so these day counts say little about an airline.",
    LLY: "Lilly holds more than a year of inventory measured at cost. A drug costs little to make next to its price, and Lilly is building stock for its newest products.",
    FCX: "Freeport's inventory is not only metal waiting to be sold. It includes supplies for its mines and ore piled up for processing, so the day count runs long.",
    AMZN: "Part of what Amazon owes is for buildings and equipment: $27 billion of its $122 billion of payables. That makes its days to pay look longer.",
    MSFT: "Microsoft sells software and cloud services. Its small inventory is hardware such as game consoles and tablets. About $27 billion of its $42 billion of payables is for data centers and equipment, not goods, which is why its days to pay look so long."};
  {
    const card = $("#f-cycle"), svg = $("svg", card), note = $(".fig-note", card), can = SALES.filter(t => R(t).invDays != null && R(t).payDays != null);
    wire("f-cycle", "sc-cycle", can, [["COST", 0], ["COST", 1], ["COST", 2], ["COST", 3], ["HD", 3]], (t, k) => {
      const c = cycleOf(R(t)), end = c.i + c.c, x = scale(0, Math.max(end, c.p) * 1.06, 30, 690), o = n => k >= n ? 1 : 0;
      const bar = (key, a, b, yy, fill, show) => set(keyed(svg, key, "rect", {class: "anim", height: 40, rx: 5, x: 30, width: 0}), {x: x(Math.min(a, b)), y: yy, width: show ? Math.max(2, Math.abs(x(b) - x(a))) : 0, fill, opacity: show});
      kt(svg, "t1", {x: 30, y: 28, "font-weight": 600, text: k >= 1 ? `Goods wait ${days(c.i)} to be sold. Then the customer takes ${days(c.c)} to pay.` : `Goods wait ${days(c.i)} to be sold.`});
      bar("inv", 0, c.i, 40, CT, 1); bar("rec", c.i, end, 40, "#2378c9", o(1));
      kt(svg, "t2", {x: 30, y: 128, "font-weight": 600, opacity: o(2), text: `${sn(t)} pays its supplier after ${days(c.p)}.`});
      bar("pay", 0, c.p, 140, CL, o(2));
      kt(svg, "t3", {x: 30, y: 228, "font-weight": 700, opacity: o(3), fill: c.n >= 0 ? GARNET : GREEN, text: `Cash conversion cycle: ${c.i} + ${c.c} \u2212 ${c.p} = ${days(c.n)}`});
      bar("cyc", c.p, end, 240, c.n >= 0 ? GARNET : GREEN, o(3));
      set(keyed(svg, "ax", "line", {stroke: INK}), {x1: 30, x2: 690, y1: 300, y2: 300});
      kt(svg, "a0", {x: 30, y: 320, "font-size": 14, fill: INK2, text: "Day 0: the goods arrive"});
      kt(svg, "a1", {x: x(end), y: 320, "font-size": 14, fill: INK2, "text-anchor": "end", opacity: o(1), text: `Day ${end}: cash comes in`});
      note.textContent = k < 3 ? "" : (c.n >= 0 ? `For ${days(c.n)} of each cycle ${sn(t)} has paid for goods and not yet been paid for them. Its own money fills that gap.`
        : `${sn(t)} collects from its customers ${days(-c.n)} before it pays its suppliers. The suppliers finance the goods.`) + (INVNOTE[t] ? " " + INVNOTE[t] : "");
    });
  }

  /* ---------- 2.6: current assets against what is due this year ---------- */
  {
    const card = $("#f-liq"), svg = $("svg", card), note = $(".fig-note", card), top = 60, bot = 360;
    T(svg, 30, 44, "Current assets", {class: "th"}); T(svg, 250, 44, "Due this year", {class: "th"});
    const LIQ = {HD: q => `Most of Home Depot's current assets are goods on the shelf. Take them out and the ratio falls to ${q.quick.toFixed(2)}.`,
      MSFT: () => "Of what Microsoft owes this year, $73 billion is software customers paid for in advance. It owes them a service, not cash.",
      COST: () => "Costco sells most goods before it pays for them, and its members pay their fees in advance."};
    wire("f-liq", "sc-liq", SALES, [["HD", 1], ["HD", 2], ["HD", 3], ["COST", 3], ["MSFT", 3]], (t, k) => {
      const r = yrs(t)[0], q = R(t), CA = B1(r.current_assets), cash = B1(nz(r.cash)), inv = B1(nz(r.inventory)), other = Math.round((CA - cash - inv) * 10) / 10, CLb = B1(r.current_liabilities);
      const y = scale(0, Math.max(CA, CLb), bot, top), st = Math.min(k, 3);
      const segs = [["Cash", cash, GREEN, true], ["Receivables and other", other, "#2378c9", st <= 2], ["Inventory", inv, CT, st <= 1]];
      let yy = bot;
      segs.forEach(([nm, v, fill, counted], i) => {
        const h = bot - y(v); yy -= h;
        set(keyed(svg, "s" + i, "rect", {class: "anim", x: 30, width: 180, stroke: "#fff", "stroke-width": 1.5}), {y: yy, height: Math.max(0, h), fill, opacity: counted ? 1 : 0.18});
        set(keyed(svg, "k" + i, "rect", {width: 16, height: 16, rx: 3, x: 470}), {y: 62 + i * 30, fill});
        kt(svg, "kt" + i, {x: 494, y: 76 + i * 30, "font-size": 15.5, opacity: counted ? 1 : 0.4, text: `${nm} ${usdB(v)}`});
      });
      set(keyed(svg, "cl", "rect", {class: "anim", x: 250, width: 180, fill: GARNET}), {y: y(CLb), height: bot - y(CLb)});
      set(keyed(svg, "k3", "rect", {width: 16, height: 16, rx: 3, x: 470, fill: GARNET}), {y: 152});
      kt(svg, "kt3", {x: 494, y: 166, "font-size": 15.5, text: `Current liabilities ${usdB(CLb)}`});
      kt(svg, "tot", {x: 30, y: 384, "font-size": 15, fill: INK2, text: `Total ${usdB(CA)}`}); kt(svg, "tot2", {x: 250, y: 384, "font-size": 15, fill: INK2, text: `Total ${usdB(CLb)}`});
      [["Current ratio", q.current, 1], ["Quick ratio", q.quick, 2], ["Cash ratio", q.cashRatio, 3]].forEach(([nm, v, at], i) => {
        kt(svg, "rn" + i, {x: 470, y: 224 + i * 50, "font-size": 15.5, fill: INK2, opacity: st >= at ? 1 : 0, text: nm});
        kt(svg, "rv" + i, {x: 700, y: 228 + i * 50, "text-anchor": "end", class: "anim th", "font-size": 28, fill: st === at ? GARNET : INK, opacity: st >= at ? 1 : 0, text: v.toFixed(2)});
      });
      note.textContent = k >= 3 ? (LIQ[t] ? LIQ[t](q) : `${sn(t)} has ${perDollar(q.current)} of current assets for each $1 due this year.`) : "";
    });
  }

  /* ---------- 2.6: who financed the assets, and can the interest be paid ---------- */
  {
    const card = $("#f-debt"), svg = $("svg", card), note = $(".fig-note", card), top = 56, bot = 356;
    const COVER = {HD: "The main danger is a housing slump, when people put off remodeling.", MSFT: "Much of its revenue is subscriptions that renew every year, so a fall like that is unlikely.",
      COST: "Membership fees are half of its operating income, and 92% of U.S. and Canadian members renew."};
    T(svg, 30, 40, "Who financed the assets", {class: "th"}); T(svg, 470, 40, "Paying the interest", {class: "th"});
    wire("f-debt", null, SALES, [["HD", 0]], t => {
      const r = yrs(t)[0], q = R(t), A = B1(r.total_assets), D = B1(q.debt), E = B1(Math.max(r.equity, 0)), O = Math.round((A - D - E) * 10) / 10, y = scale(0, A, bot, top);
      let yy = top;
      [["Debt", D, CL], ["Other liabilities", O, "#b9b4e8"], ["Shareholders' equity", E, GARNET]].forEach(([nm, v, fill], i) => {
        const h = Math.max(0, bot - y(v));
        set(keyed(svg, "s" + i, "rect", {class: "anim", x: 30, width: 150, stroke: "#fff", "stroke-width": 1.5}), {y: yy, height: h, fill}); yy += h;
        set(keyed(svg, "k" + i, "rect", {width: 16, height: 16, rx: 3, x: 200, fill}), {y: 62 + i * 30});
        kt(svg, "kt" + i, {x: 224, y: 76 + i * 30, "font-size": 15.5, text: `${nm} ${usdB(v)}`});
      });
      kt(svg, "tot", {x: 30, y: 380, "font-size": 15, fill: INK2, text: `Total assets ${usdB(A)}`});
      [["Debt \u00f7 assets", pc(q.debtAssets)], ["Debt \u00f7 equity", f(q.debtEquity, xx)], ["Assets \u00f7 equity", f(q.multiplier, xx)]].forEach(([nm, v], i) => {
        kt(svg, "rn" + i, {x: 200, y: 208 + i * 46, "font-size": 15.5, fill: INK2, text: nm});
        kt(svg, "rv" + i, {x: 430, y: 212 + i * 46, "text-anchor": "end", class: "anim th", "font-size": 26, text: v});
      });
      const nci = r.total_assets - r.total_liabilities - r.equity, partners = nci > 0.005 * r.total_assets ? ` For ${sn(t)}, other liabilities include ${usdB(B1(nci))} of equity that belongs to outside partners in its subsidiaries.` : "";
      const I = r.interest_expense > 0 ? r.interest_expense : null, OI = r.operating_income, has = I != null && OI > 0, past = I == null && OI > 0 && yrs(t).find(p => p.interest_expense > 0), yb = scale(0, Math.max(OI, I || 0, 1), bot, 114);
      [["Operating income", OI, GREEN, 480], ["Interest expense", I, GARNET, 600]].forEach(([nm, v, fill, bx], i) => {
        set(keyed(svg, "c" + i, "rect", {class: "anim", x: bx, width: 90, rx: 4, y: bot, height: 0}), {y: has ? yb(v) : bot, height: has ? Math.max(3, bot - yb(v)) : 0, fill});
        kt(svg, "cv" + i, {x: bx + 45, y: (has ? yb(v) : bot) - 8, "text-anchor": "middle", "font-weight": 700, "font-size": 15.5, opacity: has ? 1 : 0, text: has ? usdB(B1(v)) : ""});
        kt(svg, "cn" + i, {x: bx + 45, y: 380, "text-anchor": "middle", "font-size": 14, fill: INK2, opacity: has ? 1 : 0, text: nm});
      });
      kt(svg, "cov", {x: 470, y: 72, class: "anim th", "font-size": 22, fill: GARNET, text: has ? `Coverage ${xx(q.coverage, 1)}` : "No coverage ratio"});
      note.textContent = (has ? `${sn(t)}'s operating income could fall ${pc(1 - 1 / q.coverage, 0)} and still cover its interest. ${COVER[t] || ""}` + (q.cashCoverage != null ? ` Adding back depreciation, cash coverage is ${xx(q.cashCoverage, 1)}.` : "")
        : past ? `${sn(t)} has not reported its interest expense separately since fiscal ${past.fy}, so its coverage cannot be computed for fiscal ${r.fy}.`
        : `${sn(t)} has no interest expense on file${OI <= 0 ? " and an operating loss" : ""}, so its coverage cannot be computed.`) + partners;
    });
  }

  /* ---------- 2.6: Delta through 2020 ---------- */
  {
    const card = $("#f-delta"), svg = $("svg", card), note = $(".fig-note", card);
    const H = [...X.history.DAL].sort((a, b) => a.fy - b.fy), els = [], shownAt = i => H[i].fy <= 2019 ? 0 : H[i].fy === 2020 ? 1 : 2;
    [["Sales", r => B1(r.revenue), CT], ["Operating income", r => B1(r.operating_income), GREEN], ["Debt", r => B1(nz(r.long_term_debt) + nz(r.debt_current)), CL]].forEach(([title, get, fill], p) => {
      const px = 10 + p * 255, vals = H.map(get), tk = niceTicks(Math.min(0, ...vals), Math.max(...vals), 4), y = scale(tk[0], tk[tk.length - 1], 210, 50);
      T(svg, px, 20, title, {class: "th"}); T(svg, px, 38, "$ billions", {"font-size": 13.5, fill: INK2});
      el("line", {x1: px, x2: px + 232, y1: y(0), y2: y(0), stroke: INK}, svg);
      H.forEach((r, i) => {
        const v = vals[i], bx = px + 4 + i * 46, g = el("g", {class: "fade"}, svg);
        el("rect", {x: bx, width: 38, y: Math.min(y(0), y(v)), height: Math.max(1, Math.abs(y(v) - y(0))), rx: 3, fill: v < 0 ? GARNET : fill}, g);
        T(g, bx + 19, v >= 0 ? y(v) - 6 : y(v) + 17, `${v < 0 ? "\u2212" : ""}${Math.abs(v).toFixed(1)}`, {"text-anchor": "middle", "font-size": 13.5, "font-weight": 700});
        T(svg, bx + 19, 232, r.fy, {"text-anchor": "middle", "font-size": 13.5, fill: INK2});
        els.push([g, i]);
      });
    });
    const cx = i => 372 + i * 86, rows = [["Interest coverage", r => r.operating_income > 0 ? `${(r.operating_income / r.interest_expense).toFixed(1)}\u00d7` : "loss"],
      ["Current ratio", r => (r.current_assets / r.current_liabilities).toFixed(2)], ["Cash and short-term investments", r => `$${B1(nz(r.cash) + nz(r.short_term_investments)).toFixed(1)}B`]];
    H.forEach((r, i) => T(svg, cx(i), 280, r.fy, {class: "th", "text-anchor": "middle", "font-size": 15}));
    el("line", {x1: 10, x2: 750, y1: 290, y2: 290, stroke: INK}, svg);
    const hl = el("rect", {class: "fade", x: 4, y: 298, width: 752, height: 68, rx: 8, fill: "#fdf3d2", opacity: 0}, svg);
    rows.forEach(([label, get], j) => {
      T(svg, 10, 320 + j * 34, label, {"font-size": 15.5});
      H.forEach((r, i) => { const g = el("g", {class: "fade"}, svg); T(g, cx(i), 320 + j * 34, get(r), {"text-anchor": "middle", "font-weight": 700, "font-size": 15.5}); els.push([g, i]); });
    });
    $(".fig-src", card).textContent = src;
    const caps = ["2018 and 2019: sales near $45 billion, and operating income covers the interest many times over.", "2020: sales fall by almost two thirds and Delta has an operating loss.",
      "2021 and 2022: sales recover. The debt Delta took on in 2020 is still there.", "The current ratio rose in 2020, Delta's worst year, because it borrowed and held the cash. Interest coverage showed the problem."];
    Book.scrolly($("#sc-delta"), k => { els.forEach(([g, i]) => g.setAttribute("opacity", shownAt(i) <= k ? 1 : 0)); hl.setAttribute("opacity", k >= 3 ? 1 : 0); note.textContent = caps[k]; });
  }

  /* ---------- 2.7: market value against book value and earnings ---------- */
  {
    const card = $("#f-value"), svg = $("svg", card), note = $(".fig-note", card);
    const can = tickers.filter(t => CF.note(t).public_float && CF.note(t).public_float.value > 0 && yrs(t)[0].equity > 0);
    wire("f-value", "sc-value", can, [["MSFT", 0], ["MSFT", 1], ["MSFT", 2], ["HD", 2], ["COST", 2]], (t, k) => {
      const r = yrs(t)[0], pf = CF.note(t).public_float, MV = pf.value, E = r.equity, NI = r.net_income, mb = MV / E, pe = NI > 0 ? MV / NI : null;
      const big = Math.max(MV, E), side = v => Math.max(6, Math.sqrt(v / big) * 190), sb = side(E), sm = side(MV), base = 250, xm = 30 + Math.max(sb, 250) + 30, ly = v => Math.max(24, base - v - 30);
      set(keyed(svg, "bk", "rect", {class: "anim", fill: "#2378c9", rx: 4}), {x: 30, y: base - sb, width: sb, height: sb});
      set(keyed(svg, "mk", "rect", {class: "anim", fill: GARNET, rx: 4}), {x: xm, y: base - sm, width: sm, height: sm});
      kt(svg, "bkt", {x: 30, y: ly(sb), "font-weight": 700, "font-size": 15.5, text: "Book value of equity ($ millions)"}); kt(svg, "bkv", {x: 30, y: ly(sb) + 20, text: M(E)});
      kt(svg, "mkt", {x: xm, y: ly(sm), "font-weight": 700, "font-size": 15.5, text: "Market value, outside investors' shares*"}); kt(svg, "mkv", {x: xm, y: ly(sm) + 20, text: M(MV)});
      kt(svg, "mb", {x: 30, y: 286, class: "anim th", "font-size": 18, fill: GARNET, opacity: k >= 1 ? 1 : 0, text: `Market-to-book ${mb.toFixed(1)}: investors pay ${perDollar(mb)} for each $1 of book equity`});
      const CAP = 40, cw = 16, n = pe == null ? 0 : Math.min(pe, CAP);
      for (let i = 0; i < CAP; i++) { const w = Math.max(0, Math.min(1, n - i)) * (cw - 2); set(keyed(svg, "pe" + i, "rect", {class: "anim", height: 28, width: 0, rx: 2, fill: GARNET}), {x: 30 + i * cw, y: 306, width: k >= 2 ? w : 0, opacity: w ? 1 : 0}); }
      kt(svg, "more", {x: 30 + CAP * cw + 4, y: 328, class: "anim th", "font-size": 18, fill: GARNET, text: "\u2026", opacity: k >= 2 && pe > CAP ? 1 : 0});
      kt(svg, "pet", {x: 30, y: 364, class: "anim th", "font-size": 18, fill: GARNET, opacity: k >= 2 ? 1 : 0, text: pe == null ? `${sn(t)} lost money this year, so it has no P/E` : `P/E ${pe.toFixed(1)}: the price is ${pe.toFixed(1)} times this year's profit`});
      kt(svg, "pes", {x: 30, y: 386, "font-size": 14, fill: INK2, opacity: k >= 2 && pe != null ? 1 : 0, text: "each block is one year of this year's net income"});
      note.textContent = `* The value of the shares not held by insiders on ${fmt.date(pf.as_of)}, as printed on the cover of the 10-K. `
        + (t === "WMT" ? "The Walton family's shares, nearly half of the company, are left out, so both of Walmart's ratios are understated." : "Insiders' shares are left out, so both ratios are somewhat understated. A share price from another date gives a different ratio.");
    });
  }

  /* ---------- 2.7: what moves a P/E ---------- */
  {
    const card = $("#f-pe"), v = {g: 4, beta: 1, rate: 4}, MRP = 5, p1 = x => `${x.toFixed(1)}%`, strip = $(".strip", card);
    for (let i = 0; i < 40; i++) el("i", {}, strip);
    const draw = () => {
      const need = v.rate + v.beta * MRP, spread = need - v.g, none = spread <= 0, pe = spread >= 1 ? 50 / spread : null;
      $(".l1", card).textContent = `Required return = risk-free rate ${p1(v.rate)} + beta ${v.beta.toFixed(1)} \u00d7 market risk premium ${p1(MRP)} = ${p1(need)}`;
      $(".l2", card).textContent = `P/E = 50% \u00f7 (${p1(need)} \u2212 ${p1(v.g)})`;
      $(".pe-big", card).textContent = none ? "no answer" : pe == null ? "over 50" : pe.toFixed(1);
      $(".l3", card).textContent = none ? "Growth is at or above the required return, so the formula does not apply." : pe == null ? "Growth this close to the required return makes the formula explode." : "dollars paid for each $1 of next year's earnings";
      [...strip.children].forEach((c, i) => c.style.opacity = Math.max(0.08, Math.min(1, (none ? 0 : pe == null ? 40 : pe) - i)));
    };
    card.querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => { v[inp.dataset.k] = +inp.value; inp.parentNode.querySelector("output").textContent = inp.dataset.k === "beta" ? (+inp.value).toFixed(1) : p1(+inp.value); draw(); }));
    draw();
  }

  /* ---------- 2.7: the market's P/E since 1871 ---------- */
  {
    const card = $("#f-hist"), svg = $("svg", card), note = $(".fig-note", card);
    const pts = X.market_pe.months.map(([y, m, pe]) => ({t: y + (m - 1) / 12, y, m, pe})), CAP = 50, last = pts[pts.length - 1];
    const sorted = pts.map(p => p.pe).sort((a, b) => a - b), median = sorted[Math.floor(sorted.length / 2)], hi = sorted[sorted.length - 1], peak = pts.find(p => p.pe === hi);
    const MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const x = scale(1870, Math.ceil((last.t + 1) / 10) * 10, 44, 745), y = scale(0, CAP, 340, 16);
    for (let v = 0; v <= CAP; v += 10) { el("line", {x1: 44, x2: 745, y1: y(v), y2: y(v), stroke: v ? RULE : INK}, svg); T(svg, 36, y(v) + 5, v, {"text-anchor": "end", "font-size": 14, fill: INK2}); }
    for (let yr = 1880; yr <= last.y; yr += 20) T(svg, x(yr), 362, yr, {"text-anchor": "middle", "font-size": 14, fill: INK2});
    const band = (a, b) => el("rect", {class: "fade", x: x(a), width: x(b) - x(a), y: 16, height: 324, fill: "#fdf3d2", opacity: 0}, svg), b1 = band(1996.5, 2002.5), b2 = band(2008, 2010.5);
    el("path", {d: pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(Math.min(p.pe, CAP)).toFixed(1)}`).join(""), fill: "none", stroke: "#2378c9", "stroke-width": 1.8}, svg);
    const med = el("g", {class: "fade", opacity: 0}, svg), g1 = el("g", {class: "fade", opacity: 0}, svg), g2 = el("g", {class: "fade", opacity: 0}, svg);
    el("line", {x1: 44, x2: 745, y1: y(median), y2: y(median), stroke: GARNET, "stroke-width": 1.6, "stroke-dasharray": "6 4"}, med);
    T(med, 60, y(median) + 20, `Median ${median.toFixed(1)}`, {class: "halo", fill: GARNET, "font-weight": 700, "font-size": 15});
    el("circle", {cx: x(last.t), cy: y(Math.min(last.pe, CAP)), r: 5, fill: GARNET}, med);
    T(med, 745, y(7), `${MN[last.m - 1]} ${last.y}: ${last.pe.toFixed(1)}`, {class: "halo", "text-anchor": "end", fill: GARNET, "font-weight": 700, "font-size": 15});
    const d99 = pts.find(p => p.y === 1999 && p.m === 12);
    if (d99) T(g1, x(1996.5) - 8, 60, `December 1999: ${d99.pe.toFixed(1)}`, {class: "halo", "text-anchor": "end", "font-weight": 700, "font-size": 15});
    T(g1, x(1996.5) - 8, 80, "prices rose faster than earnings", {class: "halo", "text-anchor": "end", "font-size": 14.5});
    T(g2, x(2008) - 8, 112, `${MN[peak.m - 1]} ${peak.y}: ${Math.round(hi)}, off the chart`, {class: "halo", "text-anchor": "end", fill: GARNET, "font-weight": 700, "font-size": 15});
    T(g2, x(2008) - 8, 132, "earnings collapsed", {class: "halo", "text-anchor": "end", "font-size": 14.5});
    const caps = ["Each point is the price of the U.S. stock market divided by its earnings over the last twelve months.",
      `In half of all months since 1871 the market's P/E has been below ${median.toFixed(1)}. In ${MN[last.m - 1]} ${last.y} it was ${last.pe.toFixed(1)}.`,
      "A high P/E can mean a high price: in the late 1990s investors paid more and more for each dollar of earnings.",
      `Or it can mean collapsed earnings. In ${peak.y} the P/E reached ${Math.round(hi)} because profits had almost vanished, not because stocks were expensive.`];
    Book.scrolly($("#sc-hist"), k => {
      med.setAttribute("opacity", k >= 1 ? 1 : 0); g1.setAttribute("opacity", k >= 2 ? 1 : 0); g2.setAttribute("opacity", k >= 3 ? 1 : 0);
      b1.setAttribute("opacity", k === 2 ? 1 : 0); b2.setAttribute("opacity", k === 3 ? 1 : 0); note.textContent = caps[k];
    });
  }

  /* ---------- 2.8: where ratios mislead, each with a case from the course companies ---------- */
  {
    const ps = [...document.querySelectorAll("#limits article p")];
    ps[0].innerHTML = `Days in inventory decide a department store's year: <b>Kohl's</b> holds ${days(R("KSS").invDays)} of goods. For <b>Microsoft</b>, at ${days(R("MSFT").invDays)}, the same ratio says almost nothing.`;
    ps[1].innerHTML = "<b>Amazon</b> is an online store, a delivery network and a cloud computing business. No competitor is all three, so no single benchmark fits it.";
    ps[2].innerHTML = "<b>Samsung</b>, which competes with Apple in phones, reports under international standards (IFRS), not the U.S. rules Apple follows. The same spending can give a different profit under each.";
    ps[3].innerHTML = "<b>Walmart's</b> balance sheet is dated the end of January, just after the holidays. <b>Costco's</b> is dated the end of August.";
    const ly = [...yrs("LLY")].filter(r => r.acquired_research > 0).sort((a, b) => b.acquired_research / b.revenue - a.acquired_research / a.revenue)[0];
    ps[4].innerHTML = ly ? `In ${ly.fy} <b>Lilly</b> charged ${bil(ly.acquired_research)} against profit for research it bought from other companies. Its operating margin was ${pc(ly.operating_income / ly.revenue)}. Without the charge it would have been ${pc((ly.operating_income + ly.acquired_research) / ly.revenue)}. Lilly recorded a charge of this kind in each of the last five years; this was the largest against its sales.` : "A write-off, a lawsuit or the sale of a business can move a ratio for one year only.";
    const hd = yrs("HD"), small = [...hd].filter(r => r.equity > 0).sort((a, b) => a.equity - b.equity)[0], neg = hd.find(r => r.equity < 0);
    ps[5].innerHTML = `After years of buybacks <b>Home Depot's</b> equity was ${bil(small.equity)} in fiscal ${small.fy}, so its ROE was ${pc(small.net_income / small.equity, 0)}.` + (neg ? ` In fiscal ${neg.fy} its equity was negative and ROE had no meaning, in a year it earned ${bil(neg.net_income)}.` : "");
  }

  /* ---------- 2.8: which company is which ---------- */
  {
    const table = $("#f-which table"), say = $("#f-which .which-say");
    const cols = ["FCX", "COST", "KSS", "MSFT", "LLY"], L = "ABCDE", q = cols.map(t => R(t)), y0 = cols.map(t => yrs(t)[0]), invA = t => pc(nz(yrs(t)[0].inventory) / yrs(t)[0].total_assets, 0);
    const rows = [["Gross margin", v => pc(v.gross, 0)], ["Net profit margin", v => pc(v.margin)], ["Asset turnover", v => xx(v.turnover)],
      ["Inventory \u00f7 total assets", (v, r) => pc(nz(r.inventory) / r.total_assets, 0)], ["Current ratio", v => v.current.toFixed(2)], ["Debt \u00f7 total assets", v => pc(v.debtAssets, 0)]];
    const why = {
      COST: v => `It turns its assets over ${xx(v.turnover)} a year on a net margin of ${pc(v.margin)}: high volume, thin margin.`,
      MSFT: v => `It keeps ${pc(v.gross, 0)} of sales after direct costs, and inventory is ${invA("MSFT")} of its assets: it sells software, not goods.`,
      FCX: v => `It sells ${Math.round(v.turnover * 100)} cents a year for each dollar of assets, and property and equipment is ${pc(nz(yrs("FCX")[0].ppe_net) / yrs("FCX")[0].total_assets, 0)} of them: mines and the plants that process the ore.`,
      KSS: v => `Inventory is ${invA("KSS")} of its assets and its net margin is ${pc(v.margin)}: stores full of clothing.`,
      LLY: v => `It keeps ${pc(v.gross, 0)} of sales after direct costs, like a software company, but it holds inventory and debt pays for ${pc(v.debtAssets, 0)} of its assets: it makes and sells drugs.`};
    const head = el("tr", {}, el("thead", {}, table)); el("th", {text: "Latest fiscal year"}, head);
    const body = el("tbody", {}, table), cells = rows.map(([label, get]) => { const tr = el("tr", {}, body); el("td", {text: label}, tr); return q.map((v, i) => el("td", {text: get(v, y0[i])}, tr)); });
    cols.forEach((t, i) => {
      const b = el("button", {text: `${L[i]}: reveal`}, el("th", {}, head));
      b.addEventListener("click", () => {
        b.textContent = `${L[i]}: ${sn(t)}`; b.classList.add("open");
        cells.forEach(r => r.forEach((c, j) => c.classList.toggle("key", j === i)));
        say.innerHTML = `<b>${L[i]} is ${name(t)}.</b> ${why[t](q[i])}`;
      });
    });
    say.textContent = "The five companies, in alphabetical order: " + [...cols].map(name).sort().join(", ") + ". Decide which column is which, then click a column to check.";
  }

  Book.reveals(); Book.chrome(); Book.quizzes();
  main.classList.add("ready");
})();
