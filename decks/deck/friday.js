/* Friday session decks. Load after deck.js.
 *
 * A screenshot slide holds <div class="shot" data-img="..." data-w="1568" data-h="726" data-zones='[[x,y,w,h],...]'>.
 * At step 0 the whole screen shows. At step k the picture moves to zone k and a ring marks it; a zone of null
 * shows the whole screen again. Zones are in the screenshot's own pixels.
 * Beside it, <div class="parts fr-steps solo"> holds <div class="part" data-k="k">: the text for each step.
 */
const FR = (() => {
  const shots = [];

  function place(sh, k) {
    const img = sh.querySelector("img"), ring = sh.querySelector(".ring");
    const W = +sh.dataset.w, H = +sh.dataset.h, bw = sh.clientWidth, bh = sh.clientHeight;
    if (!bw || !bh) return;
    const zones = JSON.parse(sh.dataset.zones || "[]"), z = k > 0 ? zones[Math.min(k, zones.length) - 1] : null;
    img.style.width = W + "px"; img.style.height = H + "px";
    const keep = sh.querySelector(".keep"), kimg = keep.querySelector("img");
    kimg.style.width = W + "px"; kimg.style.height = H + "px";
    let s, tx, ty, kw = 0, ktx = null;
    if (!z) {
      s = Math.min(bw / W, bh / H); tx = (bw - W * s) / 2; ty = (bh - H * s) / 2;
      ring.classList.remove("on");
    } else if (z.length > 4) {
      // A narrow box far from its row labels: [x, y, w, h, lx, lw]. The label columns lx..lx+lw stay on the left,
      // as frozen panes do in a spreadsheet, and the box sits right beside them. The columns between are skipped.
      const pad = 26, m = 8, cw = z[5] + z[2], zy = Math.max(0, z[1] - pad), zh = Math.min(H - zy, z[3] + 2 * pad);
      s = Math.min(bw / (cw + 2 * pad), bh / zh, 2.4);
      const x0 = (bw - cw * s) / 2;                      // where the label columns start in the box
      ty = bh / 2 - (zy + zh / 2) * s;
      if (H * s >= bh) ty = Math.min(0, Math.max(bh - H * s, ty)); else ty = (bh - H * s) / 2;
      kw = x0 + z[5] * s; ktx = x0 - z[4] * s; tx = kw - z[0] * s;
      Object.assign(ring.style, {left: x0 - m + "px", top: ty + z[1] * s - m + "px", width: cw * s + 2 * m + "px", height: z[3] * s + 2 * m + "px"});
      ring.classList.add("on");
    } else {
      const pad = 26, zx = Math.max(0, z[0] - pad), zy = Math.max(0, z[1] - pad), zw = Math.min(W - zx, z[2] + 2 * pad), zh = Math.min(H - zy, z[3] + 2 * pad);
      s = Math.min(bw / zw, bh / zh, 2.4);
      // center the zone, but never show past the edge of the screenshot when it is larger than the box
      tx = bw / 2 - (zx + zw / 2) * s; ty = bh / 2 - (zy + zh / 2) * s;
      if (W * s >= bw) tx = Math.min(0, Math.max(bw - W * s, tx)); else tx = (bw - W * s) / 2;
      if (H * s >= bh) ty = Math.min(0, Math.max(bh - H * s, ty)); else ty = (bh - H * s) / 2;
      const m = 8;   // clear space between the highlighted text and the ring, the same on all four sides
      Object.assign(ring.style, {left: tx + z[0] * s - m + "px", top: ty + z[1] * s - m + "px", width: z[2] * s + 2 * m + "px", height: z[3] * s + 2 * m + "px"});
      ring.classList.add("on");
    }
    img.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
    keep.style.width = kw.toFixed(1) + "px"; keep.classList.toggle("on", kw > 0);
    kimg.style.transform = `translate(${(ktx === null ? tx : ktx).toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
  }

  function init() {
    document.querySelectorAll("#deck .slide").forEach(s => {
      const sh = s.querySelector(".shot"), parts = [...s.querySelectorAll(".fr-steps .part")];
      if (sh) {
        const img = document.createElement("img"); img.src = sh.dataset.img; img.alt = sh.dataset.alt || "Screenshot";
        const ring = document.createElement("div"); ring.className = "ring";
        const keep = document.createElement("div"); keep.className = "keep"; keep.setAttribute("aria-hidden", "true");
        const kimg = document.createElement("img"); kimg.src = sh.dataset.img; kimg.alt = ""; keep.append(kimg);
        sh.append(img, keep, ring); shots.push([s, sh]);
        img.addEventListener("load", () => place(sh, +(s.dataset.cur || 0)));
      }
      if (sh || parts.length) Deck.onStep(s, k => {
        if (sh) place(sh, k);
        const solo = s.querySelector(".fr-steps.solo");
        parts.forEach(p => p.classList.toggle("on", solo ? +p.dataset.k === k : +p.dataset.k <= k));
      });
    });
    addEventListener("resize", () => shots.forEach(([s, sh]) => place(sh, +(s.dataset.cur || 0))));
    // the box can change size without the window changing (text beside it wrapping, fonts arriving): place again
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => shots.forEach(([s, sh]) => place(sh, +(s.dataset.cur || 0)))); shots.forEach(([, sh]) => ro.observe(sh)); }
    document.addEventListener("deck:slide", () => shots.forEach(([s, sh]) => place(sh, +(s.dataset.cur || 0))));
  }

  function start(source) {
    document.getElementById("src").textContent = source;
    init();
    Deck.start();
    requestAnimationFrame(() => shots.forEach(([s, sh]) => place(sh, +(s.dataset.cur || 0))));
  }
  return {start, place};
})();
