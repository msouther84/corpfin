/* Shared helpers for every deck: data loading, number formats, SVG drawing,
 * line-item financial statements, and a reusable waterfall chart. No dependencies.
 */
const CF = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const nz = v => v ?? 0;

  /* ---------- formats ---------- */
  const int = new Intl.NumberFormat("en-US", {maximumFractionDigits: 0});
  const dec = d => new Intl.NumberFormat("en-US", {minimumFractionDigits: d, maximumFractionDigits: d});
  const ok = v => v != null && isFinite(v);
  // A company whose statements are all under a few billion dollars is shown in millions throughout.
  const small = () => { try { const r = latest(); return r.total_assets < 5000 && Math.abs(nz(r.revenue)) < 5000; } catch (e) { return false; } };
  const fmt = {
    num: v => !ok(v) ? "" : Math.round(v) === 0 ? "0" : v < 0 ? `(${int.format(-v)})` : int.format(v),
    bn: (v, d = 1) => !ok(v) ? "n/a" : small() ? `${v < 0 ? "−" : ""}$${int.format(Math.abs(v))}M`
      : `${v < 0 ? "−" : ""}$${dec(d).format(Math.abs(v) / 1000)}B`,
    bnLong: (v, d = 1) => !ok(v) ? "n/a" : small() ? `${v < 0 ? "−" : ""}$${int.format(Math.abs(v))} million`
      : `${v < 0 ? "−" : ""}$${dec(d).format(Math.abs(v) / 1000)} billion`,
    // one figure on its own, whichever company is selected (side-by-side comparisons)
    money: v => !ok(v) ? "n/a" : Math.abs(v) < 1000 ? `$${int.format(v)}M` : `$${dec(1).format(v / 1000)}B`,
    unit: () => small() ? "$ millions" : "$ billions",
    tick: v => small() ? v : v / 1000,
    pct: (v, d = 1) => !ok(v) ? "n/a" : `${v < 0 ? "−" : ""}${dec(d).format(Math.abs(v) * 100)}%`,
    x: (v, d = 2) => !ok(v) ? "n/a" : `${dec(d).format(v)}×`,
    usd: v => !ok(v) ? "n/a" : `${v < 0 ? "−" : ""}$${int.format(Math.abs(v))}`,
    date: s => new Date(s + "T12:00:00").toLocaleDateString("en-US", {year: "numeric", month: "long", day: "numeric"}),
    shortDate: s => new Date(s + "T12:00:00").toLocaleDateString("en-US", {year: "numeric", month: "short", day: "numeric"})
  };

  /* ---------- DOM and SVG ---------- */
  function el(tag, attrs = {}, parent) {
    const svgTag = /^(svg|g|rect|line|path|text|tspan|circle|polygon|polyline)$/.test(tag);
    const e = svgTag ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") e.textContent = v;
      else if (k === "html") e.innerHTML = v;
      else if (v != null) e.setAttribute(k, v);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  // Find or create a child by key, so redraws update existing marks and CSS can animate them.
  function keyed(parent, key, tag, initial = {}) {
    let e = parent.querySelector(`:scope > [data-k="${key}"]`);
    if (!e) { e = el(tag, {"data-k": key, ...initial}, parent); }
    return e;
  }
  function set(e, attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") { if (e.textContent !== String(v)) e.textContent = v; }
      else e.setAttribute(k, v);
    }
    return e;
  }
  // Remove keyed children that were not touched in this draw.
  function prune(parent, keep) {
    [...parent.querySelectorAll(":scope > [data-k]")].forEach(e => { if (!keep.has(e.dataset.k)) e.remove(); });
  }
  const scale = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  function niceTicks(lo, hi, n = 5) {
    const span = hi - lo || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, out = [];
    for (let v = a; v <= b + step / 2; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function wrapLabel(textEl, label, x, maxChars = 11) {
    const words = label.split(" "), lines = [""];
    words.forEach(w => {
      const cur = lines[lines.length - 1];
      if ((cur + " " + w).trim().length > maxChars && cur) lines.push(w); else lines[lines.length - 1] = (cur + " " + w).trim();
    });
    textEl.textContent = "";
    lines.forEach((ln, i) => el("tspan", {x, dy: i ? "1.15em" : 0, text: ln}, textEl));
  }

  /* ---------- data and shared company choice ---------- */
  let data = null;
  const state = {firm: null};
  const subs = [];
  let notes = {};
  async function load(path = "../data/public/statements.json", notesPath = "../data/public/notes.json") {
    // no-store: after the annual data refresh the deck must not show last year's cached numbers
    data = await (await fetch(path, {cache: "no-store"})).json();
    // Banks and insurers are left out of the decks: their statements have no current/long-term
    // split, no cost of goods sold and no operating income, so the charts do not fit them.
    for (const t of Object.keys(data.firms))
      if (data.firms[t].years[0].current_assets == null && t !== data.focal) delete data.firms[t];
    try { notes = (await (await fetch(notesPath, {cache: "no-store"})).json()).firms || {}; } catch (e) { notes = {}; }
    state.firm = data.focal;
    return data;
  }
  const note = (t = state.firm) => notes[t] || {};
  // A second, independent company choice (for side-by-side comparisons).
  function otherPicker(initial, onchange, labelText = "Compare with") {
    const sel = el("select");
    Object.keys(data.firms).forEach(t => el("option", {value: t, text: data.firms[t].name}, sel));
    sel.value = initial;
    sel.addEventListener("change", () => onchange(sel.value));
    const label = el("label", {class: "pick"});
    el("span", {text: labelText}, label);
    label.appendChild(sel);
    return label;
  }
  // Guess first: hide a headline number behind "?" until the slide reaches a step.
  const veil = (bigEl, hidden) => bigEl.classList.toggle("veil", hidden);
  const firm = (t = state.firm) => data.firms[t];
  const latest = (t = state.firm) => data.firms[t].years[0];
  function setFirm(t) { state.firm = t; subs.forEach(fn => fn(t)); }
  function onFirm(fn) { subs.push(fn); fn(state.firm); }
  // A company picker that stays in step with every other picker in the deck.
  function firmPicker(filter = () => true) {
    const sel = el("select");
    Object.keys(data.firms).filter(t => filter(data.firms[t].years[0])).forEach(t =>
      el("option", {value: t, text: data.firms[t].name}, sel));
    sel.addEventListener("change", () => setFirm(sel.value));
    subs.push(t => { if ([...sel.options].some(o => o.value === t)) sel.value = t; });
    sel.value = state.firm;
    const label = el("label", {class: "pick"});
    el("span", {text: "Company"}, label);
    label.appendChild(sel);
    return label;
  }
  function slider(label, min, max, step, value, format, oninput) {
    const wrap = el("label");
    el("span", {text: label}, wrap);
    const input = el("input", {type: "range", min, max, step, value}, wrap);
    const out = el("output", {text: format(value)}, wrap);
    input.addEventListener("input", () => { out.textContent = format(+input.value); oninput(+input.value); });
    return wrap;
  }

  /* ---------- line-item statements ---------- */
  function stmtRows(r, which) {
    const has = k => r[k] != null;
    const tol = t => Math.abs(t) * 0.002;
    const sum = a => a.reduce((s, x) => s + x.value, 0);
    // Keep the detail lines that fit inside the total; the remainder becomes an "other" line.
    const fit = (total, details, otherKey, otherLabel, soleLabel) => {
      let d = details.filter(x => x.value != null && x.value !== 0);
      while (d.length && sum(d) > total + tol(total)) d.pop();
      const other = total - sum(d);
      if (Math.abs(other) > tol(total)) d.push({key: otherKey, label: d.length ? otherLabel : soleLabel, value: other, ord: 99});
      return d.sort((a, b) => (a.ord ?? 0) - (b.ord ?? 0));
    };
    if (which === "is") {
      const rows = [{key: "revenue", label: "Revenue", value: r.revenue}];
      const pre = r.pretax_income ?? (r.net_income + nz(r.income_tax));
      if (has("operating_income")) {
        let level = r.revenue;
        if (has("gross_profit")) {
          rows.push({key: "cost_of_revenue", label: "Cost of revenue", value: r.gross_profit - r.revenue, group: "cogs"});
          rows.push({key: "gross_profit", label: "Gross profit", value: r.gross_profit, kind: "subtotal"});
          level = r.gross_profit;
        }
        fit(level - r.operating_income, [
          {key: "rnd", label: "Research and development", value: r.rnd, ord: 1},
          {key: "sga", label: "Selling, general and administrative", value: r.sga, ord: 2}
        ], "other_opex", "Other operating expenses", has("gross_profit") ? "Operating expenses" : "Operating costs")
          .forEach(x => rows.push({...x, value: -x.value, group: "opex",
            // a contractor whose other operating items are a net gain, with no separate expense lines
            label: x.key === "other_opex" && x.value < 0 ? "Other operating income, net" : x.label}));
        rows.push({key: "operating_income", label: "Operating income", value: r.operating_income, kind: "subtotal"});
        rows.push({key: "nonop", label: "Interest and other, net", value: pre - r.operating_income, group: "nonop"});
      } else {
        rows.push({key: "all_costs", label: "Costs and expenses", value: pre - r.revenue, group: "opex"});
      }
      rows.push({key: "pretax_income", label: "Income before taxes", value: pre, kind: "subtotal"});
      const tax = r.income_tax ?? (pre - r.net_income);
      rows.push({key: "income_tax", label: "Income taxes", value: -tax});
      if (Math.abs(pre - tax - r.net_income) > tol(r.net_income))
        rows.push({key: "nci", label: "Other, incl. minority interests", value: r.net_income - (pre - tax)});
      rows.push({key: "net_income", label: "Net income", value: r.net_income, kind: "total"});
      if (has("eps_diluted")) rows.push({key: "eps_diluted", label: "Earnings per share, diluted ($)", value: r.eps_diluted, kind: "pershare"});
      return rows;
    }
    if (which === "bs") {
      const rows = [{kind: "header", label: "Assets"}];
      if (has("current_assets")) {
        rows.push(...fit(r.current_assets, [
          {key: "cash", label: "Cash and equivalents", value: r.cash, ord: 1},
          {key: "receivables", label: "Receivables", value: r.receivables, ord: 3},
          {key: "inventory", label: "Inventory", value: r.inventory, ord: 4},
          {key: "short_term_investments", label: "Short-term investments", value: r.short_term_investments, ord: 2}
        ], "other_ca", "Other current assets", "Current assets"));
        rows.push({key: "current_assets", label: "Total current assets", value: r.current_assets, kind: "subtotal"});
        rows.push(...fit(r.total_assets - r.current_assets, [
          {key: "ppe_net", label: "Property and equipment, net", value: r.ppe_net, ord: 2},
          {key: "long_term_investments", label: "Long-term investments", value: r.long_term_investments, ord: 1},
          {key: "goodwill_intangibles", label: "Goodwill and intangibles", value: (nz(r.goodwill) + nz(r.intangibles)) || null, ord: 3},
          {key: "lease_assets", label: "Leased assets", value: r.lease_assets, ord: 4}
        ], "other_lta", "Other long-term assets", "Long-term assets"));
      } else {
        rows.push(...fit(r.total_assets, [{key: "cash", label: "Cash and equivalents", value: r.cash, ord: 1}],
          "other_assets", "Other assets", "Assets"));
      }
      rows.push({key: "total_assets", label: "Total assets", value: r.total_assets, kind: "total"});
      rows.push({kind: "header", label: "Liabilities and shareholders' equity"});
      const shortDebt = nz(r.debt_current) + nz(r.short_term_borrowings);
      if (has("current_liabilities")) {
        rows.push(...fit(r.current_liabilities, [
          {key: "accounts_payable", label: "Accounts payable", value: r.accounts_payable, ord: 1},
          {key: "short_term_debt", label: "Short-term debt", value: shortDebt || null, ord: 2}
        ], "other_cl", "Other current liabilities", "Current liabilities"));
        rows.push({key: "current_liabilities", label: "Total current liabilities", value: r.current_liabilities, kind: "subtotal"});
        rows.push(...fit(r.total_liabilities - r.current_liabilities, [
          {key: "long_term_debt", label: "Long-term debt", value: r.long_term_debt, ord: 1}
        ], "other_ltl", "Other long-term liabilities", "Long-term liabilities"));
      }
      rows.push({key: "total_liabilities", label: "Total liabilities", value: r.total_liabilities, kind: "subtotal"});
      rows.push({key: "equity", label: "Shareholders' equity", value: r.total_assets - r.total_liabilities});
      rows.push({key: "total_claims", label: "Total liabilities and equity", value: r.total_assets, kind: "total"});
      return rows;
    }
    const rows = [{kind: "header", label: "Operating activities"}];
    rows.push({key: "net_income", label: "Net income", value: r.net_income});
    if (has("depreciation")) rows.push({key: "depreciation", label: "Depreciation and amortization", value: r.depreciation});
    if (has("stock_comp")) rows.push({key: "stock_comp", label: "Stock-based compensation", value: r.stock_comp});
    rows.push({key: "other_cfo", label: "Working capital and other", value: r.cfo - r.net_income - nz(r.depreciation) - nz(r.stock_comp)});
    rows.push({key: "cfo", label: "Cash from operating activities", value: r.cfo, kind: "subtotal"});
    rows.push({kind: "header", label: "Investing activities"});
    if (has("capex")) rows.push({key: "capex", label: "Capital expenditures", value: -r.capex});
    rows.push({key: "other_cfi", label: has("capex") ? "Other investing" : "Investing, net", value: r.cfi + nz(r.capex)});
    rows.push({key: "cfi", label: "Cash from investing activities", value: r.cfi, kind: "subtotal"});
    rows.push({kind: "header", label: "Financing activities"});
    if (has("dividends")) rows.push({key: "dividends", label: "Dividends paid", value: -r.dividends});
    if (has("buybacks")) rows.push({key: "buybacks", label: "Share repurchases", value: -r.buybacks});
    rows.push({key: "other_cff", label: "Borrowing, repayment and other", value: r.cff + nz(r.dividends) + nz(r.buybacks)});
    rows.push({key: "cff", label: "Cash from financing activities", value: r.cff, kind: "subtotal"});
    rows.push({key: "net_change", label: "Change in cash, before currency effects", value: r.cfo + r.cfi + r.cff, kind: "total"});
    return rows;
  }

  const stmtTitle = {is: "income statement", bs: "balance sheet", cf: "cash flow statement"};

  // Build a statement table. Returns the <table>; call highlight(table, keys) to focus rows.
  function stmtTable(ticker, which, nYears = 3) {
    const f = data.firms[ticker], years = f.years.slice(0, nYears), cols = years.map(y => stmtRows(y, which));
    const order = [];
    cols.forEach(c => c.forEach((row, i) => {
      const id = row.key ?? "h:" + row.label;
      if (!order.some(k => k.id === id)) order.splice(Math.min(i, order.length), 0, {id, row});
    }));
    const table = el("table", {class: "stmt"});
    const head = el("tr", {}, el("thead", {}, table));
    el("th", {html: `${f.name}: ${stmtTitle[which]}<span class="unit">$ millions</span>`}, head);
    years.forEach(y => el("th", {class: "num", text: which === "bs" ? fmt.shortDate(y.fy_end) : "FY " + y.fy}, head));
    const body = el("tbody", {}, table);
    order.forEach(({id, row}) => {
      if (row.kind === "header") {
        el("td", {colspan: years.length + 1, text: row.label}, el("tr", {class: "header"}, body));
        return;
      }
      // A detail line that is zero in every year shown (a company that buys back no shares) is left out.
      if (!row.kind && cols.every(c => { const m = c.find(x => (x.key ?? "h:" + x.label) === id); return !m || !m.value; })) return;
      const tr = el("tr", {class: (row.kind ?? "line") + (row.group ? " g-" + row.group : ""), "data-key": row.key}, body);
      el("td", {text: row.label}, tr);
      cols.forEach(c => {
        const m = c.find(x => (x.key ?? "h:" + x.label) === id);
        el("td", {class: "num", text: !m ? "" : m.kind === "pershare" ? dec(2).format(m.value) : fmt.num(m.value)}, tr);
      });
    });
    return table;
  }
  function highlight(table, keys) {
    const want = new Set(keys || []);
    table.classList.toggle("focus", want.size > 0);
    table.querySelectorAll("tr[data-key]").forEach(tr => tr.classList.toggle("hl", want.has(tr.dataset.key)));
  }

  /* ---------- waterfall chart ---------- */
  // steps: [{label, from, to, kind: "total" | "down" | "up" | "final"}], values in $ millions.
  // shown: how many bars are visible (for step builds). Bars animate between draws.
  function waterfall(svg, steps, shown = steps.length, opts = {}) {
    const W = 620, H = 400, m = {l: 46, r: 10, t: 26, b: 62};
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const lo = Math.min(0, ...steps.flatMap(s => [s.from, s.to])), hi = Math.max(0, ...steps.flatMap(s => [s.from, s.to]));
    const ticks = niceTicks(lo, hi, 5);
    const y = scale(ticks[0], ticks[ticks.length - 1], H - m.b, m.t);
    const band = (W - m.l - m.r) / steps.length, bw = band * 0.68;
    const colors = {total: "var(--stone)", down: "var(--slate)", up: "var(--slate-light)", final: "var(--garnet)"};
    const gGrid = keyed(svg, "grid", "g"), gBars = keyed(svg, "bars", "g");
    const keepG = new Set();
    ticks.forEach(t => {
      keepG.add("l" + t); keepG.add("t" + t);
      set(keyed(gGrid, "l" + t, "line", {class: "grid anim"}), {x1: m.l, x2: W - m.r, y1: y(t), y2: y(t)});
      set(keyed(gGrid, "t" + t, "text", {class: "axis", "text-anchor": "end"}), {x: m.l - 6, y: y(t) + 4, text: (opts.tick || fmt.tick)(t)});
    });
    prune(gGrid, keepG);
    set(keyed(svg, "unit", "text", {class: "axis"}), {x: 0, y: 12, text: opts.unit || fmt.unit()});
    const keep = new Set();
    steps.forEach((s, i) => {
      const x = m.l + i * band + (band - bw) / 2, top = y(Math.max(s.from, s.to)), h = Math.max(1, Math.abs(y(s.from) - y(s.to)));
      const vis = i < shown ? 1 : 0, k = "b" + i;
      keep.add(k); keep.add("v" + i); keep.add("n" + i);
      if (i < steps.length - 1) keep.add("c" + i);
      const rect = keyed(gBars, k, "rect", {class: "anim", x, y: y(0), width: bw, height: 0});
      set(rect, {x, y: vis ? top : y(s.from), width: bw, height: vis ? h : 0, fill: colors[s.kind], opacity: vis});
      set(keyed(gBars, "v" + i, "text", {class: "val anim", "text-anchor": "middle", x: x + bw / 2, y: top - 6}),
        {x: x + bw / 2, y: top - 6, opacity: vis, text: s.kind === "down" || s.kind === "up" ? (s.kind === "down" ? "−" : "+") + fmt.bn(Math.abs(s.to - s.from)) : fmt.bn(s.to - s.from)});
      const name = keyed(gBars, "n" + i, "text", {class: "lab anim", "text-anchor": "middle"});
      set(name, {x: x + bw / 2, y: H - m.b + 18, opacity: vis});
      if (name.dataset.label !== s.label) { wrapLabel(name, s.label, x + bw / 2, opts.wrap || 11); name.dataset.label = s.label; }
      else name.querySelectorAll("tspan").forEach(t => t.setAttribute("x", x + bw / 2));
      if (i < steps.length - 1) {
        const nx = m.l + (i + 1) * band + (band - bw) / 2;
        set(keyed(gBars, "c" + i, "line", {class: "anim", stroke: "var(--ink2)", "stroke-dasharray": "2 3"}),
          {x1: x + bw, x2: nx, y1: y(s.to), y2: y(s.to), opacity: i + 1 < shown ? 0.7 : 0});
      }
    });
    prune(gBars, keep);
    set(keyed(svg, "zero", "line", {class: "anim", stroke: "var(--ink)"}), {x1: m.l, x2: W - m.r, y1: y(0), y2: y(0)});
  }

  /* ---------- small helpers shared by every deck ---------- */
  const $ = (root, q) => root.querySelector(q);
  // Fill a two-column list of figures. rows: [label, value, isTotal].
  const eqRows = (box, rows) => {
    box.textContent = "";
    rows.forEach(([k, v, sum]) => {
      const wrap = sum ? el("div", {class: "sum", style: "display:contents"}, box) : box;
      el("span", {class: "k", text: k}, wrap); el("span", {class: "v", text: v}, wrap);
    });
  };
  const signed = v => (v < 0 ? "\u2212" : "+") + fmt.bn(Math.abs(v));
  // A company's interest-bearing debt, its cash and investments, what it paid to shareholders, and its book equity.
  const debtOf = r => nz(r.long_term_debt) + nz(r.debt_current) + nz(r.short_term_borrowings);
  const cashOf = r => nz(r.cash) + nz(r.short_term_investments) + nz(r.long_term_investments);
  const paidOut = r => nz(r.dividends) + nz(r.buybacks), eqOf = r => r.total_assets - r.total_liabilities;

  /* ---------- figures that add up on screen ---------- */
  // Figures that are added up on a slide are first rounded to the precision shown, and the residual
  // (liabilities, or the "other" slice) is taken as the difference, so what students see always adds.
  // Whole-number shares of total assets for one column that sum to the rounded total.
  function shares(items, A) {
    // Each share is rounded as usual; a leftover point goes to the slice that was closest to rounding the other way,
    // so no share shown is a full point from its true value.
    const raw = items.map(x => x[1] / A * 100), out = raw.map(Math.round);
    let diff = Math.round(raw.reduce((a, c) => a + c, 0)) - out.reduce((a, c) => a + c, 0);
    // (never equity: its share is quoted on later slides)
    const open = raw.map((v, i) => i).filter(i => !items[i][3]);
    for (; diff && open.length; diff -= Math.sign(diff)) {
      // how far each share is from the half-point where it would have rounded the other way
      const gap = i => diff > 0 ? out[i] + 0.5 - raw[i] : raw[i] - (out[i] - 0.5);
      const k = open.reduce((a, i) => gap(i) < gap(a) ? i : a);
      out[k] += Math.sign(diff); open.splice(open.indexOf(k), 1);
    }
    return out;
  }
  function rd(v) { const q = fmt.unit() === "$ millions" ? 1 : 100; return Math.round(v / q) * q; }
  // What the gap between the three cash flow sections and the change in the balance sheet's cash line is made of:
  // exchange rates (a line of its own on the statement) and restricted cash (in the statement's total, not in the balance sheet line).
  function cashOtherLabel(r, p) {
    const fx = rd(nz(r.fx_on_cash));
    const rc = r.cash_with_restricted != null && p.cash_with_restricted != null ? rd((p.cash_with_restricted - p.cash) - (r.cash_with_restricted - r.cash)) : 0;
    return fx && rc ? "Exchange rates and restricted cash" : fx ? "Exchange rates" : rc ? "Restricted cash" : "Rounding";
  }
  // The rounded figures that take last year's cash to this year's. A gap that is only rounding is folded into
  // financing, so a fourth line appears only when exchange rates or restricted cash really moved the balance.
  function cashParts(r, p) {
    const c0 = rd(p.cash), o = rd(r.cfo), i = rd(r.cfi), c1 = rd(r.cash), label = cashOtherLabel(r, p);
    let f = rd(r.cff), other = c1 - (c0 + o + i + f);
    if (label === "Rounding") { f += other; other = 0; }
    return {c0, o, i, f, c1, other, label};
  }

  /* ---------- balance sheet as two stacked columns ---------- */
  // Assets and claims for one year as [label, value, color, isEquity]. The colors are the slide's choice.
  function stacks(r, aCol, lCol, eqCol = "var(--garnet)") {
    const A = r.total_assets, L = r.total_liabilities, E = A - L;
    const debt = nz(r.long_term_debt) + nz(r.debt_current) + nz(r.short_term_borrowings);
    const assets = [["Cash and investments", nz(r.cash) + nz(r.short_term_investments) + nz(r.long_term_investments)],
                    ["Receivables", nz(r.receivables)], ["Inventory", nz(r.inventory)], ["Property and equipment", nz(r.ppe_net)]];
    assets.push(["Other assets", Math.max(0, A - assets.reduce((a, x) => a + x[1], 0))]);
    assets.forEach((a, i) => a.push(aCol[i]));
    const ap = nz(r.accounts_payable);
    const claims = [["Accounts payable", ap, lCol[2]], ["Debt", debt, lCol[0]], ["Other liabilities", L - ap - debt, lCol[1]],
                    ["Shareholders' equity", Math.max(E, 0), eqCol, true]];
    return {assets, claims};
  }

  // Heights for one stacked column. Segments too thin to hold a label are drawn at minH and the
  // rest give up the difference in proportion; anything under half a percent is left out.
  function fitHeights(items, total, px, minH) {
    const v = items.map(it => Math.max(it[1], 0)), H = v.reduce((a, b) => a + b, 0) / total * px;
    const out = v.map(() => 0), live = v.map((x, i) => x / total >= 0.005 ? i : -1).filter(i => i >= 0), fixed = new Set();
    for (;;) {
      const free = live.filter(i => !fixed.has(i)), rest = H - fixed.size * minH, sum = free.reduce((a, i) => a + v[i], 0);
      const thin = free.filter(i => v[i] / sum * rest < minH);
      if (!thin.length || thin.length === free.length) { free.forEach(i => out[i] = v[i] / sum * rest); break; }
      thin.forEach(i => fixed.add(i));
    }
    fixed.forEach(i => out[i] = minH);
    return out;
  }

  /* ---------- drawing in one picture ---------- */
  // pen(svg) returns sv (make an SVG element), node (a labelled box) and arrow, all drawing into that picture.
  function pen(svg) {
    const sv = (tag, attrs, parent, text) => {
      const e = document.createElementNS(NS, tag);
      Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
      if (text != null) e.textContent = text;
      (parent || svg).appendChild(e); return e;
    };
    const node = (x, y, w, h, lines) => {
      sv("rect", {class: "party", x, y, width: w, height: h, rx: 4});
      lines.forEach((l, i) => sv("text", {class: "pname", x: x + w / 2, y: y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 17, "text-anchor": "middle"}, null, l));
    };
    // an arrow from (x1,y1) to (x2,y2); "stop" ends it with a bar instead of a head (cash that has not arrived)
    const arrow = (g, x1, y1, x2, y2, stop) => {
      const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = stop ? 0 : 11;
      sv("line", {x1, y1, x2: x2 - ux * h, y2: y2 - uy * h}, g);
      if (stop) sv("line", {x1: x2 + uy * 9, y1: y2 - ux * 9, x2: x2 - uy * 9, y2: y2 + ux * 9}, g);
      else sv("polygon", {points: [[x2, y2], [x2 - ux * 13 + uy * 7, y2 - uy * 13 - ux * 7], [x2 - ux * 13 - uy * 7, y2 - uy * 13 + ux * 7]].map(q => q.join(",")).join(" ")}, g);
    };
    return {sv, node, arrow};
  }

  /* ---------- pop-up inside a slide ---------- */
  // Wires the close button, a click outside the box and the Escape key. Fill the pop-up, then call show().
  function popup(pop) {
    const close = () => { pop.hidden = true; };
    $(pop, ".pop-close").addEventListener("click", ev => { ev.stopPropagation(); close(); });
    pop.addEventListener("click", ev => { ev.stopPropagation(); if (ev.target === pop) close(); });
    document.addEventListener("keydown", ev => { if (ev.key === "Escape") close(); });
    return {close, show() { pop.hidden = false; }};
  }

  /* ---------- statement walk-through slide ---------- */
  // A statement table on the left; on the right one explanation at a time, level with the rows it describes.
  // items: [{title, text, keys}], one per build step. why: {TICKER: [(thisYear, lastYear) => "sentence", ...]},
  // an optional company-specific sentence for each step.
  function walk(id, which, items, why) {
    const s = document.getElementById(id), host = $(s, ".tablecol"), list = $(s, ".walk");
    $(s, ".controls").appendChild(CF.firmPicker());
    const nodes = items.map(it => {
      const d = el("div", {class: "item"}, list);
      el("h4", {text: it.title}, d); el("p", {text: it.text}, d); el("p", {class: "firm"}, d);
      return d;
    });
    list.classList.add("solo");
    const tell = t => {
      const f = (why || {})[t] || [], y = firm(t).years;
      nodes.forEach((n, i) => {
        const out = n.querySelector(".firm");
        let text = "";
        try { text = f[i] ? f[i](y[0], y[1] || y[0]) : ""; } catch (e) { text = ""; }
        if (/n\/a|NaN|undefined|Infinity/.test(text)) text = "";   // a figure it needs is missing this year
        out.replaceChildren();
        if (text) { if (!text.startsWith(firm(t).name.split(" ")[0])) el("b", {text: firm(t).name + ". "}, out); out.appendChild(document.createTextNode(text)); }
      });
    };
    let table, step = 0;
    const mark = () => {
      const it = items[step - 1];
      highlight(table, it ? it.keys : []);
      nodes.forEach((n, i) => n.classList.toggle("on", i === step - 1));
      place();
    };
    // Put the current explanation level with the rows it describes: the top of the longest run of
    // highlighted rows, kept within the height of the table.
    const place = () => {
      const n = nodes[step - 1]; if (!n || !table) return;
      const rows = [...table.rows], runs = []; let run = null;
      rows.forEach(tr => { if (tr.classList.contains("hl")) { if (!run) runs.push(run = []); run.push(tr); } else run = null; });
      const best = runs.sort((x, y) => y.length - x.length)[0], tb = table.getBoundingClientRect();
      if (!tb.height) return;
      if (!best) { n.style.transform = ""; return; }   // the company has no such rows: explanation at the top
      const k = table.offsetHeight / tb.height, lt = list.getBoundingClientRect().top;   // the stage is scaled to the window
      const want = (best[0].getBoundingClientRect().top - lt) * k, room = (tb.bottom - lt) * k - n.offsetHeight;
      n.style.transform = `translateY(${Math.max(0, Math.min(want, room))}px)`;
    };
    CF.onFirm(t => { table = stmtTable(t, which, 3); table.classList.toggle("roomy", table.rows.length < 17); host.replaceChildren(table); tell(t); mark(); }, s);
    Deck.onStep(s, k => { step = k; mark(); });
  }

  /* ---------- ratios, competitors and extra data (Topic 2 onward) ---------- */
  let extra = null;
  // analysis.json: interest expense where the standard file has none, competitors, Delta's history, the market's P/E.
  async function loadExtra(path = "../data/public/analysis.json") {
    extra = await (await fetch(path, {cache: "no-store"})).json();
    for (const [t, by] of Object.entries(extra.interest || {})) {
      if (!data.firms[t]) continue;
      data.firms[t].years.forEach(y => { const v = by[y.fy_end]; if (v) { y.interest_expense = v.value; y.interest_basis = v.basis; } });
    }
    return extra;
  }
  // A company's direct competitors as [{ticker, name, years}], from the course list or the extra file.
  const peers = (t = state.firm) => ((extra && extra.peers[t]) || []).map(p => {
    const f = data.firms[p] || (extra.peer_firms || {})[p];
    return f ? {ticker: p, name: f.name, years: f.years} : null;
  }).filter(Boolean);
  const div = (a, b) => ok(a) && ok(b) && b !== 0 ? a / b : null;
  // Every ratio in the course for one year (r) given the year before (p). A ratio that cannot be computed is null.
  // Balances are year-end figures. Purchases = cost of revenue + the increase in inventory.
  function ratios(r, p) {
    const S = r.revenue > 0 ? r.revenue : null, A = r.total_assets, E = r.equity ?? (A - r.total_liabilities);
    const debt = debtOf(r), cogs = r.cost_of_revenue > 0 ? r.cost_of_revenue : null, inv = r.inventory > 0 ? r.inventory : null;
    const purchases = cogs != null && inv != null && p && ok(p.inventory) ? cogs + (r.inventory - p.inventory) : cogs;
    const tax = r.pretax_income > 0 && ok(r.income_tax) ? Math.max(0, r.income_tax / r.pretax_income) : 0;
    const days = t => t ? 365 / t : null, int = r.interest_expense > 0 ? r.interest_expense : null;
    const o = {
      sales: S, assets: A, equity: E, debt, purchases, taxRate: tax,
      roe: E > 0 ? div(r.net_income, E) : null, margin: div(r.net_income, S), turnover: div(S, A), multiplier: E > 0 ? A / E : null,
      roa: div(r.net_income, A), nopat: ok(r.operating_income) ? r.operating_income * (1 - tax) : null,
      gross: div(r.gross_profit, S), operating: div(r.operating_income, S),
      invTurn: div(cogs, inv), recTurn: r.receivables > 0 ? div(S, r.receivables) : null,
      payTurn: r.accounts_payable > 0 ? div(purchases, r.accounts_payable) : null,
      current: div(r.current_assets, r.current_liabilities), quick: div(r.current_assets - nz(r.inventory), r.current_liabilities),
      cashRatio: div(r.cash, r.current_liabilities),
      debtAssets: div(debt, A), debtEquity: E > 0 ? debt / E : null,
      coverage: div(r.operating_income, int), cashCoverage: ok(r.depreciation) ? div(r.operating_income + r.depreciation, int) : null
    };
    o.roic = debt + E > 0 ? div(o.nopat, debt + E) : null;
    o.invDays = days(o.invTurn); o.recDays = days(o.recTurn); o.payDays = days(o.payTurn);
    o.cycle = ok(o.invDays) && ok(o.payDays) ? o.invDays + nz(o.recDays) - o.payDays : null;
    return o;
  }
  // "numerator over denominator" as HTML
  const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  // The few statement lines a ratio is built from. rows: [label, value text, highlighted?]
  function mini(host, title, rows, unit = "$ millions") {
    host.replaceChildren();
    el("h4", {html: `${title}<span>${unit}</span>`}, host);
    rows.forEach(([k, v, hl]) => { const d = el("div", {class: "row" + (hl ? " hl" : "")}, host); el("span", {text: k}, d); el("span", {text: v}, d); });
  }
  fmt.days = v => !ok(v) ? "n/a" : `${int.format(Math.round(v))} day${Math.round(v) === 1 ? "" : "s"}`;
  // a dollar amount in millions with its sign, as statements print it
  fmt.m = v => !ok(v) ? "n/a" : `${v < 0 ? "−" : ""}$${int.format(Math.abs(Math.round(v)))}`;
  // Place labels beside points so that none overlaps another: tries right, left, above, below.
  // pts: [{x, y, text, r}] in picture units; returns [{x, y, anchor}] for each. cw: width of one character.
  // box: {x0, x1, y0, y1}, the area a label must stay inside (optional).
  function placeLabels(pts, cw = 6.6, h = 13, box = null) {
    const boxes = [], out = [];
    const hit = b => boxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)
      || (box && (b.x0 < box.x0 || b.x1 > box.x1 || b.y0 < box.y0 || b.y1 > box.y1));
    pts.forEach(p => boxes.push({x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r}));
    pts.forEach(p => {
      const w = p.w ?? p.text.length * cw, g = p.r + 4;   // p.w: the measured width, when the caller has it
      const tries = [
        {x: p.x + g, y: p.y + 4, anchor: "start", x0: p.x + g, x1: p.x + g + w},
        {x: p.x - g, y: p.y + 4, anchor: "end", x0: p.x - g - w, x1: p.x - g},
        {x: p.x, y: p.y - g - 2, anchor: "middle", x0: p.x - w / 2, x1: p.x + w / 2},
        {x: p.x, y: p.y + g + h - 3, anchor: "middle", x0: p.x - w / 2, x1: p.x + w / 2},
        {x: p.x + g, y: p.y - g + 2, anchor: "start", x0: p.x + g, x1: p.x + g + w},
        {x: p.x + g, y: p.y + g + 8, anchor: "start", x0: p.x + g, x1: p.x + g + w},
        {x: p.x - g, y: p.y - g + 2, anchor: "end", x0: p.x - g - w, x1: p.x - g},
        {x: p.x - g, y: p.y + g + 8, anchor: "end", x0: p.x - g - w, x1: p.x - g},
        {x: p.x, y: p.y - g - h, anchor: "middle", x0: p.x - w / 2, x1: p.x + w / 2},
        {x: p.x, y: p.y + g + 2 * h - 3, anchor: "middle", x0: p.x - w / 2, x1: p.x + w / 2},
        // a tight cluster: step further away, above and below, on the right
        ...[1.4, 2.4, 3.4, 4.4, 5.4].flatMap(k => [-1, 1].map(s =>
          ({x: p.x + g + 14, y: p.y + 4 + s * k * h, anchor: "start", far: true, x0: p.x + g + 14, x1: p.x + g + 14 + w})))
      ].map(t => ({...t, y0: t.y - h + 2, y1: t.y + 3}));
      const best = tries.find(t => !hit(t)) || tries[0];
      boxes.push(best); out.push(best);
    });
    return out;
  }

  /* ---------- regression line and x-y chart axes (Topic 3 onward) ---------- */
  // Least-squares line through (x, y): slope, intercept, the slope's standard error and R-squared.
  function ols(x, y) {
    const ok = v => v != null && isFinite(v);
    const p = x.map((v, i) => [v, y[i]]).filter(q => ok(q[0]) && ok(q[1])), n = p.length;
    if (n < 3) return null;
    const mx = p.reduce((a, q) => a + q[0], 0) / n, my = p.reduce((a, q) => a + q[1], 0) / n;
    let sxx = 0, sxy = 0, syy = 0;
    p.forEach(([a, b]) => { sxx += (a - mx) ** 2; sxy += (a - mx) * (b - my); syy += (b - my) ** 2; });
    const beta = sxy / sxx, alpha = my - beta * mx, sse = p.reduce((a, [u, v]) => a + (v - alpha - beta * u) ** 2, 0);
    return {beta, alpha, se: Math.sqrt(sse / (n - 2) / sxx), r2: 1 - sse / syy, n, points: p};
  }

  // Grid lines, tick labels and axis titles for an x-y chart. Returns the two scales.
  // o: {W, H, m: {l, r, t, b}, x: [lo, hi], y: [lo, hi], xt, yt, xf, yf, xl, yl, xgrid, nogrid}
  function plot(svg, o) {
    const W = o.W || 620, H = o.H || 400, m = Object.assign({l: 52, r: 16, t: 20, b: 44}, o.m);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const x = scale(o.x[0], o.x[1], m.l, W - m.r), y = scale(o.y[0], o.y[1], H - m.b, m.t);
    const g = keyed(svg, "axes", "g"), keep = new Set(), inside = (t, r) => t >= r[0] - 1e-9 && t <= r[1] + 1e-9;
    (o.yt || niceTicks(o.y[0], o.y[1])).filter(t => inside(t, o.y)).forEach(t => {
      keep.add("yt" + t);
      if (!o.nogrid) { keep.add("yl" + t); set(keyed(g, "yl" + t, "line", {class: "grid"}), {x1: m.l, x2: W - m.r, y1: y(t), y2: y(t)}); }
      set(keyed(g, "yt" + t, "text", {class: "axis", "text-anchor": "end"}), {x: m.l - 6, y: y(t) + 4, text: (o.yf || String)(t)});
    });
    (o.xt || niceTicks(o.x[0], o.x[1])).filter(t => inside(t, o.x)).forEach(t => {
      keep.add("xt" + t);
      set(keyed(g, "xt" + t, "text", {class: "axis", "text-anchor": "middle"}), {x: x(t), y: H - m.b + 16, text: (o.xf || String)(t)});
      if (o.xgrid) { keep.add("xl" + t); set(keyed(g, "xl" + t, "line", {class: "grid"}), {x1: x(t), x2: x(t), y1: m.t, y2: H - m.b}); }
    });
    if (o.xl) { keep.add("xlab"); set(keyed(g, "xlab", "text", {class: "axis", "text-anchor": "middle"}), {x: (m.l + W - m.r) / 2, y: H - 6, text: o.xl}); }
    if (o.yl) { keep.add("ylab"); set(keyed(g, "ylab", "text", {class: "axis"}), {x: 0, y: 11, text: o.yl}); }
    prune(g, keep);
    return {x, y, W, H, m, g};
  }

  return {loadExtra, peers, ratios, frac, mini, placeLabels, ols, plot, get extra() { return extra; },
          load, note, otherPicker, veil, firm, latest, state, setFirm, onFirm, firmPicker, slider, fmt, el, keyed, set, prune, scale,
          niceTicks, wrapLabel, stmtRows, stmtTable, highlight, waterfall, nz,
          $, eqRows, signed, debtOf, cashOf, paidOut, eqOf, rd, shares, cashOtherLabel, cashParts, stacks, fitHeights,
          pen, popup, walk, get data() { return data; }};
})();
