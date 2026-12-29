// Draws the five charts of the post "CCC wings are dumb" from charts.json, which
// ccc-wings/scripts/blog_charts.py writes. Without it the post shows its PNG charts.
(async () => {
  const answer = await fetch("/ccc-wings/charts.json");
  if (!answer.ok) throw new Error(`charts.json: ${answer.status}`);
  const D = await answer.json();
  const NS = "http://www.w3.org/2000/svg";
  const COL = {"C": "var(--c-c)", "D two-liner": "var(--c-d)", "CCC": "var(--c-ccc)"};
  const NAME = {"B": "B", "C": "C", "D two-liner": "D", "CCC": "CCC"};
  const pct = (x, d = 1) => (x > 0 ? "+" : "") + x.toFixed(d) + "%";
  const n = x => Math.round(x).toLocaleString("en");
  const vs = r => r === 1 ? "the typical pilot" : pct((r - 1) * 100) ;

  // Charts in a hidden version of the post get the width of the visible ones, so that they are
  // ready, at their final height, when a reader flips to it.
  const widthOf = host => host.clientWidth || document.querySelector(".version:not([hidden])")?.clientWidth || 0;

  const tip = document.createElement("div");
  tip.className = "tip";
  document.body.append(tip);
  const show = (x, y, html) => {
    tip.innerHTML = html; tip.style.display = "block";
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    tip.style.left = Math.max(8, left) + "px"; tip.style.top = Math.max(8, top) + "px";
  };
  const hide = () => { tip.style.display = "none"; };
  function el(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.append(e);
    return e;
  }
  function hover(node, html) {
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", html.replace(/<[^>]+>/g, " "));
    node.addEventListener("pointermove", e => show(e.clientX, e.clientY, html));
    node.addEventListener("pointerleave", hide);
    node.addEventListener("focus", () => { const b = node.getBoundingClientRect(); show(b.x + b.width / 2, b.y, html); });
    node.addEventListener("blur", hide);
  }
  function legend(host, items) {
    if (host.previousElementSibling?.classList.contains("legend")) return;
    const d = document.createElement("div");
    d.className = "legend";
    d.innerHTML = items.map(([glyph, label]) => `<span>${glyph}${label}</span>`).join("");
    host.before(d);
  }
  function tableView(host, head, rows) {
    const fig = host.closest("figure");
    if (fig.querySelector("details.tv")) return;
    const d = document.createElement("details");
    d.className = "tv";
    d.innerHTML = `<summary>Show the numbers</summary><div class="scroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    fig.append(d);
  }
  const swatch = c => `<i class="sw" style="background:${c}"></i>`;
  const glyph = {
    raw: '<svg viewBox="-7 -7 14 14"><circle r="5" class="raw"/></svg>',
    adj: '<svg viewBox="-14 -7 28 14"><line x1="-12" x2="12" class="civ"/><circle r="5" class="adj"/></svg>',
    out: '<svg viewBox="-7 -7 14 14"><circle r="4.5" style="fill:none;stroke:var(--mute);stroke-width:1.8"/></svg>',
    ell: '<svg viewBox="-14 -7 28 14"><ellipse rx="12" ry="5.5" class="ell"/><path d="M-4 0h8M0 -4v8" class="ctr"/></svg>',
  };

  // Figure 1: every timed pilot-task, speed against ranking, with class medians.
  const MIN_BAND = 100;  // a band's median is drawn only with at least this many pilot-tasks
  function scatter(host) {
    const W = Math.min(720, Math.max(320, widthOf(host))), narrow = W < 500, H = Math.round(W * (narrow ? 0.9 : 0.62));
    const m = {l: narrow ? 64 : 76, r: 14, t: 10, b: 46}, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const R0 = 20000, R1 = 1, X = r => m.l + (Math.log10(R0) - Math.log10(r)) / Math.log10(R0 / R1) * pw;
    const Y0 = 0.75, Y1 = 1.25, Y = v => m.t + (Y1 - v) / (Y1 - Y0) * ph;
    const s = el("svg", {viewBox: `0 0 ${W} ${H}`}, host);
    for (const v of [0.8, 0.9, 1, 1.1, 1.2]) {
      el("line", {x1: m.l, x2: m.l + pw, y1: Y(v), y2: Y(v), class: v === 1 ? "base" : "grid"}, s);
      el("text", {x: m.l - 8, y: Y(v) + 4, "text-anchor": "end"}, s, v === 1 ? (narrow ? "0" : "typical") : pct((v - 1) * 100, 0));
    }
    for (const r of [10000, 1000, 100, 10, 1]) {
      el("line", {x1: X(r), x2: X(r), y1: m.t, y2: m.t + ph, class: "grid"}, s);
      el("text", {x: X(r), y: m.t + ph + 17, "text-anchor": "middle"}, s, n(r));
    }
    el("text", {x: m.l + pw / 2, y: H - 6, "text-anchor": "middle"}, s, "CIVL world ranking (better to the right)");
    el("text", {x: 12, y: m.t + ph / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${m.t + ph / 2})`}, s, "Speed against the task's typical pilot");
    for (const g of ["C", "D two-liner", "CCC"]) {
      const d = D.scatter[g]; let p = "";
      for (let i = 0; i < d.rank.length; i++) {
        const v = d.ratio[i] / 1000, r = d.rank[i];
        if (v < Y0 || v > Y1 || r > R0) continue;
        p += `M${X(r).toFixed(1)} ${Y(v).toFixed(1)}h0`;
      }
      el("path", {d: p, class: "pts", style: `stroke:${COL[g]}`}, s);
    }
    const ends = [];
    for (const g of ["C", "D two-liner", "CCC"]) {
      const med = D.scatter[g].median.filter(b => b[2] >= MIN_BAND);
      const pts = med.map(b => `${X(b[0]).toFixed(1)},${Y(b[1]).toFixed(1)}`).join(" ");
      el("polyline", {points: pts, class: "halo"}, s);
      el("polyline", {points: pts, class: "med", style: `stroke:${COL[g]}`}, s);
      for (const b of med) {
        el("circle", {cx: X(b[0]), cy: Y(b[1]), r: 4.5, class: "mk", style: `fill:${COL[g]}`}, s);
        hover(el("circle", {cx: X(b[0]), cy: Y(b[1]), r: 12, class: "hit"}, s),
          `<b>${NAME[g]}</b>, ranked around ${n(b[0])}<br>Median speed: ${vs(b[1])}<br>${n(b[2])} pilot-tasks`);
      }
      const last = med[med.length - 1];  // the worst-ranked band: the left end of the line
      ends.push({g, x: X(last[0]) - 10, y: Y(last[1]) + 4});
    }
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
    for (const e of ends) el("text", {x: e.x, y: e.y, class: "lab halotext", "text-anchor": "end"}, s, NAME[e.g]);
    legend(host, ["C", "D two-liner", "CCC"].map(g => [swatch(COL[g]), `${NAME[g]} (${n(D.scatter[g].n)})`]));
    const bins = [...new Set(["C", "D two-liner", "CCC"].flatMap(g => D.scatter[g].median.map(b => b[0])))].sort((a, b) => b - a);
    tableView(host, ["Ranked around", "C", "D", "CCC"], bins.map(r => [n(r), ...["C", "D two-liner", "CCC"].map(g => {
      const b = D.scatter[g].median.find(x => x[0] === r); return b ? `${vs(b[1])} (${n(b[2])})` : "";
    })]));
    const note = host.closest("figure").querySelector(".note");
    const off = ["C", "D two-liner", "CCC"].reduce((t, g) => t + D.scatter[g].off, 0);  // over all pilot-tasks, not the dots
    if (off && !note.dataset.off) { note.dataset.off = off; note.append(` Not shown: ${n(off)} pilot-tasks outside the plotted range (beyond ±25%, or ranked below 20,000).`); }
  }

  // Figure 2: pilots timed on both D (two-liner) and CCC, by which they flew first, in m/s
  // against each task's typical pilot (task_par in blog_charts.py), with the 50% covariance ellipse of all of them.
  function both(host) {
    const pts = D.both, W = Math.min(720, Math.max(320, widthOf(host))), narrow = W < 500;
    const m = {l: narrow ? 64 : 84, t: 10, b: 46}, side = Math.min(W - m.l - 12, 440), H = side + m.t + m.b;
    const ox = m.l + Math.max(0, (W - m.l - side - 12) / 2);
    const a = -2, b = 2, cl = v => Math.min(b, Math.max(a, v)), out = p => p[0] !== cl(p[0]) || p[1] !== cl(p[1]);
    const k = side / (b - a), X = v => ox + (cl(v) - a) * k, Y = v => m.t + (b - cl(v)) * k;
    const ms = (v, d = 2) => (v > 0 ? "+" : "") + v.toFixed(d) + " m/s";
    const s = el("svg", {viewBox: `0 0 ${W} ${H}`}, host);
    for (let v = a; v <= b; v += 0.5) {
      const major = Number.isInteger(v);
      el("line", {x1: ox, x2: ox + side, y1: Y(v), y2: Y(v), class: v === 0 ? "base" : "grid"}, s);
      el("line", {x1: X(v), x2: X(v), y1: m.t, y2: m.t + side, class: v === 0 ? "base" : "grid"}, s);
      if (!major) continue;
      const t = v === 0 ? (narrow ? "0" : "typical") : (v > 0 ? "+" : "") + v;
      el("text", {x: ox - 8, y: Y(v) + 4, "text-anchor": "end"}, s, t);
      el("text", {x: X(v), y: m.t + side + 17, "text-anchor": "middle"}, s, t);
    }
    el("line", {x1: X(a), y1: Y(a), x2: X(b), y2: Y(b), class: "diag"}, s);
    el("text", {x: ox + 10, y: m.t + 18, class: "lab"}, s, "Faster on CCC");
    el("text", {x: ox + side - 10, y: m.t + side - 10, class: "lab", "text-anchor": "end"}, s, "Faster on D");
    el("text", {x: ox + side / 2, y: H - 6, "text-anchor": "middle"}, s, "On a D: m/s against the typical pilot");
    const ty = ox - (narrow ? 54 : 66);
    el("text", {x: ty, y: m.t + side / 2, "text-anchor": "middle", transform: `rotate(-90 ${ty} ${m.t + side / 2})`}, s, "On a CCC: m/s against the typical pilot");
    // The covariance ellipse, from every pilot (those beyond the axes included).
    const N = pts.length, mx = pts.reduce((t, p) => t + p[0], 0) / N, my = pts.reduce((t, p) => t + p[1], 0) / N;
    const sxx = pts.reduce((t, p) => t + (p[0] - mx) ** 2, 0) / (N - 1), syy = pts.reduce((t, p) => t + (p[1] - my) ** 2, 0) / (N - 1);
    const sxy = pts.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0) / (N - 1);
    const h = (sxx + syy) / 2, q = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy ** 2), CHI = 1.386;  // 50% for two dimensions
    const ang = Math.atan2(sxy, h + q - syy) * 180 / Math.PI;
    const inside = pts.filter(p => {
      const dx = p[0] - mx, dy = p[1] - my, det = sxx * syy - sxy ** 2;
      return (syy * dx * dx - 2 * sxy * dx * dy + sxx * dy * dy) / det <= CHI;
    }).length;
    const ell = el("ellipse", {cx: X(mx), cy: Y(my), rx: Math.sqrt(CHI * (h + q)) * k, ry: Math.sqrt(CHI * (h - q)) * k,
      transform: `rotate(${-ang} ${X(mx)} ${Y(my)})`, class: "ell"}, s);
    const UP = "var(--c-ccc)", DOWN = "var(--c-d)";
    for (const p of [...pts].sort((x, y) => y[4] - x[4])) {  // moved down drawn last, on top
      const c = p[4] ? UP : DOWN;
      el("circle", {cx: X(p[0]), cy: Y(p[1]), r: 4.5, class: out(p) ? "dot2 out" : "dot2", style: out(p) ? `stroke:${c}` : `fill:${c}`}, s);
      hover(el("circle", {cx: X(p[0]), cy: Y(p[1]), r: 10, class: "hit"}, s),
        `${out(p) ? "<b>Outlier</b>, beyond the axes<br>" : ""}${p[4] ? "Flew D first, then CCC" : "Flew CCC first, then D"}<br>D: ${ms(p[0])} over ${p[2]} task${p[2] > 1 ? "s" : ""}<br>CCC: ${ms(p[1])} over ${p[3]} task${p[3] > 1 ? "s" : ""}`);
    }
    el("path", {d: `M${X(mx) - 6} ${Y(my)}h12M${X(mx)} ${Y(my) - 6}v12`, class: "ctr"}, s);
    const r = sxy / Math.sqrt(sxx * syy);
    hover(el("circle", {cx: X(mx), cy: Y(my), r: 12, class: "hit"}, s),
      `<b>Centre of all ${N} pilots</b><br>D: ${ms(mx)}, CCC: ${ms(my)}<br>Correlation between the two: ${r.toFixed(2)}<br>${inside} of ${N} inside the ellipse`);
    const nUp = pts.filter(p => p[4]).length, nOut = pts.filter(out).length;
    legend(host, [[swatch(UP), `Flew D first, then CCC (${nUp})`], [swatch(DOWN), `Flew CCC first, then D (${pts.length - nUp})`],
      [glyph.out, `Outlier beyond ±${b} m/s, drawn at the edge (${nOut})`], [glyph.ell, "Covariance ellipse (50%), + its centre"]]);
    const up = pts.filter(p => p[1] > p[0]).length;
    tableView(host, ["Pilot", "Flew first", "D (m/s)", "Tasks", "CCC (m/s)", "Tasks"],
      [...pts].sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).map((p, i) => [i + 1, p[4] ? "D" : "CCC", ms(p[0]), p[2], ms(p[1]), p[3]])
        .concat([[`Faster on CCC: ${up} of ${pts.length}`, "", "", "", "", ""]]));
  }

  // Figures 3 and 4: one row per class, dots with intervals. A value beyond the axis is
  // drawn at its edge with an arrow and its number.
  function dots(host, rows, o) {
    const W = Math.min(720, Math.max(320, widthOf(host))), rowH = o.rowH || 58, narrow = W < 500;
    const m = {l: narrow ? 84 : 104, r: narrow ? (o.rn || 76) : (o.rw || 110), t: 6, b: 40}, pw = W - m.l - m.r, H = m.t + rows.length * rowH + m.b;
    const X = v => m.l + (Math.min(o.max, Math.max(o.min, v)) - o.min) / (o.max - o.min) * pw;
    const s = el("svg", {viewBox: `0 0 ${W} ${H}`}, host);
    for (const t of (narrow && o.ticksN) || o.ticks) {
      el("line", {x1: X(t), x2: X(t), y1: m.t, y2: H - m.b, class: t === o.ref ? "base" : "grid"}, s);
      el("text", {x: X(t), y: H - m.b + 17, "text-anchor": "middle"}, s, o.fmt(t));
    }
    el("text", {x: m.l + pw / 2, y: H - 6, "text-anchor": "middle"}, s, o.axis);
    const arrow = (v, y, label) => {
      const left = v < o.min, x = X(v), d = left ? -1 : 1;
      el("path", {d: `M${x + 7 * d} ${y}l${-6 * d} -4.5v9Z`, class: "clip"}, s);
      el("text", {x: x - 4 * d, y: y - 7, "text-anchor": left ? "start" : "end", class: "cliplab"}, s, label);
    };
    rows.forEach((r, i) => {
      const y = m.t + i * rowH + rowH / 2;
      el("text", {x: m.l - 12, y: y + 4, "text-anchor": "end", class: "rowlab"}, s, r.label);
      if (r.right) el("text", {x: W - m.r + 12, y: y + 4}, s, r.right);
      for (const l of r.lanes) {
        const ly = y + l.dy;
        if (l.kind === "ref") { el("line", {x1: X(l.v), x2: X(l.v), y1: ly - 9, y2: ly + 9, class: "reftick"}, s); continue; }
        if (l.lo !== undefined) {
          el("line", {x1: X(l.lo), x2: X(l.hi), y1: ly, y2: ly, class: "civ"}, s);
          if (l.kind === "adj") for (const e of [l.lo, l.hi]) {
            if (e < o.min || e > o.max) arrow(e, ly, o.fmt2 ? o.fmt2(e) : o.fmt(e));
            else el("line", {x1: X(e), x2: X(e), y1: ly - 4, y2: ly + 4, class: "civ"}, s);
          }
        }
        if (l.v < o.min || l.v > o.max) { arrow(l.v, ly, l.vlab || o.fmt(l.v)); }
        else el("circle", {cx: X(l.v), cy: ly, r: 5, class: l.kind}, s);
        hover(el("circle", {cx: X(l.v), cy: ly, r: 12, class: "hit"}, s), l.tip);
      }
    });
  }

  function speed(host) {
    const rows = D.steps.map(r => {
      const label = `${NAME[r.lower]} to ${NAME[r.upper]}`;
      return {label, right: pct(r.adj), lanes: [
        {kind: "raw", v: r.raw, dy: -9, vlab: pct(r.raw), tip: `<b>${label}</b>, raw gap between the pilots on the same task: ${pct(r.raw)}`},
        {kind: "adj", v: r.adj, lo: r.lo, hi: r.hi, dy: 6, tip: `<b>${label}</b>, same pilot: ${pct(r.adj)}<br>95% interval ${pct(r.lo)} to ${pct(r.hi)}`},
      ]};
    });
    const hi = Math.max(...D.steps.map(r => Math.max(r.hi, r.raw)));
    const max = Math.ceil(hi / 2) * 2, ticks = [];
    for (let t = 0; t <= max; t += 2) ticks.push(t);
    dots(host, rows, {min: 0, max, ticks, ticksN: ticks.filter(t => t % 4 === 0), ref: 0, rowH: 50, fmt: t => t === 0 ? "0" : pct(t, 0), axis: "Speed gained by stepping up a class"});
    legend(host, [[glyph.raw, "Raw gap between the pilots, same task"], [glyph.adj, "Same pilot, 95% interval"]]);
    tableView(host, ["Step up", "Raw gap, same task", "Same pilot (95% interval)", "Timed pilot-tasks on the two classes"],
      D.steps.map(r => [`${NAME[r.lower]} to ${NAME[r.upper]}`, pct(r.raw), `${pct(r.adj)} (${pct(r.lo)} to ${pct(r.hi)})`, n(r.timed)]));
  }

  // Figure 4: the same pilot's gain for each step up, by world ranking band.
  function byrank(host) {
    const W = Math.min(720, Math.max(320, widthOf(host))), narrow = W < 500, H = Math.round(W * (narrow ? 0.8 : 0.5));
    const m = {l: narrow ? 50 : 60, r: 14, t: 12, b: 46}, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const R0 = 10000, R1 = 1, X = r => m.l + (Math.log10(R0) - Math.log10(Math.min(R0, Math.max(R1, r)))) / Math.log10(R0 / R1) * pw;
    const top = Math.ceil(Math.max(...D.byrank.map(b => b.hi)) / 2) * 2, Y = v => m.t + (top - v) / top * ph;
    const s = el("svg", {viewBox: `0 0 ${W} ${H}`}, host);
    for (let v = 0; v <= top; v += 2) {
      if (narrow && v % 4) continue;
      el("line", {x1: m.l, x2: m.l + pw, y1: Y(v), y2: Y(v), class: v === 0 ? "base" : "grid"}, s);
      el("text", {x: m.l - 8, y: Y(v) + 4, "text-anchor": "end"}, s, v === 0 ? "0" : pct(v, 0));
    }
    for (const r of [10000, 3000, 1000, 300, 100, 30, 10, 1]) {
      if (narrow && [3000, 300, 30].includes(r)) continue;
      el("text", {x: X(r), y: m.t + ph + 17, "text-anchor": "middle"}, s, n(r));
    }
    el("text", {x: m.l + pw / 2, y: H - 6, "text-anchor": "middle"}, s, "CIVL world ranking (better to the right)");
    el("text", {x: 12, y: m.t + ph / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${m.t + ph / 2})`}, s, "Same pilot, speed gained");
    const series = [["C", "D two-liner", "var(--c-d)", -5], ["D two-liner", "CCC", "var(--c-ccc)", 5]];
    const labs = [];
    for (const [lo, up, c, dx] of series) {
      const bs = D.byrank.filter(b => b.lower === lo && b.upper === up);
      el("polyline", {points: bs.map(b => `${X(b.rank) + dx},${Y(b.adj)}`).join(" "), class: "med", style: `stroke:${c}`}, s);
      for (const b of bs) {
        const x = X(b.rank) + dx, span = b.to ? `${n(b.from)} to ${n(b.to - 1)}` : `beyond ${n(b.from)}`;
        el("line", {x1: x, x2: x, y1: Y(b.lo), y2: Y(b.hi), style: `stroke:${c};stroke-width:2`}, s);
        for (const e of [b.lo, b.hi]) el("line", {x1: x - 4, x2: x + 4, y1: Y(e), y2: Y(e), style: `stroke:${c};stroke-width:2`}, s);
        el("circle", {cx: x, cy: Y(b.adj), r: 5, class: "mk", style: `fill:${c}`}, s);
        hover(el("circle", {cx: x, cy: Y(b.adj), r: 12, class: "hit"}, s),
          `<b>${NAME[lo]} to ${NAME[up]}</b>, ranked ${span}<br>Same pilot: ${pct(b.adj)}<br>95% interval ${pct(b.lo)} to ${pct(b.hi)}<br>${b.pilots} pilots timed on both in this band`);
      }
      const last = bs[bs.length - 1];
      const first = bs[0];  // the best-ranked band, with open space to its right
      labs.push({x: X(first.rank) + dx + 12, y: Y(first.adj) + 4, t: `${NAME[lo]} to ${NAME[up]}`});
    }
    labs.sort((a, b) => a.y - b.y);
    for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 15) labs[i - 1].y = labs[i].y - 15;
    for (const l of labs) el("text", {x: l.x, y: l.y, class: "lab halotext"}, s, l.t);
    legend(host, series.map(([lo, up, c]) => [swatch(c), `${NAME[lo]} to ${NAME[up]}, 95% interval`]));
    tableView(host, ["Step up", "Ranked", "Same pilot (95% interval)", "Pilots on both"],
      D.byrank.map(b => [`${NAME[b.lower]} to ${NAME[b.upper]}`, b.to ? `${n(b.from)} to ${n(b.to - 1)}` : `beyond ${n(b.from)}`, `${pct(b.adj)} (${pct(b.lo)} to ${pct(b.hi)})`, b.pilots]));
  }

  function incidents(host) {
    const I = D.incidents, f = x => x.toFixed(2), hrs = h => n(Math.round(h / 100) * 100);
    const rows = I.classes.map(r => ({label: NAME[r.cls], right: `${r.events} in ${hrs(r.hours)} h`, lanes: [
      {kind: "raw", v: r.raw, dy: -10, tip: `<b>${NAME[r.cls]}</b>, raw: ${f(r.raw)} per 1,000 h<br>${r.events} candidates in ${n(r.hours)} hours`},
      {kind: "adj", v: r.adj, lo: r.lo, hi: r.hi, dy: 6, tip: `<b>${NAME[r.cls]}</b>, ranking-adjusted: ${f(r.adj)} per 1,000 h<br>95% interval ${f(r.lo)} to ${f(r.hi)}`},
    ]}));
    // The axis spans C, D and CCC; B's wider interval runs off the edge with its number.
    const top = Math.max(...I.classes.filter(r => r.cls !== "B").map(r => Math.max(r.hi, r.raw)), ...I.classes.map(r => r.adj)) + 0.15;
    const ticks = [0]; while (ticks[ticks.length - 1] < top) ticks.push(Math.round((ticks[ticks.length - 1] + 0.2) * 10) / 10);
    dots(host, rows, {min: 0, max: ticks[ticks.length - 1], ticks, ref: 0, rowH: 50, rn: 92, rw: 116, fmt: t => t.toFixed(1), fmt2: f,
      axis: "Incident candidates per 1,000 hours flown"});
    legend(host, [[glyph.raw, "Raw rate"], [glyph.adj, "Adjusted for world ranking, 95% interval"]]);
    tableView(host, ["Class", "Hours", "Candidates", "Raw per 1,000 h (95% interval)", "Ranking-adjusted (95% interval)"],
      I.classes.map(r => [NAME[r.cls], n(r.hours), r.events, `${f(r.raw)} (${f(r.raw_lo)} to ${f(r.raw_hi)})`, `${f(r.adj)} (${f(r.lo)} to ${f(r.hi)})`]));
  }

  const DRAW = {scatter, both, speed, byrank, incidents};
  for (const host of document.querySelectorAll(".plot[data-chart]")) {
    const draw = DRAW[host.dataset.chart];
    if (!draw) continue;
    host.querySelector("img")?.remove();
    let w = 0;
    new ResizeObserver(() => {
      const nw = Math.round(widthOf(host));
      if (Math.abs(nw - w) < 8) return;
      w = nw; host.querySelector("svg")?.remove(); draw(host);
    }).observe(host);
  }

})();
