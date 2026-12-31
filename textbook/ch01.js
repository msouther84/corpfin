/* Chapter 1, sections 1.3 to 1.8: figures and the numbers quoted in the text.
   The figures are the lecture deck's (decks/01-financial-statements.html), redrawn to be driven by scrolling. */
const Ch01 = (() => {
  const {fmt, el, keyed, set, prune, scale, niceTicks, nz, rd, cashParts, shares, fitHeights, debtOf, cashOf, paidOut, eqOf} = CF;
  const use = t => { CF.state.firm = t; };
  const D = iso => new Date(iso + "T12:00:00"), DAY = 864e5;
  const md = iso => D(iso).toLocaleDateString("en-US", {month: "short", day: "numeric"});
  const b = v => fmt.bn(v), pc = (a, c) => fmt.pct(a / c, 0), times = v => v >= 10 ? v.toFixed(0) : v.toFixed(1);
  const moved = (a, c) => a >= c ? "rose" : "fell";
  const big = v => Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)} trillion` : Math.abs(v) < 1000 ? `$${v.toFixed(0)} million` : `$${(v / 1e3).toFixed(1)} billion`;
  const thousands = n => (Math.round(n / 1000) * 1000).toLocaleString("en-US");
  const INK = "#1b1a1f", INK2 = "#56535c";

  // Balance sheet columns: assets in greens, what is owed in blues, the owners' part in garnet.
  const aCol = ["#17694f", "#2f9274", "#63b99c", "#a9d8c4", "#dcebe3"], lCol = ["#1f5d94", "#4f8fc4", "#a5c9e8"];
  const LIGHT = ["#63b99c", "#a9d8c4", "#dcebe3", "#a5c9e8"];
  const stacks = r => CF.stacks(r, aCol, lCol, "#8c1027");

  /* ---------- what is particular to each featured company, part by part (from the deck) ---------- */
  const epsLine = (r, p) => { const n = r.net_income / p.net_income - 1, e = r.eps_diluted / p.eps_diluted - 1;
    return `Net income ${moved(n, 0)} ${fmt.pct(Math.abs(n), 0)} and earnings per share ${moved(e, 0)} ${fmt.pct(Math.abs(e), 0)}` +
      (e > n + 0.01 && n > 0 && nz(r.buybacks) > 0 ? ". Per share it grew faster because buybacks reduced the number of shares." : "."); };
  const WHY = {
    bs: {
      AAPL: [r => `Apple holds only ${b(r.inventory)} of inventory against ${b(r.revenue)} of sales, because suppliers build the products and ship them close to the date they sell.`,
             r => `The largest long-term asset is not factories but ${b(r.long_term_investments)} of long-term investments, mostly bonds bought with past profits.`,
             r => `Apple owes suppliers ${b(r.accounts_payable)}, about ${times(r.accounts_payable / r.inventory)} times its inventory. It sells the product and collects before it pays for the parts.`,
             r => `Apple owes ${b(debtOf(r))} while holding ${b(cashOf(r))} of cash and investments. It borrowed to help pay for buybacks and left the cash invested.`,
             r => `Equity is only ${pc(eqOf(r), r.total_assets)} of assets even though Apple earned ${b(r.net_income)} this year, because it returned ${b(paidOut(r))} to shareholders.`],
      DUK:  [r => `Current assets are only ${pc(r.current_assets, r.total_assets)} of Duke's total, and cash is ${b(r.cash)}. A utility collects from customers every month, so it keeps almost no cash on hand.`,
             r => `Power plants, power lines and gas pipes: Duke's property and equipment is ${b(r.ppe_net)}, ${pc(r.ppe_net, r.total_assets)} of assets. Regulators let Duke earn a set return on what it has invested, so building more is how it grows.`,
             r => `Duke's current liabilities are ${times(r.current_liabilities / r.current_assets)} times its current assets. They include ${b(r.debt_current)} of long-term debt that comes due within a year, which Duke will replace with new debt.`,
             r => `Duke's debt of ${b(debtOf(r))} is ${pc(debtOf(r), r.total_assets)} of assets and ${times(debtOf(r) / r.cfo)} years of cash from operations. Lenders accept that because regulated prices make a utility's income steady.`,
             r => `Owners fund ${pc(eqOf(r), r.total_assets)} of Duke's assets. Duke pays out ${pc(r.dividends, r.net_income)} of its profit as dividends, so equity grows slowly.`],
      VKTX: [r => `Nearly everything Viking owns is here: ${b(r.cash + r.short_term_investments)} of cash and short-term investments, raised from shareholders and not yet spent.`,
             r => `Viking has almost none. It has no factories or laboratories of its own; it pays outside firms to run its trials and make its drug.`,
             r => `Viking owes ${b(r.current_liabilities)} of bills, mostly for research work done but not yet paid for.`,
             r => `Viking has no debt. With no sales yet, it has no steady income to pay interest from, so it raises money by selling stock.`,
             (r, p) => `Viking's equity fell from ${b(eqOf(p))} to ${b(eqOf(r))} as the year's loss came out of it. Shareholders put in far more than this; the rest has been spent.`]
    },
    is: {
      AAPL: [r => `Apple keeps ${pc(r.gross_profit, r.revenue)} of each sales dollar after the cost of what it sold. Services such as the App Store and iCloud earn a much higher margin than iPhones and other hardware.`,
             r => `Apple's research and development of ${b(r.rnd)} is larger than its selling and administrative costs of ${b(r.sga)}: Apple spends more on designing products than on selling them.`,
             r => `Apple reports interest earned on its investments, interest paid on its debt and a few other items as one net figure: ${b(r.pretax_income - r.operating_income)}.`,
             r => `Apple's income tax expense was ${pc(r.income_tax, r.pretax_income)} of pre-tax income, below the 21% U.S. rate, mainly because profits earned in other countries are taxed at lower rates there.`,
             epsLine],
      DUK:  [r => `Duke reports no cost of goods sold. The ${b(r.cost_of_revenue)} here is fuel, purchased power and the natural gas it resells. Running the plants and depreciation are in operating expenses.`,
             r => `Duke's operating income is ${pc(r.operating_income, r.revenue)} of revenue. That is a high margin, but it has to pay for ${b(r.ppe_net)} of plant, and state regulators set the prices that produce it.`,
             r => `Interest of ${b(r.interest_expense)} takes ${pc(r.interest_expense, r.operating_income)} of Duke's operating income. That is the cost of funding the plant mostly with debt.`,
             r => `Duke's tax expense was only ${pc(r.income_tax, r.pretax_income)} of pre-tax income, well below the 21% U.S. rate. Tax credits for nuclear and solar power are part of the reason.`,
             (r, p) => `Duke's net income ${moved(r.net_income, p.net_income)} from ${b(p.net_income)} to ${b(r.net_income)}. Duke paid ${b(r.dividends)} of it to shareholders as dividends.`],
      VKTX: [r => `Viking has no sales, so it has no cost of goods sold and no gross profit.`,
             (r, p) => `Viking's research and development was ${b(r.rnd)}, up from ${b(p.rnd)}, as its obesity drug moved into the large final-stage trials required before it can be approved for sale.`,
             r => `Interest earned on Viking's cash and investments added ${b(r.pretax_income - r.operating_income)}. It is Viking's only income.`,
             r => `Viking pays no tax. There is no profit to tax. Losses can reduce taxes on future profits, but Viking may not count that benefit until profits look likely.`,
             r => `Viking lost ${b(-r.net_income)}, or $${(-r.eps_diluted).toFixed(2)} a share. With no sales, the figure to watch is how many years of losses its cash can cover.`]
    },
    cf: {
      AAPL: [r => `Apple's cash from operations of ${b(r.cfo)} is above net income of ${b(r.net_income)}: depreciation and stock-based pay reduced profit but used no cash.`,
             r => `Apple's capital expenditures were only ${b(r.capex)}, ${pc(r.capex, r.revenue)} of sales, because outside manufacturers own most of the factories.`,
             r => `Apple paid ${b(r.buybacks)} for its own shares and ${b(r.dividends)} in dividends, ${pc(paidOut(r), r.cfo)} of its cash from operations.`],
      DUK:  [r => `Duke's cash from operations of ${b(r.cfo)} is ${times(r.cfo / r.net_income)} times net income, because ${b(r.depreciation)} of depreciation and amortization, mostly on its plants and power lines, used no cash.`,
             r => `Duke had capital expenditures of ${b(r.capex)} against ${b(r.cfo)} of cash from operations. It is building plants and lines faster than its own cash can pay for.`,
             r => `So the rest came from lenders: Duke borrowed ${b(r.debt_issued)}, repaid ${b(r.debt_repaid)}, and still paid ${b(r.dividends)} in dividends. Compare the sign of this section with Apple's.`],
      VKTX: [r => `Viking's operations used ${b(-r.cfo)} of cash. That is less than the loss because ${b(r.stock_comp)} of pay was in stock and some bills were unpaid at year end.`,
             r => `Viking shows a net inflow of ${b(r.cfi)}, but not from the business: it keeps its money in short-term investments and sold some to get cash to spend.`,
             (r, p) => `Viking raised ${b(r.cff)} by selling new shares. The year before it raised ${b(p.cff)}.`]
    }
  };

  // Book equity set against the market value on the 10-K cover. Where outside partners own a real part of
  // book equity, the shares are compared with the company's own part, as in the deck.
  function market(t, data) {
    const r = data.firms[t].years[0], n = CF.note(t), E = eqOf(r);
    const M = n.public_float && n.fy_end === r.fy_end ? n.public_float.value : null;
    const own = r.equity > 0 && nz(r.minority_interest) > 0.02 * E ? r.equity : E;
    return {E: own, M, x: M && own > 0 ? M / own : null, asOf: n.public_float ? n.public_float.as_of : null, ownOnly: own !== E};
  }
  const earnDefs = [
    ["Gross profit", "Sales less the direct cost of what was sold", r => r.gross_profit != null ? r.gross_profit : r.revenue > 0 ? null : 0],
    ["Operating income", "Profit from the business, before interest and taxes. The usual measure of EBIT", r => r.operating_income],
    ["EBITDA", "Operating income plus depreciation. Amortization a company reports separately is not added",
     r => r.operating_income == null ? null : r.depreciation != null ? r.operating_income + r.depreciation : r.ppe_net == null ? r.operating_income : null],
    ["Net income", "What is left for shareholders under accounting rules", r => r.net_income, true],
    ["Cash from operations", "Cash the business produced", r => r.cfo],
    ["Free cash flow", "Cash from operations less capital expenditures", r => r.cfo - nz(r.capex)]
  ];
  const five = f => f.years.slice(0, 5).reverse().map(r => ({fy: r.fy, net_income: r.net_income, cfo: r.cfo, fcf: r.cfo - nz(r.capex)}));

  /* ---------- figures quoted in the text of sections 1.3 to 1.8 ---------- */
  function values(V, data) {
    Object.keys(data.firms).forEach(t => {
      use(t);
      const f = data.firms[t], r = f.years[0], p = f.years[1], n = CF.note(t), v = V[t], L = x => fmt.bnLong(x), A = x => fmt.bnLong(Math.abs(x));
      v.name = f.name; v.auditor = n.auditor || "an independent accounting firm";
      const fl = n.filings || [], q = fl.filter(x => x.form === "10-Q").map(x => Math.round((D(x.filed) - D(x.period)) / DAY)), k = fl.find(x => x.form === "10-K");
      if (q.length) v.qLag = Math.min(...q) === Math.max(...q) ? String(q[0]) : `${Math.min(...q)} to ${Math.max(...q)}`;
      if (k) v.kLag = Math.round((D(k.filed) - D(k.period)) / DAY);
      v.n8k = fl.filter(x => x.form === "8-K").length;
      if (n.fy_start) { v.fyStart = new Date(+D(n.fy_start) + DAY).toLocaleDateString("en-US", {year: "numeric", month: "long", day: "numeric"}); v.fyEnd = fmt.date(n.fy_end); }
      if (n.tenk_parts) {
        const tp = n.tenk_parts, tot = tp.parts.reduce((a, z) => a + z.words, 0), share = lab => { const x = tp.parts.find(z => z.label === lab); return x ? Math.round(100 * x.words / tot) : 0; };
        v.kWords = thousands(tot);
        Object.assign(v, {stmtPct: share("Financial statements"), notesPct: share("Notes to the statements"), mdaPct: share("Management's discussion (MD&A)"), riskPct: share("Risk factors")});
      }
      const st = stacks(r), sa = shares(st.assets, r.total_assets), sc = shares(st.claims, r.total_assets);
      Object.assign(v, {pCash: sa[0], pRec: sa[1], pInv: sa[2], pPpe: sa[3], pAp: sc[0], pDebt: sc[1], pOthL: sc[2], pEq: sc[3], pLiab: sc[0] + sc[1] + sc[2]});
      const dA = rd(r.total_assets), dE = rd(eqOf(r));
      Object.assign(v, {liab: L(dA - dE), eq: L(dE)});
      const m = market(t, data);
      if (m.M) Object.assign(v, {mkt: big(m.M), mktX: times(m.x), bookEq: big(m.E), mktDate: fmt.date(m.asOf)});
      if (r.revenue > 0) Object.assign(v, {rev: L(rd(r.revenue)), npm: fmt.pct(r.net_income / r.revenue), gm: r.gross_profit != null ? fmt.pct(r.gross_profit / r.revenue, 0) : ""});
      const pre = r.pretax_income ?? (r.net_income + nz(r.income_tax));
      v.taxRate = pre > 0 ? fmt.pct(nz(r.income_tax) / pre) : "";
      v.taxExp = L(rd(nz(r.income_tax))); v.pretax = L(rd(pre));
      if (n.tax) { v.taxStat = A(rd(n.tax.statutory)); n.tax.items.forEach(i => { v["tax_" + i.label.toLowerCase().replace(/[^a-z]+/g, "_")] = A(rd(i.value)); }); }
      const y5 = five(f), tot = key => y5.reduce((a, x) => a + x[key], 0);
      Object.assign(v, {n5: y5.length, ni5: L(rd(tot("net_income"))), cfo5: L(rd(tot("cfo"))), fcf5: L(rd(tot("cfo")) - rd(tot("cfo") - tot("fcf"))), ni5Abs: A(rd(tot("net_income"))), cfo5Abs: A(rd(tot("cfo"))), fcf5Abs: A(rd(tot("cfo")) - rd(tot("cfo") - tot("fcf"))),
        cfoPer1: tot("net_income") > 0 ? "$" + (tot("cfo") / tot("net_income")).toFixed(2) : ""});
      v.fcf = L(rd(r.cfo) - rd(nz(r.capex))); v.fcfAbs = A(rd(r.cfo) - rd(nz(r.capex)));
      earnDefs.forEach(([name, , fn]) => { const x = fn(r); if (x != null) v["e_" + name.split(" ")[0].toLowerCase()] = L(rd(x)); });
      if (n.segments && r.revenue > 0) {
        const rows = [...n.segments.rows].sort((a, c) => c.value - a.value);
        rows.slice(0, 2).forEach((s, i) => { v[`seg${i + 1}`] = L(rd(s.value)); v[`seg${i + 1}Pct`] = Math.round(100 * s.value / r.revenue); v[`seg${i + 1}Gr`] = s.prior ? fmt.pct(Math.abs(s.value / s.prior - 1), 0) : ""; });
      }
      ["bs", "is", "cf"].forEach(w => ((WHY[w] || {})[t] || []).forEach((fn, i) => { v[w + i] = fn(r, p); }));
    });
  }

  /* ---------- a pinned figure that follows the scroll: plan[i] = [company, state] for text step i ---------- */
  function fig(id, ctx, plan, draw, opts = {}) {
    const root = document.getElementById("sc-" + id), card = document.getElementById("f-" + id);
    card.querySelector(".fig-src").textContent = ctx.src;
    const nameEl = card.querySelector(".fig-q b"), note = card.querySelector(".fig-note"), top = Math.max(...plan.map(p => p[1]));
    let cur = {t: plan[0][0], k: plan[0][1]};
    const render = (t, k) => {
      cur = {t, k}; use(t); card.style.setProperty("--firm", ctx.colorOf(t));
      if (nameEl) nameEl.textContent = ctx.data.firms[t].name;
      draw(t, k, {card, note}); use(t); mark(t);
    };
    const mark = Book.switcher(card.querySelector(".switch"), ctx.FEATURED, ctx.data.firms, ctx.COLOR, t => render(t, opts.keepStep ? cur.k : top));
    Book.scrolly(root, i => render(plan[i][0], plan[i][1]));
  }
  // A figure in the text column with company buttons but no scroll steps.
  function still(id, ctx, draw) {
    const card = document.getElementById("f-" + id), nameEl = card.querySelector(".fig-q b"), note = card.querySelector(".fig-note");
    const src = card.querySelector(".fig-src"); if (src) src.textContent = ctx.src;
    const render = t => { use(t); card.style.setProperty("--firm", ctx.colorOf(t)); if (nameEl) nameEl.textContent = ctx.data.firms[t].name; draw(t, {card, note}); use(t); mark(t); };
    const mark = Book.switcher(card.querySelector(".switch"), ctx.FEATURED, ctx.data.firms, ctx.COLOR, render);
    render(ctx.FEATURED[0]);
  }

  function figures(ctx) {
    const {data, year} = ctx;

    /* ---------- 1.3: the filing calendar ---------- */
    fig("cal", ctx, [["AAPL", 0], ["AAPL", 1], ["AAPL", 2], ["AAPL", 3], ["AAPL", 4], ["DUK", 4]], (t, k, {card, note}) => {
      const svg = card.querySelector("svg"), n = CF.note(t), f = n.filings || [], r = data.firms[t].years[0];
      svg.textContent = "";
      if (!n.fy_start || !f.length) { note.textContent = "Filing dates for this company could not be read."; return; }
      const x0 = 16, x1 = 744, ay = 172;
      const meets = f.filter(q => q.form === "DEF 14A" && q.meeting);
      const t0 = D(n.fy_start), t1 = new Date(Math.max(...f.map(x => +D(x.filed) + 55 * DAY), ...meets.map(q => +D(q.meeting) + 30 * DAY)));
      const x = d => x0 + (d - t0) / (t1 - t0) * (x1 - x0);
      el("rect", {x: x(t0), y: ay - 8, width: x(D(n.fy_end)) - x(t0), height: 16, rx: 3, fill: "var(--firm)", opacity: 0.22}, svg);
      el("line", {x1: x0, x2: x1, y1: ay, y2: ay, stroke: INK, "stroke-width": 1.5}, svg);
      el("text", {x: x(t0), y: 230, "font-size": 14.5, "font-weight": 700, fill: INK, text: `Fiscal year ${r.fy}: ${new Date(+t0 + DAY).toLocaleDateString("en-US", {month: "short", day: "numeric"})} to ${md(n.fy_end)}`}, svg);
      for (let d = new Date(t0.getFullYear(), t0.getMonth() + 1, 1, 12); d < t1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12)) {
        el("line", {x1: x(d), x2: x(d), y1: ay, y2: ay + 6, stroke: INK2}, svg);
        el("text", {x: x(d) + 3, y: ay + 20, "font-size": 12.5, fill: INK2, text: d.toLocaleDateString("en-US", {month: "short"})}, svg);
        if (d.getMonth() === 0) el("text", {x: x(d) + 3, y: ay + 35, "font-size": 12.5, "font-weight": 700, fill: INK, text: d.getFullYear()}, svg);
      }
      [...f.filter(q => q.form === "10-Q").map(q => q.period), n.fy_end].forEach((p, i, a) => {
        el("line", {x1: x(D(p)), x2: x(D(p)), y1: ay - 12, y2: ay + 8, stroke: INK, "stroke-dasharray": "3 3"}, svg);
        el("text", {x: x(D(p)) - 4, y: ay - 14, "text-anchor": "end", "font-size": 12.5, fill: INK2, text: i === a.length - 1 ? "Year ends" : `Q${i + 1} ends`}, svg);
      });
      const KIND = {"10-Q": [1, "#2a73b5", 92, "10-Q"], "10-K": [2, "#8c1027", 92, "10-K"], "DEF 14A": [3, "#c98a1b", 36, "Proxy"], "8-K": [4, "#56535c"]};
      meets.forEach(q => {
        const xp = x(D(q.filed)), xm = Math.min(x(D(q.meeting)), x1), g = el("g", {class: "dg", opacity: k >= 3 ? 1 : 0}, svg);
        el("line", {x1: xp + 30, x2: xm, y1: 36, y2: 36, stroke: "#c98a1b", "stroke-width": 2, "stroke-dasharray": "4 3"}, g);
        el("line", {x1: xm, x2: xm, y1: 36, y2: ay, stroke: "#c98a1b", "stroke-width": 2, "stroke-dasharray": "4 3"}, g);
        el("polygon", {points: `${xm},${ay - 7} ${xm + 7},${ay} ${xm},${ay + 7} ${xm - 7},${ay}`, fill: "#c98a1b"}, g);
        el("text", {x: Math.min(xp - 30, 470), y: 14, "font-size": 13, "font-weight": 700, fill: INK,
          text: `Annual meeting ${md(q.meeting)}, ${Math.round((D(q.meeting) - D(q.filed)) / DAY)} days after the proxy`}, g);
      });
      f.forEach(q => {
        const [at, color, top, label] = KIND[q.form] || [], xx = x(D(q.filed));
        if (!at) return;
        const g = el("g", {class: "dg", opacity: k >= at ? 1 : 0}, svg);
        if (q.form === "8-K") { el("line", {x1: xx, x2: xx, y1: 246, y2: 262, stroke: color, "stroke-width": 3.5, "stroke-linecap": "round"}, g); return; }
        el("line", {x1: xx, x2: xx, y1: top + 12, y2: ay, stroke: color, "stroke-width": 2}, g);
        el("circle", {cx: xx, cy: ay, r: 4.5, fill: color}, g);
        el("rect", {x: xx - 30, y: top - 14, width: 60, height: 27, rx: 6, fill: color}, g);
        el("text", {x: xx, y: top + 5, "text-anchor": "middle", fill: "#fff", "font-size": 14.5, "font-weight": 700, text: label}, g);
        if (q.form === "DEF 14A") return;
        const flip = xx > 660, tx = flip ? xx - 7 : xx + 7, anchor = flip ? "end" : "start", halo = "paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round";
        el("text", {x: tx, y: top + 30, "text-anchor": anchor, "font-size": 13, "font-weight": 700, fill: INK, style: halo, text: `Filed ${md(q.filed)}`}, g);
        el("text", {x: tx, y: top + 46, "text-anchor": anchor, "font-size": 12.5, fill: INK2, style: halo, text: `${Math.round((D(q.filed) - D(q.period)) / DAY)} days after`}, g);
      });
      el("text", {class: "dg", x: x0, y: 282, "font-size": 13, fill: INK2, opacity: k >= 4 ? 1 : 0, text: `8-K filings during the period shown: ${f.filter(q => q.form === "8-K").length}`}, svg);
      note.textContent = ["", "10-Q: the quarterly report. Unaudited, and due about 40 days after the quarter ends.",
        "10-K: the annual report, with audited statements. Due about 60 days after the fiscal year ends.",
        "DEF 14A: the proxy statement, sent to shareholders ahead of the annual meeting.",
        "8-K: news that cannot wait for the next report, such as earnings releases, executive changes and deals."][k];
    });

    /* ---------- 1.3: what is in a 10-K ---------- */
    {
      const FOCUS = [null, ["Financial statements", "Notes to the statements"], ["Management's discussion (MD&A)"], ["Business", "Risk factors"]];
      const EXPART = [null, "Notes to the statements", "Management's discussion (MD&A)", "Risk factors"];
      const COLOR = {"Business": "#2a73b5", "Risk factors": "#5b5bd6", "Properties, legal and other": "#a5c9e8", "The company's stock": "#a5c9e8",
        "Management's discussion (MD&A)": "#0e9c8c", "Financial statements": "#8c1027", "Notes to the statements": "#c4566b",
        "Controls": "#c98a1b", "Directors and pay": "#e0a85a", "Exhibits": "#bdb7ae"};
      fig("tenk", ctx, [["AAPL", 0], ["AAPL", 1], ["AAPL", 2], ["AAPL", 3], ["DUK", 1], ["VKTX", 3]], (t, k, {card, note}) => {
        const svg = card.querySelector("svg"), n = CF.note(t), d = n.tenk_parts;
        svg.textContent = "";
        if (!d) { note.textContent = "The sections of this company's 10-K could not be read."; return; }
        const P = d.parts, max = Math.max(...P.map(p => p.words)), h = 36, xb = 262, wb = 330;
        svg.setAttribute("viewBox", `0 0 760 ${P.length * h + 4}`);
        const f = FOCUS[k], tot = P.reduce((a, p) => a + p.words, 0), share = p => Math.round(100 * p.words / tot);
        P.forEach((p, i) => {
          const y = 2 + h * i, stmt = p.label === "Financial statements", hot = stmt || (f && f.includes(p.label)), dim = f && !hot, w = Math.max(3, wb * p.words / max);
          if (stmt) el("rect", {x: 0, y, width: 760, height: h, rx: 6, fill: "#8c1027", opacity: 0.1}, svg);
          const g = el("g", {class: "dg", opacity: dim ? 0.3 : 1}, svg);
          el("text", {x: 8, y: y + h / 2 + 5, "font-size": 15.5, "font-weight": hot ? 700 : 400, fill: stmt ? "#8c1027" : INK, text: p.label}, g);
          el("rect", {class: "growx", x: xb, y: y + 7, width: w, height: h - 14, rx: 4, fill: COLOR[p.label] || "#bdb7ae"}, g);
          el("text", {x: xb + w + 8, y: y + h / 2 + 5, "font-size": 14, "font-weight": hot ? 700 : 400, fill: hot ? INK : INK2,
            text: `${p.words.toLocaleString("en-US")} words · ${share(p) < 1 ? "under 1" : share(p)}%`}, g);
        });
        const ex = (n.tenk_examples || []).find(e => e.part === EXPART[k]);
        note.innerHTML = "";
        if (ex) { el("b", {text: `One passage worth reading in ${data.firms[t].name}'s ${ex.part.toLowerCase().replace(" (md&a)", "")}: `}, note); note.appendChild(document.createTextNode(ex.summary)); }
        else note.textContent = `${data.firms[t].name}'s 10-K for fiscal ${data.firms[t].years[0].fy} has about ${thousands(tot)} words in its numbered parts. Each bar is one part, in the order it appears.`;
      });
    }
    document.querySelectorAll("a[data-filing]").forEach(a => { const n = CF.note(a.dataset.filing); if (n.filing) a.href = n.filing; });

    /* ---------- 1.4: the balance sheet as two columns ---------- */
    fig("blocks", ctx, [["AAPL", 0], ["AAPL", 1], ["AAPL", 2], ["DUK", 2], ["VKTX", 2]], (t, k, {card, note}) => {
      const svg = card.querySelector("svg"), r = data.firms[t].years[0], A = r.total_assets, Lb = r.total_liabilities, E = A - Lb;
      const {assets, claims} = stacks(r), top = 40, bot = 412, colW = 262, xA = 8, xC = 350, keep = new Set();
      const dA = rd(A), dE = rd(E), dL = dA - dE;
      const dAs = assets.map(x => rd(x[1])); dAs[4] = dA - dAs.slice(0, 4).reduce((a, c) => a + c, 0);
      const dCl = [rd(claims[0][1]), rd(claims[1][1]), 0, Math.max(dE, 0)]; dCl[2] = dL - dCl[0] - dCl[1];
      const pA = shares(assets, A), pC = shares(claims, A);
      const stack = (items, x, prefix, visible, disp, pcs) => {
        let yy = top; const hs = fitHeights(items, Math.max(A, Lb), bot - top, 26);
        items.forEach(([name, v, color, isEq], i) => {
          const key = prefix + i, y0 = yy, h = hs[i]; yy += h;
          const vis = visible(isEq) && v > 0 ? 1 : 0, tf = LIGHT.includes(color) ? INK : "#fff", show = vis && h >= 26 ? 1 : 0, ty = h > 34 ? y0 + 21 : y0 + h / 2 + 5.5;
          set(keyed(svg, key, "rect", {class: "anim", x, y: y0, width: colW, height: 0, rx: 3, stroke: "#fff", "stroke-width": 2}), {y: y0, height: h, fill: color, opacity: vis});
          set(keyed(svg, key + "t", "text", {class: "anim", "font-size": 14.5}), {x: x + 11, y: ty, text: {"Cash and investments": "Cash, investments", "Property and equipment": "Property, equipment"}[name] || name, opacity: show, fill: tf});
          set(keyed(svg, key + "v", "text", {class: "anim", "font-size": 14.5, "font-weight": 700, "text-anchor": "end"}), {x: x + colW - 11, y: ty, text: `${fmt.bn(disp[i])}  ${pcs[i]}%`, opacity: show, fill: tf});
        });
      };
      stack(assets, xA, "a", () => true, dAs, pA);
      stack(claims, xC, "c", isEq => isEq ? k >= 2 : k >= 1, dCl, pC);
      set(keyed(svg, "ha", "text", {"font-size": 16, "font-weight": 700, fill: INK}), {x: xA, y: 24, text: `Assets ${fmt.bn(dA)}: what it owns`});
      set(keyed(svg, "hc", "text", {class: "anim", "font-size": 16, "font-weight": 700, fill: INK}), {x: xC, y: 24, text: k >= 2 ? `Claims ${fmt.bn(dA)}: who funded it` : "Claims: who funded it", opacity: k >= 1 ? 1 : 0});
      set(keyed(svg, "eqs", "text", {class: "anim", "text-anchor": "middle", "font-size": 34, "font-weight": 800, fill: INK}), {x: (xA + colW + xC) / 2, y: 236, text: "=", opacity: k >= 2 ? 1 : 0});
      note.innerHTML = k < 1 ? `Assets are listed with the easiest to turn into cash at the top.` : k < 2 ? `Liabilities of <b>${fmt.bn(dL)}</b>: what ${data.firms[t].name} owes to suppliers, lenders and others.`
        : E < 0 ? "<b>Equity is negative.</b> Liabilities exceed the recorded value of assets, usually after years of large buybacks."
        : `Lenders, suppliers and other creditors have funded <b>${pC[0] + pC[1] + pC[2]}%</b> of ${data.firms[t].name}'s recorded assets; owners have funded <b>${pC[3]}%</b>.`;
    });

    /* ---------- 1.4: book equity against market value ---------- */
    {
      const host = document.getElementById("f-mkt");
      ctx.FEATURED.forEach(t => {
        use(t);
        const m = market(t, data), name = data.firms[t].name, row = el("div", {class: "mk-row", style: `--c:${ctx.colorOf(t)}`}, host);
        el("div", {class: "mk-name", html: `${name}<small>${m.x ? times(m.x) + " times book" : ""}</small>`}, row);
        const bars = el("div", {class: "mk-bars"}, row);
        [["Equity on the balance sheet", m.E, "book"], [`Market value of shares, ${fmt.shortDate(m.asOf)}`, m.M, "mkt"]].forEach(([lab, v, cls]) => {
          const line = el("div", {class: "mk-line " + cls}, bars);
          el("span", {class: "mk-lab", text: lab}, line);
          const track = el("div", {class: "mk-track"}, line);
          el("i", {style: `--w:${Math.max(0.6, 100 * v / Math.max(m.M, m.E))}%`}, track);
          el("b", {text: big(v)}, track);
        });
      });
    }

    /* ---------- statement walk-throughs: the standard table, one part highlighted per step ---------- */
    const walk = (id, which, parts) => fig(id, ctx, parts.map((_, i) => ["AAPL", i]), (t, k, {card, note}) => {
      const host = card.querySelector(".tablehost");
      if (host.dataset.t !== t) { host.replaceChildren(CF.stmtTable(t, which, 2)); host.dataset.t = t; }
      CF.highlight(host.firstChild, parts[k]);
      // keep the highlighted rows in view when the table is taller than its frame
      const hl = [...host.querySelectorAll("tr.hl")];
      if (hl.length) {
        const hb = host.getBoundingClientRect(), a = hl[0].getBoundingClientRect().top - hb.top + host.scrollTop, z = hl[hl.length - 1].getBoundingClientRect().bottom - hb.top + host.scrollTop;
        host.scrollTo({top: Math.max(0, (a + z) / 2 - host.clientHeight / 2), behavior: "smooth"});
      }
      const w = ((WHY[which] || {})[t] || [])[k];
      note.textContent = w && t !== "AAPL" ? w(data.firms[t].years[0], data.firms[t].years[1]) : "";
    }, {keepStep: true});
    walk("bswalk", "bs", [["cash", "short_term_investments", "receivables", "inventory", "other_ca", "current_assets"],
      ["ppe_net", "long_term_investments", "goodwill_intangibles", "lease_assets", "other_lta", "other_assets"],
      ["accounts_payable", "short_term_debt", "other_cl", "current_liabilities"], ["short_term_debt", "long_term_debt"], ["equity", "total_claims", "total_assets"]]);
    walk("iswalk", "is", [["cost_of_revenue", "gross_profit"], ["rnd", "sga", "other_opex", "all_costs", "operating_income"], ["nonop", "pretax_income"], ["income_tax", "nci"], ["net_income", "eps_diluted"]]);
    walk("cfwalk", "cf", [["net_income", "depreciation", "stock_comp", "other_cfo", "cfo"], ["capex", "other_cfi", "cfi"], ["dividends", "buybacks", "other_cff", "cff"]]);

    /* ---------- 1.5: one sale followed through three dates ---------- */
    {
      const svg = document.querySelector("#f-accrual svg"), X = [196, 400, 596], bw = 150;
      const g = k => el("g", {class: "dg", "data-from": k}, svg);
      const text = (parent, x, y, str, a = {}) => el("text", {x, y, "text-anchor": "middle", "font-size": 14.5, fill: INK, text: str, ...a}, parent);
      const box = (parent, i, y, h, a = {}) => el("rect", {x: X[i] - bw / 2, y, width: bw, height: h, rx: 8, fill: "#fff", stroke: "#d9d3c8", "stroke-width": 1.5, ...a}, parent);
      const rowLabel = (parent, y, a, c) => { el("text", {x: 0, y, "font-size": 15, "font-weight": 700, fill: INK, text: a}, parent); if (c) el("text", {x: 0, y: y + 18, "font-size": 15, "font-weight": 700, fill: INK, text: c}, parent); };
      const base = g(0);
      el("line", {x1: 110, x2: 680, y1: 32, y2: 32, stroke: INK2, "stroke-width": 1.5}, base);
      [["March", "The firm pays its supplier", "$60 for the goods"], ["April", "The firm delivers the goods", "and bills the customer $100"], ["June", "The customer pays", "the firm the $100"]].forEach(([m, a, c], i) => {
        el("circle", {cx: X[i], cy: 32, r: 7, fill: "#8c1027"}, base);
        text(base, X[i], 17, m, {"font-weight": 700, "font-size": 16}); text(base, X[i], 58, a, {"font-size": 13.5}); text(base, X[i], 75, c, {"font-size": 13.5});
      });
      rowLabel(base, 132, "Cash");
      [["\u2212$60", "#b3203a"], ["no cash moves", INK2], ["+$100", "#11845b"]].forEach(([v, c], i) => {
        box(base, i, 104, 46, i === 1 ? {"stroke-dasharray": "4 4", fill: "none"} : {});
        text(base, X[i], i === 1 ? 132 : 135, v, i === 1 ? {fill: c} : {"font-size": 22, "font-weight": 800, fill: c});
      });
      const is1 = g(1), is2 = g(2);
      rowLabel(is1, 200, "Income", "statement");
      el("rect", {x: X[1] - 96, y: 172, width: 192, height: 104, rx: 8, fill: "#fff", stroke: "#2a73b5", "stroke-width": 2.5}, is1);
      el("text", {x: X[1] - 84, y: 198, "font-size": 14.5, fill: INK, text: "Sales"}, is1);
      el("text", {x: X[1] + 84, y: 198, "font-size": 16, "font-weight": 700, "text-anchor": "end", fill: INK, text: "$100"}, is1);
      [0, 2].forEach(i => { box(is1, i, 172, 104, {"stroke-dasharray": "4 4", fill: "none"}); text(is1, X[i], 229, "nothing recorded", {fill: INK2}); });
      el("text", {x: X[1] - 84, y: 223, "font-size": 14.5, fill: INK, text: "Cost of goods sold"}, is2);
      el("text", {x: X[1] + 84, y: 223, "font-size": 16, "font-weight": 700, "text-anchor": "end", fill: INK, text: "\u2212$60"}, is2);
      el("line", {x1: X[1] - 84, x2: X[1] + 84, y1: 234, y2: 234, stroke: INK}, is2);
      el("text", {x: X[1] - 84, y: 258, "font-size": 14.5, "font-weight": 700, fill: INK, text: "Profit"}, is2);
      el("text", {x: X[1] + 84, y: 258, "font-size": 17, "font-weight": 800, "text-anchor": "end", fill: "#2a73b5", text: "$40"}, is2);
      const bs = g(3);
      [[0, 1, "Inventory", "$60", "#2f9274", 300, "paid for, not yet sold"], [1, 2, "Receivable", "$100", "#5b5bd6", 342, "sold, not yet collected"]].forEach(([a, c, name, amt, color, y, why], r) => {
        rowLabel(bs, y + 21, name);
        el("rect", {class: "growx", x: X[a] + 5, y, width: X[c] - X[a] - 10, height: 32, rx: 8, fill: color}, bs);
        text(bs, (X[a] + X[c]) / 2, y + 22, amt, {fill: "#fff", "font-weight": 700, "font-size": 16});
        el("text", r ? {x: X[a] - 6, "text-anchor": "end", y: y + 21, "font-size": 13.5, fill: INK2, text: why} : {x: X[c] + 6, y: y + 21, "font-size": 13.5, fill: INK2, text: why}, bs);
      });
      Book.scrolly(document.getElementById("sc-accrual"), k => svg.querySelectorAll("g.dg").forEach(x => x.style.opacity = +x.dataset.from <= k ? 1 : 0));
    }

    /* ---------- 1.5: from sales down to net income ---------- */
    fig("fall", ctx, [["AAPL", 1], ["AAPL", 2], ["AAPL", 3], ["AAPL", 4], ["AAPL", 99], ["DUK", 99], ["VKTX", 99]], (t, k, {card, note}) => {
      const r = data.firms[t].years[0], rows = CF.stmtRows(r, "is"), get = key => rows.find(x => x.key === key);
      const steps = [{label: "Revenue", from: 0, to: r.revenue, kind: "total"}];
      let level = r.revenue;
      const take = (label, v) => { if (v == null || v === 0) return; steps.push({label, from: level, to: level + v, kind: v < 0 ? "down" : "up"}); level += v; };
      take("Cost of goods sold", get("cost_of_revenue")?.value);
      take(get("cost_of_revenue") ? "Operating expenses" : "Operating costs", rows.filter(x => x.group === "opex").reduce((a, x) => a + x.value, 0));
      take("Interest and other", get("nonop")?.value);
      take("Taxes", get("income_tax")?.value);
      take(r.minority_income != null ? "Outside owners' share" : t === "AMZN" ? "Part-owned companies" : "Other items after tax", get("nci")?.value);
      steps.push({label: "Net income", from: 0, to: r.net_income, kind: "final"});
      const shown = Math.min(k, steps.length);
      CF.waterfall(card.querySelector("svg"), steps, shown);
      const name = data.firms[t].name;
      note.innerHTML = shown < steps.length ? "Each bar takes one group of costs off what is left."
        : r.revenue > 0 ? `<b>${fmt.pct(r.net_income / r.revenue)}</b> of ${name}'s fiscal ${r.fy} revenue was left as net income.`
        : `${name} has no sales yet, so every dollar of cost adds to the loss of <b>${fmt.bn(-r.net_income)}</b>.`;
    });

    /* ---------- 1.5: sales by product or business ---------- */
    {
      const PLAIN = {"Service": "Services", "Server Products And Cloud Services": "Server products and cloud (Azure)", "Microsoft Three Six Five Commercial Products And Cloud Services": "Microsoft 365 for business",
        "Microsoft Three Six Five Consumer Products and Cloud Services": "Microsoft 365 for consumers", "XBOX": "Xbox", "Linked In Corporation": "LinkedIn",
        "Dynamics Products And Cloud Services": "Dynamics business software", "Other Products And Services": "Other", "Other|COST": "Gas, pharmacy and other", "Membership": "Membership fees",
        "Product": "Merchandise", "Product and Service, Other": "Credit card and other revenue", "Automotive Sales": "Car sales", "Energy Generation And Storage Sales": "Batteries and solar",
        "Automotive Regulatory Credits": "Emission credits", "Automotive Leasing": "Car leasing", "Energy Generation And Storage Leasing": "Battery and solar leasing",
        "Passenger, Air Traffic": "Passenger tickets", "Product And Service, Other, Refinery": "Fuel its refinery sells to others", "Passenger, Loyalty Travel Awards": "Tickets bought with miles",
        "Product And Service, Other, Loyalty Program": "Miles program: brand use and other", "Passenger, Travel Related Services": "Bag, seat and other fees", "Product And Service, Other, Miscellaneous": "Other",
        "Product And Service, Other, Ancillary Businesses": "Maintenance and other services", "Cargo and Freight": "Cargo", "Electric Utilities and Infrastructure": "Electric utilities",
        "Gas Utilities and Infrastructure": "Gas utilities", "Other Product, Total": "Other", "Other Products Or Services": "Other", "Copper In Concentrates": "Copper in concentrate"};
      const REST = {WMT: "Membership fees and other income", DUK: "Other businesses, net of sales between segments"};
      const HUES = ["#5b5bd6", "#0e9c8c", "#e07a1a", "#2a73b5", "#b3203a", "#c98a1b", "#7a5bd6", "#56535c"];
      still("seg", ctx, (t, {card, note}) => {
        const host = card.querySelector(".hb"), seg = CF.note(t).segments, f = data.firms[t], r = f.years[0];
        host.textContent = "";
        if (!seg) { note.textContent = !(r.revenue > 0) ? `${f.name} has no sales to break apart. Its 10-K instead describes each drug it is developing and how far along the trials are.` : `The breakdown for ${f.name} could not be read from its filing.`; return; }
        const plain = l => PLAIN[`${l}|${t}`] || PLAIN[l] || l.replace(/ (And|In|Or|Of) /g, m => m.toLowerCase());
        const rows = [...seg.rows].map(x => ({...x, label: plain(x.label)})).sort((a, c) => (a.label === "Other") - (c.label === "Other") || c.value - a.value);
        const sum = rows.reduce((a, x) => a + x.value, 0);
        if (r.revenue - sum > r.revenue * 0.005) rows.push({label: REST[t] || "Other sales not in these lines", value: r.revenue - sum, prior: null});
        const top = rows.length > 8 ? rows.slice(0, 7) : rows, rest = rows.slice(top.length);
        if (rest.length) top.push({label: "All other lines", value: rest.reduce((a, x) => a + x.value, 0), prior: rest.every(x => x.prior != null) ? rest.reduce((a, x) => a + x.prior, 0) : null});
        const max = Math.max(...top.map(x => x.value));
        top.forEach((x, i) => {
          const row = el("div", {class: "hb-row"}, host), gr = x.prior ? x.value / x.prior - 1 : null;
          el("div", {class: "hb-name", text: x.label}, row);
          const track = el("div", {class: "hb-track"}, row);
          el("i", {style: `--w:${Math.max(0.5, 78 * x.value / max)}%;background:${HUES[i % HUES.length]}`}, track);
          el("b", {text: fmt.bn(x.value)}, track);
          el("div", {class: "hb-gr " + (gr == null || Math.abs(gr) < 0.005 ? "" : gr >= 0 ? "up" : "dn"), text: gr == null ? "" : Math.abs(gr) < 0.005 ? "flat" : `${gr >= 0 ? "▲" : "▼"} ${fmt.pct(Math.abs(gr), 0)}`}, row);
        });
        note.textContent = `${f.name}'s fiscal ${r.fy} revenue of ${fmt.bn(r.revenue)} by ${seg.basis}, with the change from the year before. From the notes to the financial statements.`;
      });
    }

    /* ---------- 1.5: tax expense against the 21% rate ---------- */
    {
      const host = document.getElementById("f-tax");
      ctx.FEATURED.forEach(t => {
        use(t);
        const r = data.firms[t].years[0], pre = r.pretax_income ?? (r.net_income + nz(r.income_tax)), rate = pre > 0 ? nz(r.income_tax) / pre : 0;
        const row = el("div", {class: "tx-row", style: `--c:${ctx.colorOf(t)}`}, host);
        el("div", {class: "tx-name", html: `${data.firms[t].name}<small>${pre > 0 ? "pre-tax income " + fmt.bn(pre) : "pre-tax loss " + fmt.bn(-pre)}</small>`}, row);
        const track = el("div", {class: "tx-track"}, row);
        el("i", {style: `--w:${rate / 0.30 * 100}%`}, track);
        el("b", {style: `--w:${rate / 0.30 * 100}%`, text: pre > 0 ? fmt.pct(rate) : "no tax"}, track);
        el("span", {class: "tx-law", html: "21%<small>U.S. rate</small>"}, track);
      });
    }

    /* ---------- 1.6: a growing business that runs out of cash ---------- */
    {
      const card = document.getElementById("f-sim"), svg = card.querySelector("svg"), big2 = card.querySelector(".sim-big"), lab = card.querySelector(".sim-lab"), how = card.querySelector(".fig-note");
      const st = {g: 8, inv: 2, lag: 2, m: 20, k: 24}, W = 620, H = 380, m = {l: 62, r: 64, t: 22, b: 44}, N = 24;
      let timer = null, P = [], C = [];
      const clip = el("rect", {x: 0, y: 0, width: W, height: H, style: "transition: width 0.2s linear"}, el("clipPath", {id: "sim-clip"}, el("defs", {}, svg)));
      const lines = el("g", {"clip-path": "url(#sim-clip)"});
      const x = scale(0, N, m.l, W - m.r);
      const mm = v => `${v < -4 ? "\u2212" : ""}$${(Math.abs(v) / 1000).toFixed(2)}M`, months = n => n === 1 ? "1 month" : `${n} months`;
      const compute = () => {
        const sales = j => j < 0 ? 0 : 100 * Math.pow(1 + st.g / 100, j);
        let cp = 0, cc = 0; P = [0]; C = [0];
        for (let t = 0; t < N; t++) { cp += st.m / 100 * sales(t - st.inv); cc += sales(t - st.inv - st.lag) - (1 - st.m / 100) * sales(t); P.push(cp); C.push(cc); }
      };
      const draw = () => {
        compute();
        const ticks = niceTicks(Math.min(...C, 0), Math.max(...P, ...C), 5), y = scale(ticks[0], ticks[ticks.length - 1], H - m.b, m.t);
        const g = keyed(svg, "grid", "g"), keep = new Set();
        ticks.forEach(t => { keep.add("l" + t); keep.add("t" + t);
          set(keyed(g, "l" + t, "line", {class: "grid"}), {x1: m.l, x2: W - m.r, y1: y(t), y2: y(t)});
          set(keyed(g, "t" + t, "text", {class: "axis", "text-anchor": "end"}), {x: m.l - 6, y: y(t) + 4, text: mm(t)}); });
        prune(g, keep);
        [["sale", st.inv, "First sale", 0], ["paid", st.inv + st.lag, "First customer payment", 1]].forEach(([id, at, name, row]) => {
          const on = id === "sale" || st.lag > 0;
          set(keyed(svg, "m" + id, "line", {class: "anim", stroke: INK2, "stroke-dasharray": "2 4"}), {x1: x(at), x2: x(at), y1: m.t + 4 + row * 16, y2: H - m.b, opacity: on ? 0.8 : 0});
          set(keyed(svg, "mt" + id, "text", {class: "axis"}), {x: x(at) + 5, y: m.t + 12 + row * 16, text: on ? (st.lag > 0 ? name : "First sale, paid at once") : ""});
        });
        [0, 6, 12, 18, 24].forEach(t => set(keyed(svg, "x" + t, "text", {class: "axis", "text-anchor": "middle"}), {x: x(t), y: H - m.b + 18, text: t}));
        set(keyed(svg, "xl", "text", {class: "axis", "text-anchor": "middle"}), {x: (m.l + W - m.r) / 2, y: H - 6, text: "Months since the business first paid a supplier"});
        set(keyed(svg, "yl", "text", {class: "axis"}), {x: 0, y: 12, text: "Running total, $ millions"});
        set(keyed(svg, "zero", "line", {stroke: INK}), {x1: m.l, x2: W - m.r, y1: y(0), y2: y(0)});
        if (!lines.parentNode) svg.appendChild(lines);
        const path = a => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
        set(keyed(lines, "area", "path", {class: "anim", fill: "#b3203a", opacity: 0.14}), {d: path(C.map(v => Math.min(v, 0))) + `L${x(N)},${y(0)}L${x(0)},${y(0)}Z`});
        set(keyed(lines, "p", "path", {class: "anim", fill: "none", stroke: "#2a73b5", "stroke-width": 3.5}), {d: path(P)});
        set(keyed(lines, "c", "path", {class: "anim", fill: "none", stroke: "#b3203a", "stroke-width": 3.5}), {d: path(C)});
        const k = st.k, yp = y(P[k]), yc0 = y(C[k]), yc = Math.abs(yc0 - yp) < 17 ? yp + 17 : yc0, ls = {style: "transition: x 0.2s linear, y 0.2s linear"};
        set(keyed(svg, "pl", "text", {class: "val", fill: "#2a73b5", ...ls}), {x: x(k) + 8, y: yp + 5, text: "Profit"});
        set(keyed(svg, "cl", "text", {class: "val", fill: "#b3203a", ...ls}), {x: x(k) + 8, y: yc + 5, text: "Cash"});
        clip.setAttribute("width", x(k) + 2);
        const low = Math.min(...C), when = C.indexOf(low);
        if (timer != null) { big2.textContent = mm(C[k]); lab.textContent = `cash after ${months(k)}. Profit earned so far: ${mm(P[k])}`; }
        else { big2.textContent = low < -4 ? mm(low) : "$0.00M";
          lab.textContent = low < -4 ? `the most the business is short of cash, after ${months(when)}. Profit earned by then: ${mm(P[when])}` : "cash never falls below zero with these settings"; }
        how.textContent = `A made-up business. Sales start at $100,000 a month and grow ${st.g}% a month. Goods cost ${100 - st.m}% of their selling price`
          + (st.inv ? `, and the business pays suppliers ${months(st.inv)} before the goods sell. ` : `, and the business pays suppliers in the month the goods sell. `)
          + (st.lag ? `Customers pay ${months(st.lag)} after the sale. ` : `Customers pay at once. `) + `There are no other costs, and it starts with no cash.`;
      };
      const ctl = card.querySelector(".sim-ctl"), btn = el("button", {class: "sim-play", type: "button", text: "▶ Play month by month"}, ctl);
      const stop = () => { clearInterval(timer); timer = null; btn.textContent = "▶ Play month by month"; };
      const play = () => { stop(); st.k = 0; btn.textContent = "■ Stop"; timer = setInterval(() => { st.k++; if (st.k >= N) { st.k = N; stop(); } draw(); }, 200); draw(); };
      btn.addEventListener("click", () => { if (timer) { stop(); st.k = N; draw(); } else play(); });
      const inputs = {};
      [["g", "Monthly sales growth", 0, 15, 1, v => v + "%"], ["inv", "Months of inventory", 0, 4, 1, String], ["lag", "Months to collect", 0, 6, 1, String], ["m", "Profit margin", 5, 40, 5, v => v + "%"]].forEach(([key, name, lo, hi, step, f]) => {
        const wrap = el("label", {}, ctl); el("span", {text: name}, wrap);
        const inp = el("input", {type: "range", min: lo, max: hi, step, value: st[key]}, wrap), out = el("output", {text: f(st[key])}, wrap);
        inp.addEventListener("input", () => { st[key] = +inp.value; out.textContent = f(st[key]); if (!timer) st.k = N; draw(); });
        inputs[key] = v => { st[key] = v; inp.value = v; out.textContent = f(v); };
      });
      const presets = [{g: 8, inv: 2, lag: 2, m: 20}, {g: 0, inv: 2, lag: 2, m: 20}, {g: 15, inv: 2, lag: 2, m: 20}, {g: 15, inv: 0, lag: 0, m: 20}];
      let first = true;
      Book.scrolly(document.getElementById("sc-sim"), i => {
        Object.entries(presets[i]).forEach(([key, v]) => inputs[key](v));
        if (first && i === 0) { first = false; st.k = N; stop(); draw(); } else play();
      });
    }

    /* ---------- 1.6: profit and cash over five years ---------- */
    {
      const series = [["net_income", "Net income", "#2a73b5"], ["cfo", "Cash from operations", "#b3203a"], ["fcf", "Free cash flow", "#c98a1b"]];
      fig("pc", ctx, [["AAPL", 1], ["AAPL", 2], ["AAPL", 3], ["DUK", 3], ["VKTX", 3]], (t, k, {card, note}) => {
        const svg = card.querySelector("svg"), W = 620, H = 380, m = {l: 50, r: 8, t: 58, b: 34}, f = data.firms[t], yrs = five(f);
        const all = yrs.flatMap(r => [r.net_income, r.cfo, r.fcf]), ticks = niceTicks(Math.min(0, ...all), Math.max(0, ...all), 5);
        const y = scale(ticks[0], ticks[ticks.length - 1], H - m.b, m.t), band = (W - m.l - m.r) / yrs.length, bw = band * 0.26;
        series.forEach(([key, name, color], i) => {
          set(keyed(svg, "lg" + i, "rect", {class: "anim", width: 13, height: 13, rx: 3, fill: color}), {x: m.l + i * 180, y: 6, opacity: i < k ? 1 : 0.2});
          set(keyed(svg, "lt" + i, "text", {class: "lab anim"}), {x: m.l + i * 180 + 19, y: 17, text: name, opacity: i < k ? 1 : 0.3});
        });
        const g = keyed(svg, "grid", "g"), keep = new Set();
        ticks.forEach(tk => { keep.add("l" + tk); keep.add("t" + tk);
          set(keyed(g, "l" + tk, "line", {class: "grid"}), {x1: m.l, x2: W - m.r, y1: y(tk), y2: y(tk)});
          set(keyed(g, "t" + tk, "text", {class: "axis", "text-anchor": "end"}), {x: m.l - 6, y: y(tk) + 4, text: fmt.tick(tk)}); });
        prune(g, keep);
        set(keyed(svg, "unit", "text", {class: "axis"}), {x: 0, y: 37, text: fmt.unit()});
        const bars = keyed(svg, "bars", "g"), kb = new Set();
        yrs.forEach((r, i) => {
          series.forEach(([key, , color], j) => {
            const id = `b${i}_${j}`; kb.add(id);
            const xx = m.l + i * band + band * 0.08 + j * (bw + 2), v = j < k ? r[key] : 0;
            set(keyed(bars, id, "rect", {class: "anim", x: xx, y: y(0), width: bw, height: 0, rx: 2, fill: color}), {x: xx, y: Math.min(y(0), y(v)), width: bw, height: Math.abs(y(v) - y(0))});
          });
          kb.add("x" + i);
          set(keyed(bars, "x" + i, "text", {class: "axis", "text-anchor": "middle"}), {x: m.l + i * band + band / 2, y: H - m.b + 19, text: "FY " + r.fy});
        });
        prune(bars, kb);
        set(keyed(svg, "zero", "line", {stroke: INK}), {x1: m.l, x2: W - m.r, y1: y(0), y2: y(0)});
        const tot = key => yrs.reduce((a, r) => a + r[key], 0);
        note.innerHTML = k < 3 ? `${f.name}, last ${yrs.length} fiscal years.` : tot("net_income") > 0
          ? `Over ${yrs.length} years ${f.name} reported <b>${fmt.bn(tot("net_income"))}</b> of net income, produced <b>${fmt.bn(tot("cfo"))}</b> of cash from operations, and had <b>${fmt.bn(rd(tot("cfo")) - rd(tot("cfo") - tot("fcf")))}</b> of free cash flow.`
          : `Over ${yrs.length} years ${f.name} reported losses of <b>${fmt.bn(-tot("net_income"))}</b> and its operations used <b>${fmt.bn(-tot("cfo"))}</b> of cash.`;
      });
    }

    /* ---------- 1.7: from last year's cash to this year's ---------- */
    fig("bridge", ctx, [["AAPL", 1], ["AAPL", 2], ["AAPL", 3], ["AAPL", 99], ["DUK", 99], ["VKTX", 99]], (t, k, {card, note}) => {
      const y = year(t), c = y.c, steps = [{label: "Cash, start of year", from: 0, to: c.c0, kind: "total"}];
      let level = c.c0;
      [["Operating", c.o], ["Investing", c.i], ["Financing", c.f], [c.label, c.other]].forEach(([label, v]) => { if (!v) return; steps.push({label, from: level, to: level + v, kind: v < 0 ? "down" : "up"}); level += v; });
      steps.push({label: "Cash, end of year", from: 0, to: c.c1, kind: "final"});
      const shown = Math.min(k, steps.length);
      CF.waterfall(card.querySelector("svg"), steps, shown, {wrap: 10});
      note.innerHTML = shown < steps.length ? `${y.name} began fiscal ${y.r.fy} with <b>${fmt.bn(c.c0)}</b> of cash.`
        : `${y.name}'s cash went from <b>${fmt.bn(c.c0)}</b> to <b>${fmt.bn(c.c1)}</b>. The three sections of the cash flow statement${c.other ? `, together with the item for ${c.label.toLowerCase()},` : ""} account for the whole change.`;
    });

    /* ---------- 1.8: six numbers called earnings ---------- */
    {
      const host = document.querySelector("#f-earn .hb");
      const rows = earnDefs.map(([name, sub, , accent]) => {
        const row = el("div", {class: "hb-row tall" + (accent ? " accent" : "")}, host);
        el("div", {class: "hb-name", html: `${name}<small>${sub}</small>`}, row);
        const track = el("div", {class: "hb-track"}, row);
        return {row, bar: el("i", {}, track), amt: el("b", {}, track)};
      });
      fig("earn", ctx, [["AAPL", 0], ["DUK", 0], ["VKTX", 0]], (t, k, {card, note}) => {
        const f = data.firms[t], r = f.years[0], vals = earnDefs.map(d => d[2](r)), have = vals.filter(v => v != null), max = Math.max(...have.map(Math.abs));
        rows.forEach((o, i) => {
          const v = vals[i];
          o.row.style.opacity = v == null ? 0.4 : 1; o.bar.classList.toggle("neg", v != null && v < 0);
          o.bar.style.setProperty("--w", (v == null || !max ? 0 : Math.abs(v) / max * 74) + "%");
          o.amt.textContent = v == null ? "not reported separately" : fmt.bn(v);
        });
        const pos = have.filter(v => v > 0);
        note.innerHTML = pos.length === have.length && pos.length >= 3 ? `For ${f.name} in fiscal ${r.fy}, the largest of these measures is <b>${fmt.x(Math.max(...pos) / Math.min(...pos), 1)}</b> the smallest.`
          : !pos.length ? `None of these measures is positive for ${f.name} in fiscal ${r.fy}. With no sales, gross profit is zero and every other measure is a loss.`
          : `For ${f.name} in fiscal ${r.fy} the measures range from <b>${fmt.bn(Math.min(...have))}</b> to <b>${fmt.bn(Math.max(...have))}</b>. Striped bars are negative.`;
      });
    }

    /* ---------- 1.8: which statement does each item belong on? ---------- */
    {
      const host = document.getElementById("sorter"), NAMES = ["Balance sheet", "Income statement", "Cash flow statement"];
      const items = [
        ["Sales made to customers this year", {1: "Revenue"}, "Income statement only."],
        ["Goods sitting in the warehouse, not yet sold", {0: "Inventory, an asset"}, "Balance sheet only. The cost reaches the income statement when the goods are sold."],
        ["Salaries of head-office staff", {1: "Operating expense"}, "Income statement. The cash paid is already inside net income on the cash flow statement."],
        ["Money customers still owe for goods delivered", {0: "Receivables, an asset"}, "Balance sheet. The sale is already in revenue even though no cash has arrived."],
        ["Building a new factory", {0: "Property and equipment", 2: "Investing: capital expenditure"}, "Two statements, and not the income statement. The cost reaches it slowly, as depreciation."],
        ["Depreciation on that factory", {0: "Property and equipment, reduced", 1: "Expense, lowers profit", 2: "Operating: added back"}, "An expense with no cash paid this year, so the cash flow statement adds it back. It also lowers property and equipment on the balance sheet."],
        ["Borrowing from a bank", {0: "Debt, a liability", 2: "Financing: cash received"}, "Two statements. Borrowing is not income."],
        ["Dividends paid to shareholders", {0: "Equity, reduced", 2: "Financing: cash paid out"}, "Cash flow statement, and lower equity on the balance sheet. Never an expense on the income statement."]
      ];
      let i = 0, score = 0;
      const count = el("p", {class: "so-count"}, host), item = el("p", {class: "so-item"}, host), opts = el("div", {class: "so-opts"}, host);
      const btns = NAMES.map((n, c) => { const bt = el("button", {type: "button", "data-c": c}, opts); el("span", {text: n}, bt); el("small", {}, bt); bt.addEventListener("click", () => { if (!host.classList.contains("done")) bt.classList.toggle("pick"); }); return bt; });
      const fb = el("p", {class: "so-fb"}, host), go = el("button", {class: "so-go", type: "button"}, host);
      const show = () => {
        host.classList.remove("done"); count.textContent = `Item ${i + 1} of ${items.length}. Choose every statement it appears on.`; item.textContent = items[i][0];
        btns.forEach(bt => { bt.className = ""; bt.querySelector("small").textContent = ""; }); fb.textContent = ""; go.textContent = "Check";
      };
      go.addEventListener("click", () => {
        if (i >= items.length) { i = 0; score = 0; return show(); }
        if (host.classList.contains("done")) { i++; if (i < items.length) return show();
          count.textContent = "Done"; item.textContent = `You placed ${score} of ${items.length} items correctly.`; btns.forEach(bt => { bt.className = ""; bt.querySelector("small").textContent = ""; });
          fb.textContent = "The ones on more than one statement are where the statements connect."; go.textContent = "Start again"; return; }
        const where = items[i][1]; let ok = true;
        btns.forEach((bt, c) => { const right = where[c] != null, picked = bt.classList.contains("pick"); if (right !== picked) ok = false;
          bt.classList.add(right ? "right" : picked ? "wrong" : "off"); bt.querySelector("small").textContent = right ? where[c] : ""; });
        if (ok) score++;
        fb.textContent = (ok ? "Correct. " : "Not quite. ") + items[i][2]; host.classList.add("done"); go.textContent = i === items.length - 1 ? "See your score" : "Next item";
      });
      show();
    }
  }

  return {values, figures};
})();
