/* Technology session 1: figures and the numbers quoted in the text.
   Written from the Topic 1 Friday deck (decks/01-financial-statements-friday.html), without its Capital IQ slides.
   The AI exchanges are quoted in the page as they were captured; every Apple figure in the running text is computed here
   from data/public/statements.json, so the text and the 10-K page shown beside it can be held against each other. */
const Ch01F = (() => {
  // Figures as a 10-K prints them (whole millions with commas), and the same amounts in words.
  function values(data) {
    const {fmt} = CF, ys = data.firms.AAPL.years, r = ys[0];
    const n = v => Math.round(v).toLocaleString("en-US"), m = v => `$${n(v)} million`, b = v => `$${(v / 1000).toFixed(1)} billion`;
    return {AAPL: {
      fy: r.fy, fyEnd: fmt.date(r.fy_end), fyShort: fmt.shortDate(r.fy_end),
      revN: n(r.revenue), rev: m(r.revenue), revB: b(r.revenue), revUSD: n(r.revenue * 1e6),
      niN: n(r.net_income), ni: m(r.net_income), taN: n(r.total_assets), ta: m(r.total_assets),
      rndN: n(r.rnd), rnd1N: n(ys[1].rnd), rnd2N: n(ys[2].rnd),
      fyOld: ys[2].fy, revOldN: n(ys[2].revenue), revOld: m(ys[2].revenue)
    }};
  }

  // A filing page inside a scroll-driven block. Step k shows zone k of data-zones; step 0 shows the whole page.
  function shot(sc) {
    const sh = sc.querySelector(".shot");
    const img = document.createElement("img"); img.src = sh.dataset.img; img.alt = sh.dataset.alt || "";
    const keep = document.createElement("div"); keep.className = "keep"; keep.setAttribute("aria-hidden", "true");
    const kimg = document.createElement("img"); kimg.src = sh.dataset.img; kimg.alt = ""; keep.append(kimg);
    const ring = document.createElement("div"); ring.className = "ring";
    sh.append(img, keep, ring);
    let cur = 0;
    const place = () => FR.place(sh, cur);
    img.addEventListener("load", place); addEventListener("resize", place);
    if (window.ResizeObserver) new ResizeObserver(place).observe(sh);
    Book.scrolly(sc, k => { cur = k; place(); });
  }

  // An exchange inside a scroll-driven block. data-from="k": appears at step k. data-hl="2,3": marked at those steps.
  function chat(sc) {
    const from = [...sc.querySelectorAll(".sticky [data-from]")], hl = [...sc.querySelectorAll(".sticky [data-hl]")];
    Book.scrolly(sc, k => {
      from.forEach(e => e.classList.toggle("show", k >= +e.dataset.from));
      hl.forEach(e => e.classList.toggle("hl", e.dataset.hl.split(",").includes(String(k))));
    });
  }

  function figures() {
    document.querySelectorAll('.scrolly[data-fig="shot"]').forEach(shot);
    document.querySelectorAll('.scrolly[data-fig="chat"]').forEach(chat);
  }
  return {values, figures};
})();
