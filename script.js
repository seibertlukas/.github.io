/* One set of points that rearranges itself for every section.
   A <section data-figure="..."> in index.html picks the arrangement.
   No libraries, nothing to build. */
(() => {
  "use strict";

  /* ================= NUMBERS ON THE PAGE: CHANGE THEM HERE ================= */
  const MPS = 650;                         // members of the House of Commons
  const SHARE = {                          // question 1, in % of MPs
    actual: 20, typical: 71, close: 5,     // true value for 2025, median guess, "close" in points
    // How many respondents guessed 0%, 1%, 2%, ... 100%
    counts: [6,0,0,1,1,5,1,2,1,0,6,4,1,0,1,3,0,2,0,2,11,3,3,5,0,8,2,2,3,2,20,4,3,5,5,4,2,5,4,4,26,8,4,0,4,8,5,3,3,8,38,4,1,4,5,10,5,0,6,11,37,25,6,6,6,14,7,7,8,10,64,26,9,8,14,39,11,14,14,16,82,32,11,9,10,12,4,5,10,11,42,9,6,6,6,19,6,5,8,9,57],
  };
  const INCOME = {                         // question 2, in pounds a month
    actual: 575, typical: 7000, close: 25, // true median for 2025, median guess, "close" in % of the true value
    min: 100, max: 1000000,                // ends of the (logarithmic) scale
    // How many respondents guessed an amount in each of 80 equal steps along that scale
    counts: [6,0,0,2,0,0,0,1,0,0,1,0,0,5,0,0,0,1,0,2,18,0,0,5,0,0,55,10,0,54,7,0,27,110,0,10,11,1,7,10,58,11,2,23,1,2,14,6,1,11,5,0,8,45,1,8,3,8,6,3,40,7,0,16,0,0,10,6,0,4,0,0,0,0,0,0,0,0,0,4],
    // For each of the 401 slider positions: % of respondents whose guess was further from the true value.
    // Worked out from the original answers; recalculate it if the true value or the slider changes.
    closer: [95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,95,98,98,98,98,98,98,98,98,98,98,98,98,98,98,98,98,98,98,98,98,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,100,100,100,100,100,100,100,100,100,100,99,99,99,99,99,99,99,99,99,99,99,99,99,99,98,98,98,98,98,95,95,95,95,95,95,95,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,94,85,85,85,85,85,85,85,85,85,84,84,84,84,84,84,84,83,75,75,75,75,75,75,75,74,74,74,74,74,74,70,70,70,70,70,70,70,70,70,70,53,53,53,53,53,53,53,53,51,51,51,51,51,51,51,50,50,50,50,50,50,49,49,48,48,48,47,47,47,47,38,38,38,38,38,38,38,36,36,36,36,36,36,36,36,36,36,32,32,32,32,32,32,32,32,32,32,32,32,32,30,30,30,30,30,30,30,30,30,29,29,29,29,29,29,29,29,27,27,27,27,27,27,27,26,26,26,26,26,26,25,25,25,25,25,24,24,24,24,24,18,18,18,18,18,18,18,18,17,17,17,17,17,17,17,16,16,16,15,15,15,14,14,14,14,14,14,14,14,13,7,7,7,7,7,7,7,6,6,6,6,6,6,6,6,6,6,4,4,4,4,4,4,4,4,4,4,4,4,4,2,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
  };
  const REFORMS = {                        // [income brackets, full income disclosure]
    BW: [], HB: [], HH: [], BY: [2013, 2021], BB: [2014, 2023], BE: [2020], HE: [2014], MV: [2021], NW: [2015],
    SL: [2016, 2022], NI: [2013], RP: [2015], SH: [2017], SN: [2007], ST: [2016], TH: [2014],
  };
  /* ========================================================================= */

  const $ = (id) => document.getElementById(id);
  const canvas = $("points"), ctx = canvas.getContext("2d"), root = document.documentElement;
  const N = 1408, TAU = Math.PI * 2;
  const FONT = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;

  /* ---------- Helpers ---------- */
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffled = (n) => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seats = (percent) => Math.round((percent / 100) * MPS);
  const nice = (v) => Math.round(v).toLocaleString("en-GB"), pounds = (v) => "£" + nice(v);
  const percentOff = (guess, truth) => `${nice((100 * Math.abs(guess - truth)) / truth)}% off`;

  /* ---------- Colour ----------
     STOPS: the scale, from deep navy to pale mint. dim: unlit. fact: the real value.
     guess and belief: what people think. brackets: Germany's first reform. The page itself uses the same colours, see style.css. */
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const STOPS = ["#002147", "#293566", "#4B4381", "#6A4C93", "#58649A", "#3B7097", "#2A788E", "#529B9D", "#87BFB3", "#C5E1CF"].map(hex);
  const theme = { dim: hex("#293566"), fact: hex("#E6007E"), guess: hex("#529B9D"), belief: hex("#529B9D"), brackets: hex("#529B9D"), text: "#ffffff", soft: "#a6a8b0", back: "#000000" };
  const ramp = Array.from({ length: 256 }, (_, k) => {
    const x = lerp(0.17, 1, k / 255) * (STOPS.length - 1), i = Math.min(x | 0, STOPS.length - 2);   // navy itself would vanish on black
    return STOPS[i].map((c, j) => lerp(c, STOPS[i + 1][j], x - i));
  });
  const colourOf = (p) => (p.tone ? theme[p.tone] : ramp[(clamp(p.v, 0, 1) * 255) | 0]);

  const SPOT = 31;                                     // point size for a given spacing, so neighbours nearly touch

  /* ---------- Arrangements ----------
     pts: points {x, y, z, r: size, v: place on the colour scale, or tone},
     in a space about 2 units wide. extra(u): lines and labels on top. */
  const F = {};
  const flat = { yaw: 0, pitch: 0 };

  /* House of Commons, after its seating plan, seen from the entrance towards the Speaker's Chair:
     cross benches at both ends, and between them two blocks of facing benches split by the gangway.
     The real room seats 427, so the benches are longer here: 648 seats, the Speaker, and one MP at the despatch box. */
  F.chamber = (() => {
    const pts = [], COLS = 7, X = (c) => 0.165 + c * 0.068, Z = (row) => (29.5 - row) * 0.0445, FLOOR = -0.2;
    const sit = (side, c, row) => pts.push({ x: side * X(c), y: FLOOR + 0.03 + c * 0.042, z: Z(row), r: 1.2, tone: "dim" });
    [-1, 1].forEach((side) => {
      for (let c = 0; c < COLS; c++) {
        sit(side, c, 0);                                                   // cross bench beside the Chair
        for (let row = 3; row <= 20; row++) sit(side, c, row);             // above the gangway
        for (let row = 23; row <= 47; row++) sit(side, c, row);            // below the gangway
        sit(side, c, 50); sit(side, c, 51);                                // cross benches at the entrance
      }
      sit(side, COLS - 1, 21); sit(side, COLS - 1, 22);                    // the back row runs across the gangway
    });
    pts.push({ x: -0.125, y: FLOOR + 0.05, z: Z(16.6), r: 1.2, tone: "dim" });   // at the despatch box
    pts.push({ x: 0, y: FLOOR + 0.1, z: Z(2.6), r: 1.35, tone: "dim" });         // the Speaker
    const rank = shuffled(MPS), last = rank.indexOf(MPS - 1);
    [rank[last], rank[MPS - 1]] = [rank[MPS - 1], rank[last]];             // the Speaker lights up last
    const box = (x0, x1, r0, r1, a, h = 0.02) => area([[x0, r0], [x1, r0], [x1, r1], [x0, r1]].map(([x, row]) => [x, FLOOR + h, Z(row)]), a);
    return { pts, cam: { yaw: -0.05, pitch: -0.9, zoom: 0.84 }, sway: 0.07,
      under: (a) => { box(-0.085, 0.085, 3.4, 7.4, a); box(-0.085, 0.085, 11, 19, a); [-1, 1].forEach((d) => box(d * 0.05, d * 0.085, 15.6, 17.6, a, 0.05)); },   // Chair, Table, despatch boxes
      colour: (k) => (rank[k] < seats(share) ? theme.guess : theme.dim) };
  })();

  /* Survey guesses: one point per respondent, under a lightly smoothed curve. */
  const BASE = -0.5;
  const smooth = (counts, sd) => {                     // sd in steps of the data
    const G = 8, raw = Array.from({ length: counts.length * G }, (_, i) => counts[(i / G) | 0]), S = sd * G, out = [];
    for (let i = 0; i < raw.length; i++) {
      let s = 0, w = 0;
      for (let d = -Math.ceil(3 * S); d <= 3 * S; d++) {
        let j = i + d; if (j < 0) j = -j - 1; if (j >= raw.length) j = 2 * raw.length - j - 1;
        const g = Math.exp(-(d * d) / (2 * S * S)); s += raw[j] * g; w += g;
      }
      out.push(s / w);
    }
    return (u) => out[clamp((u * out.length) | 0, 0, out.length - 1)];
  };
  const pile = (counts, sd, cols) => {
    const dens = smooth(counts, sd), step = 2 / cols, pts = [], people = counts.reduce((a, b) => a + b, 0), perCol = (u) => (dens(u) * counts.length) / cols;
    const raw = Array.from({ length: cols }, (_, c) => perCol((c + 0.5) / cols)), scale = people / raw.reduce((a, b) => a + b, 0);
    let acc = 0, done = 0;
    raw.forEach((h, c) => {
      acc += h * scale; const n = Math.round(acc) - done; done += n;
      for (let i = 0; i < n; i++) pts.push({ x: -1 + (c + 0.5) * step, y: BASE + (i + 0.6) * step, z: 0, r: 57 / cols, v: c / (cols - 1) });
    });
    return { pts, height: (u) => BASE + (perCol(u) + 0.9) * step };
  };

  F.shares = (() => {
    const { pts, height } = pile(SHARE.counts, 1.5, 84), at = (v) => (v + 0.5) / 101, X = (v) => -1 + 2 * at(v);
    return { pts, cam: { ...flat, zoom: 0.96 }, sway: 0.03, extra: (u) => {
      curve(-1, 1, height, u);
      [0, 25, 50, 75, 100].forEach((v) => write(v + "%", X(v), BASE - 0.05, { top: true, soft: true, align: v === 0 ? "left" : v === 100 ? "right" : "center", a: u }));
      marks(u, X(SHARE.actual), `Answer ${SHARE.actual}%`, X(SHARE.typical), `Typical guess ${SHARE.typical}%`, X(share), height(at(share)), `You ${share}%`);
      const far = shareFar(), to = far ? share : SHARE.typical;
      measure(u, X(SHARE.actual), X(to), `${far ? "You" : "Typical guess"}: ${percentOff(to, SHARE.actual)}`);
    } };
  })();

  const incomeAt = (v) => clamp(Math.log(v / INCOME.min) / Math.log(INCOME.max / INCOME.min), 0, 1);   // place on the scale, 0 to 1
  F.incomes = (() => {
    const { pts, height } = pile(INCOME.counts, 1.4, 80), at = incomeAt, X = (v) => -1 + 2 * at(v);
    return { pts, cam: { ...flat, zoom: 0.96 }, sway: 0.03, extra: (u) => {
      curve(-1, 1, height, u);
      [[100, "£100"], [1000, "£1k"], [10000, "£10k"], [100000, "£100k"], [1000000, "£1m"]].forEach(([v, s], i) => write(s, X(v), BASE - 0.05, { top: true, soft: true, align: i === 0 ? "left" : i === 4 ? "right" : "center", a: u }));
      marks(u, X(INCOME.actual), `Answer ${pounds(INCOME.actual)}`, X(INCOME.typical), `Typical guess ${pounds(INCOME.typical)}`, X(income), height(at(income)), `You ${pounds(income)}`);
      const far = incomeFar(), to = far ? income : INCOME.typical;
      measure(u, X(INCOME.actual), X(to), `${far ? "You" : "Typical guess"}: ${percentOff(to, INCOME.actual)}`);
    } };
  })();

  // Question 2: a sack that fills with coins as the slider moves up.
  F.sack = (() => {
    const pts = [], wide = (y) => 0.66 * (1 - 0.24 * (y + 0.2)), body = (x, y, k) => (Math.abs(x) / (wide(y) * k)) ** 2.3 + (Math.abs(y + 0.2) / (0.65 * k)) ** 2.3;
    const edge = []; for (let a = -Math.PI / 2; a < 1.2; a += 0.004) { const c = Math.cos(a), q = Math.sin(a), y = -0.2 + 0.65 * Math.sign(q) * Math.abs(q) ** (2 / 2.3); edge.push([wide(y) * Math.abs(c) ** (2 / 2.3), y]); }
    const [ex, ey] = edge[edge.length - 1]; for (let u = 0; u <= 1; u += 0.02) edge.push([lerp(ex, 0.17, u * u * (3 - 2 * u)), lerp(ey, 0.52, u)]);
    for (let u = 0; u <= 1; u += 0.02) edge.push([0.17 + 0.15 * u ** 1.4, lerp(0.52, 0.72, u)]);
    let far = 1; edge.forEach(([x, y], i) => { if (i) far += Math.hypot(x - edge[i - 1][0], y - edge[i - 1][1]); if (far >= 0.034) { far = 0; [-1, 1].forEach((d) => pts.push({ x: d * x, y, z: 0, r: 0.95, tone: "brackets" })); } });
    for (let x = -0.152; x < 0.16; x += 0.038) pts.push({ x, y: 0.52, z: 0, r: 0.95, tone: "brackets" });                                  // the string
    const coins = [], s = 0.053;
    for (let y = -0.8, row = 0; y < 0.34; y += s * 0.866, row++) for (let x = -0.76 + (row % 2 ? s / 2 : 0); x < 0.76; x += s) if (body(x, y, 0.93) < 1) coins.push({ sx: x, sy: y, q: 0, from: (rand() - 0.5) * 0.2, z: 0, r: 1.56, v: 0.2 + 0.55 * (y + 0.8), a: 0, x: 0, y: 1.2 });
    coins.sort((a, b) => a.sy - b.sy + (rand() - 0.5) * 0.09);
    pts.push(...coins);
    let level = 0;
    return { pts, coins, cam: { ...flat, zoom: 0.92 }, sway: 0.1, enter: () => { level = 0; coins.forEach((c) => (c.q = 0)); },
      tick: (dt, t) => {
        const goal = Math.max(1, incomeAt(income) * coins.length);
        if (paused) level = goal; else if (t > 0.9) level += clamp(goal - level, -dt * 700, dt * 260);
        coins.forEach((c, k) => {
          c.q = paused ? +(k < level) : clamp(c.q + (k < level ? dt : -dt * 1.6) / 0.6, 0, 1);
          c.y = lerp(1.25, c.sy, c.q * c.q); c.x = lerp(c.from, c.sx, clamp((0.5 - c.y) / (0.5 - c.sy), 0, 1)); c.a = clamp(c.q * 5, 0, 1);
        });
      },
      extra: (u) => write(pounds(income) + " a month", 0, -0.95, { a: u, align: "center", top: true, big: true }) };
  })();

  // The Commons twice: as people picture it, and as it was.
  F.gap = (() => {
    const s = 0.03, pts = [], top = 0.36, low = -0.36, x0 = -0.96;
    [top, low].forEach((cy) => {
      for (let c = 0; c < 65; c++) for (let r = 0; r < 10; r++) pts.push({ x: x0 + c * s, y: cy + (r - 4.5) * s + (r > 4 ? 0.03 : -0.03), z: 0, r: 0.9, tone: "dim" });
    });
    const pictured = () => (farOff() ? share : SHARE.typical), X = (v) => x0 + (v / 100) * 65 * s - s / 2;
    return { pts, cam: { ...flat, zoom: 0.97 }, sway: 0.04,
      colour: (k) => (k < MPS ? (k < seats(pictured()) ? (farOff() ? theme.guess : theme.belief) : theme.dim) : k - MPS < seats(SHARE.actual) ? theme.fact : theme.dim),
      extra: (u) => {
        const v = pictured();
        write(farOff() ? "As you pictured it" : "As people picture it", x0 - s / 2, top + 0.245, { a: u, big: true });
        write(`${seats(v)} of ${MPS}`, x0 + 64.5 * s, top + 0.245, { a: u, align: "right" });
        write("As it was in 2025", x0 - s / 2, low - 0.225, { a: u, big: true, top: true });
        write(`${seats(SHARE.actual)} of ${MPS}`, x0 + 64.5 * s, low - 0.225, { a: u, align: "right", top: true });
        const a = X(SHARE.actual), b = X(v), y = 0;
        stroke([[b, top - 0.2], [b, y]], u, 1.5, [2, 4]); stroke([[a, low + 0.2], [a, y]], u, 1.5, [2, 4]);
        stroke([[a, y], [lerp(a, b, u), y]], u, 3);
        v > 78 ? write(percentOff(v, SHARE.actual), (a + b) / 2, y + 0.035, { a: u, big: true, align: "center" }) : write(percentOff(v, SHARE.actual), Math.max(a, b) + 0.05, y, { a: u, big: true, mid: true });
      } };
  })();

  // Germany, coloured by what the state makes its MPs disclose in a given year.
  F.germany = (() => {
    const pts = [], states = [];
    Object.entries(window.GERMANY).forEach(([id, xy]) => {
      let sx = 0, sy = 0; const n = xy.length / 2;
      for (let i = 0; i < n; i++) { sx += xy[2 * i] / 1000; sy += xy[2 * i + 1] / 1000; }
      const cx = sx / n, cy = sy / n;
      for (let i = 0; i < n; i++) {
        const x = xy[2 * i] / 1000, y = xy[2 * i + 1] / 1000;
        pts.push({ x: x * 1.02, y: y * 1.02, z: 0, r: 1.12, id, lag: Math.min(Math.hypot(x - cx, y - cy) * 1.1, 0.6), tone: "dim" });
      }
      states.push({ id, x: cx * 1.02, y: cy * 1.02 });
    });
    const nudge = { BB: [0.07, -0.18], BE: [0.02, 0.07], SL: [-0.1, -0.02], NI: [0.02, -0.05] };
    return { pts, cam: { ...flat, zoom: 1.02 }, sway: 0.12,
      colour: (k) => {
        const p = pts[k], [weak, strong] = REFORMS[p.id], t = year - p.lag;
        const on = (from) => (from ? clamp((t - from) / 0.35, 0, 1) : 0), a = on(weak), b = on(strong);
        return theme.dim.map((c, j) => lerp(lerp(c, theme.brackets[j], a), theme.fact[j], b));
      },
      extra: (u) => states.forEach((s) => {
        // States that tightened their rules keep both years: brackets first, full disclosure second.
        const [weak, strong] = REFORMS[s.id], both = strong && year >= strong, [dx, dy] = nudge[s.id] || [0, 0];
        if (!weak || year < weak) return;
        const o = { a: u, align: "center", mid: true, plate: true, small: true }, x = s.x + dx, y = s.y + dy;
        write(String(weak), x, y + (both ? 0.031 : 0), both ? { ...o, colour: rgb(theme.brackets) } : o);
        if (both) write(String(strong), x, y - 0.031, { ...o, colour: rgb(theme.fact) });
      }) };
  })();

  /* Four emblems, one per working paper: a euro sign, an MP under a magnifying glass,
     a balance that cannot settle, and a database. Pointing at a paper lights up its emblem. */
  const PAPERS = ["Show Me the Money", "Moonlighting in the Limelight", "Influence or Insight?", "GREED Dataset"], focus = [1, 1, 1, 1];
  let pointed = -1;
  const lightUp = (dt) => { const e = paused ? 1 : 1 - Math.exp(-dt * 7); focus.forEach((v, i) => (focus[i] = lerp(v, pointed < 0 || pointed === i ? 1 : 0.12, e))); };
  const lit = (p) => { const c = colourOf(p); return p.paper === undefined ? c : c.map((q, j) => lerp(theme.dim[j], q, focus[p.paper])); };
  F.papers = { pts: F.chamber.pts, cam: { ...flat, zoom: 0.95 }, sway: 0.14,
    colour: (k) => lit(F.papers.pts[k]),
    tick: (dt) => {
      lightUp(dt);
      F.papers.pts.forEach((p) => { if (p.paper === undefined) return; const s = pointed === p.paper ? 0.94 + 0.16 * focus[p.paper] : 1; let x = p.bx, y = p.by;
        if (p.part) {
          const a = Math.sin(clock * 0.8) * 0.2, sin = Math.sin(a), cos = Math.cos(a);
          if (p.part === 1) { const v = y - 0.215; x = p.bx * cos - v * sin; y = 0.215 + p.bx * sin + v * cos; }
          else { const side = p.part === 2 ? -0.27 : 0.27; x += side * (cos - 1); y += side * sin; }
        }
        p.x = p.cx + x * s; p.y = p.cy + y * s; });
    },
    extra: (u) => PAPERS.forEach((name, i) => write(name, i % 2 ? 0.52 : -0.52, (i < 2 ? 0.5 : -0.52) - 0.41, { a: u * lerp(0.35, 1, focus[i]), align: "center", top: true })) };
  /* "Is transparency failing?": a magnifying glass over the Bundestag. The building is drawn cell by cell
     (c: column from the centre, row: from the ground). The lens drifts along it, or follows the mouse. */
  F.bundestag = (() => {
    const S = 0.0305, building = [], glass = [], R = 0.205, RIM = 0.268, ZOOM = 1.5;
    const wall = (c, row) => {
      if (row === 0) return c <= 31;                                                     // the steps
      if (row >= 22) {                                                                   // the dome, with its ribs and rings
        const w = 10.5 * Math.sqrt(Math.max(0, 1 - ((row - 22) / 13.5) ** 2));
        return row < 36 && c <= w && (c > w - 1.3 || row === 22 || (row - 22) % 4 === 0 || c === 0 || Math.abs(c - w * 0.52) < 0.5);
      }
      if (row >= 16) {
        if (c >= 23) return c <= 31 && (row < 21 || c % 2 === 1);                        // corner towers
const gable = 12 - 2 * (row - 14);                               // the gable, set off from the drum behind it
        return c <= gable || (row >= 17 && c <= 11 && c > gable + 2);
      }
      if (c <= 11) {                                                                     // the portico and its columns
        if (row >= 14) return c <= 11; if (row >= 12 || row === 1) return true;
        return [2, 3, 6, 7, 10, 11].includes(c);
      }
      if (c <= 22) return !([13, 14, 17, 18, 21, 22].includes(c) && ((row >= 3 && row <= 5) || (row >= 8 && row <= 12)));   // wings
      return c <= 31 && !(c >= 26 && c <= 28 && ((row >= 3 && row <= 5) || (row >= 8 && row <= 12)));
    };
    for (let row = 0; row < 36; row++) for (let c = -31; c <= 31; c++) if (wall(Math.abs(c), row)) building.push({ hx: c * S, hy: (row - 17) * S, z: 0, v: 0.12 + 0.62 * (row / 35), base: SPOT * S });
    [0.222, 0.249].forEach((q) => { const n = Math.round((TAU * q) / 0.029); for (let k = 0; k < n; k++) glass.push({ dx: Math.cos((k / n) * TAU) * q, dy: Math.sin((k / n) * TAU) * q, v: 1 }); });
    for (let k = 0; k < 9; k++) for (let w = -1; w <= 1; w++) { const l = 0.277 + k * 0.029, o = w * 0.029; glass.push({ dx: (l + o) / Math.SQRT2, dy: (o - l) / Math.SQRT2, v: 0.86 }); }
    glass.forEach((g) => Object.assign(g, { z: -0.04, r: 0.9 }));
    const lens = { x: 0, y: 0 }, pts = [...building, ...glass];
    const tick = (dt) => {
      const own = !paused && mouse.px > 0 && mouse.px < W && mouse.py > 0 && mouse.py < H && matchMedia("(hover: hover)").matches;
      const tx = own ? clamp((mouse.px - ox) / unit, -0.95, 0.95) : 0.5 * Math.sin(clock * 0.24), ty = own ? clamp((oy - mouse.py) / unit, -0.55, 0.6) : 0.04 + 0.16 * Math.cos(clock * 0.37);
      const k = paused ? 1 : 1 - Math.exp(-dt * (own ? 4 : 1.2)); lens.x = lerp(lens.x, tx, k); lens.y = lerp(lens.y, ty, k);
      glass.forEach((g) => { g.x = lens.x + g.dx; g.y = lens.y + g.dy; });
      building.forEach((b) => {
        const dx = b.hx - lens.x, dy = b.hy - lens.y, d = Math.hypot(dx, dy), along = (dx - dy) / Math.SQRT2, across = Math.abs(dx + dy) / Math.SQRT2;
        b.near = d < R / ZOOM; const m = b.near ? ZOOM : 1;
        b.x = lens.x + dx * m; b.y = lens.y + dy * m; b.r = b.base * m;
        b.a = b.near || (d > RIM && !(along > 0 && along < 0.535 && across < 0.055)) ? 1 : 0;       // hidden by the rim or the handle
      });
    };
    glass.concat(building).forEach((p) => { p.x = p.hx || 0; p.y = p.hy || 0; p.r = p.r || p.base; });
    return { pts, tick, calm: true, cam: { ...flat, zoom: 0.96 }, sway: 0.03, colour: (k) => (pts[k].near ? theme.fact : colourOf(pts[k])) };
  })();
  const buildPapers = () => {
    const each = 350, inside = (x, y, cx, cy, rx, ry = rx) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    const euro = (n) => glyph("€", n).map((p) => ({ x: p.x * 0.37, y: p.y * 0.37, r: p.r * 0.37, v: 1 - 0.55 * (p.y * 0.5 + 0.5) }));
    const magnifier = (px, py) => {
      const x = px + 0.055, y = py - 0.065, d = Math.hypot(x, y);
      if (d < 0.275 && d > 0.222) return 0.5;                                                                                      // the rim
      const along = (x - y) / Math.SQRT2, across = Math.abs(x + y) / Math.SQRT2;
      if (along > 0.275 && along < 0.5 && across < (along < 0.32 ? 0.022 : 0.045)) return 0.32;                                       // the handle
      if (d < 0.198 && (inside(x, y, 0, 0.062, 0.072) || (inside(x, y, 0, -0.185, 0.135, 0.15) && y < -0.03))) return { tone: "fact" };   // the MP
      return null;
    };
    // The balance: beam and pans tip slowly from side to side (see tick). Parts: 0 stand, 1 beam, 2 left pan, 3 right pan.
    const balance = (x, y) => {
      if (inside(x, y, 0, 0.27, 0.04) || (Math.abs(x) < 0.017 && y < 0.27 && y > -0.3) || (y <= -0.29 && y > -0.345 && Math.abs(x) < 0.15)) return { tone: "fact", part: 0 };
      if (Math.abs(y - 0.215) < 0.017 && Math.abs(x) < 0.29) return { v: 0.8, part: 1 };
      for (const side of [-1, 1]) {
        const u = x - side * 0.27, t = (0.2 - y) / 0.25, v = side < 0 ? 0.22 : 0.62, part = side < 0 ? 2 : 3;
        if (t > 0 && t < 1 && Math.abs(Math.abs(u) - 0.115 * t) < 0.0125) return { v, part };
        if (y <= -0.05 && inside(u, y, 0, -0.05, 0.14, 0.105)) return { v, part };
      }
      return null;
    };
    const database = (px, py) => {
      const x = px * 1.14, y = py * 1.14 - 0.06;
      for (let i = 0; i < 3; i++) {
        const top = 0.25 - i * 0.215;
        if (i === 0 && inside(x, y, 0, top, 0.27, 0.085)) return 1;
        const upper = top - 0.115 * Math.sqrt(Math.max(0, 1 - (x / 0.27) ** 2)), lower = upper - 0.15;
        if (Math.abs(x) <= 0.27 && y < upper - (i ? 0 : 0.012) && y > lower) return 0.72 - i * 0.28;
      }
      return null;
    };
    const fillShape = (test, n) => {
      const make = (s) => { const out = []; for (let y = -0.4, r = 0; y < 0.4; y += s * 0.866, r++) for (let x = -0.4 + (r % 2 ? s / 2 : 0); x < 0.4; x += s) { const v = test(x, y); if (v !== null) out.push(typeof v === "object" ? { x, y, ...v } : { x, y, v }); } return out; };
      let lo = 0.008, hi = 0.08; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (make(m).length > n) lo = m; else hi = m; }
      return make(hi).map((p) => ({ ...p, r: SPOT * hi }));
    };
    F.papers.pts = [euro(each), ...[magnifier, balance, database].map((shape) => fillShape(shape, each))].flatMap((e, i) =>
      e.map((p) => { const cx = i % 2 ? 0.52 : -0.52, cy = i < 2 ? 0.5 : -0.52; return { x: cx + p.x, y: cy + p.y, z: 0, r: p.r, v: p.v, tone: p.tone, bx: p.x, by: p.y, cx, cy, paper: i, part: p.part }; }));
    mix.papers = shuffled(F.papers.pts.length);
    // The @ sign: the outer ring from its open end round to the right, the hook, the stem, and the bowl of the "a".
    const pen = [], arc = (cx, r0, from, to) => { for (let i = 0; i <= 120; i++) { const a = (lerp(from, to, i / 120) * Math.PI) / 180; pen.push([cx + r0 * Math.cos(a), r0 * Math.sin(a)]); } };
    const bend = (a, b, c, d) => { for (let i = 0; i <= 30; i++) { const t = i / 30, u = 1 - t; pen.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } };
    arc(0, 0.35, -56, -360); bend([0.35, 0], [0.35, -0.11], [0.315, -0.165], [0.255, -0.165]); bend([0.255, -0.165], [0.19, -0.165], [0.16, -0.12], [0.16, -0.05]); bend([0.16, -0.05], [0.16, 0.02], [0.16, 0.1], [0.16, 0.165]); arc(0, 0.16, 0, 360);
    F.at.pts = fillShape((x, y) => (pen.some(([a, b]) => (x - a) ** 2 + (y - b) ** 2 < 0.0011) ? (y + 0.385) / 0.77 : null), 1300).map((p) => ({ ...p, x: p.x * 2.45, y: p.y * 2.45, z: 0, r: p.r * 2.45 }));
    mix.at = shuffled(F.at.pts.length);
  };

  // Heidelberg to London to Berlin to Oxford.
  F.route = (() => {
    const place = (lon, lat) => [(lon - 6.1) * 0.119, (lat - 51.1) * 0.26 - 0.26];
    const H = place(8.69, 49.41), L = place(-0.12, 51.51), B = place(13.4, 52.52), O = place(-1.26, 51.75);
    O[0] -= 0.04; O[1] += 0.06;
    const legs = [[H, L, 0.42], [L, B, 0.62], [B, O, 0.88]], stops = [H, L, B, O];
    const pts = Array.from({ length: MPS }, (_, i) => {
      if (i < 240) {
        const s = i % 4, k = (i / 4) | 0, R = 0.0125 * Math.sqrt(k + 0.5), a = k * 2.39996;
        return { x: stops[s][0] + Math.cos(a) * R, y: stops[s][1] + Math.sin(a) * R, z: 0, r: 0.8, v: 0.04 + 0.32 * s };
      }
      return { leg: i % 3, u: rand(), jx: (rand() - 0.5) * 0.05, jy: (rand() - 0.5) * 0.05, r: 0.72, x: 0, y: 0, z: 0, v: 0 };
    });
    const flow = (p) => {
      const u = (p.u + clock * 0.045) % 1, [a, b, h] = legs[p.leg], s = Math.sin(Math.PI * u);
      p.x = lerp(a[0], b[0], u) + p.jx * s; p.y = lerp(a[1], b[1], u) + h * s + p.jy * s; p.v = 0.04 + 0.32 * (p.leg + u);
    };
    return { pts, flow, cam: { ...flat, zoom: 0.94 }, sway: 0.03, extra: (u) => {
      const o = { a: u, align: "center" };
      write("Heidelberg", H[0], H[1] - 0.19, o); write("London", L[0] + 0.03, L[1] - 0.19, o);
      write("Berlin", B[0], B[1] - 0.19, o); write("Oxford", O[0] - 0.02, O[1] + 0.15, o);
    } };
  })();

  // An @ sign, drawn as strokes (see buildPapers).
  F.at = { pts: F.chamber.pts, cam: { ...flat, zoom: 0.9 }, sway: 0.08 };
  const glyph = (sign, count) => {                      // points inside a character, from -1 to 1
    const S = 400, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.font = `700 ${S * 0.95}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(sign, S / 2, S / 2);
    const d = g.getImageData(0, 0, S, S).data;
    const sample = (step) => {
      const out = [];
      for (let y = 0, row = 0; y < S; y += step * 0.866, row++) for (let x = row % 2 ? step / 2 : 0; x < S; x += step) if (d[((y | 0) * S + (x | 0)) * 4 + 3] > 128) out.push([x, y]);
      return out;
    };
    let lo = 3, hi = 24;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sample(m).length > count) lo = m; else hi = m; }
    const s = sample(hi);
    const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(x1 - x0, y1 - y0);
    return s.map(([x, y]) => ({ r: (SPOT * hi * 2) / w, x: ((x - (x0 + x1) / 2) / w) * 2, y: (-(y - (y0 + y1) / 2) / w) * 2 }));
  };

  const buildSigns = () => {
    const pound = glyph("£", 1200).map((p) => [p.x * 0.4, p.y * 0.4 - 0.2]);              // coins that spell out a pound sign
    F.sack.coins.forEach((c) => { if (pound.some(([x, y]) => Math.hypot(x - c.sx, y - c.sy) < 0.02)) c.tone = "fact"; });
    buildPapers(); wake();
  };

  /* ---------- State ---------- */
  // stage 0: question 1, 1: its answer, 2: question 2, 3: its answer
  let stage = 0, share = 50, income = 10000, played = false, playedIncome = false, year = 2005, yearPlaying = false, yearSeen = false;
  const shareFar = () => Math.abs(share - SHARE.actual) > SHARE.close, farOff = () => played && shareFar();
  const incomeFar = () => (100 * Math.abs(income - INCOME.actual)) / INCOME.actual > INCOME.close;
  const LAST = 2025.999;                               // the end of 2025
  const gameFigure = () => ["chamber", "shares", "sack", "incomes"][stage];

  const P = Array.from({ length: N }, () => ({
    x: 0, y: 0, z: 0, c: [0, 0, 0], a: 0, r: 1, sx: 0, sy: 0, sz: 0, sc: [0, 0, 0], sa: 0, sr: 1,
    delay: rand() * 0.45, wx: rand() - 0.5, wy: rand() - 0.5, wz: rand() - 0.5,
  }));
  const mix = {}; Object.keys(F).forEach((k) => (mix[k] = shuffled(F[k].pts.length)));
  let current = "chamber", started = 0, clock = 0, last = 0, W = 0, H = 0, dpr = 1, unit = 1, ox = 0, oy = 0, project = null;
  const cam = { ...F.chamber.cam, sway: F.chamber.sway }, mouse = { x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999 }, LENGTH = 1.7;

  const go = (name) => {
    if (name === current || !F[name]) return;
    P.forEach((p) => { p.sx = p.x; p.sy = p.y; p.sz = p.z; p.sc = p.c.slice(); p.sa = p.a; p.sr = p.r; });
    current = name; started = performance.now(); if (F[name].enter) F[name].enter(); wake();
  };

  /* ---------- Lines and labels on top of the points ---------- */
  const write = (text, x, y, o = {}) => {
    const [X, Y] = project(x, y, 0), base = clamp(unit * 0.043, 10.5, 15.5) * (o.big ? 1.12 : o.small ? 0.9 : 1);
    ctx.globalAlpha = o.a === undefined ? 1 : o.a;
    ctx.font = `${o.soft ? 400 : 600} ${base}px ${FONT}`;
    ctx.textAlign = o.align || "left"; ctx.textBaseline = o.mid ? "middle" : o.top ? "top" : "alphabetic";
    const w = ctx.measureText(text).width, left = o.align === "center" ? w / 2 : o.align === "right" ? w : 0;
    const x1 = clamp(X, 6 + left, Math.max(6 + left, W - 6 - (w - left)));
    if (o.plate) { ctx.fillStyle = theme.back; ctx.beginPath(); ctx.rect(x1 - left - base * 0.35, Y - base * 0.68, w + base * 0.7, base * 1.36); ctx.fill(); }
    if (o.halo) { ctx.lineJoin = "round"; ctx.lineWidth = base * 0.42; ctx.strokeStyle = theme.back; ctx.strokeText(text, x1, Y); }
    ctx.fillStyle = o.colour || (o.soft ? theme.soft : theme.text); ctx.fillText(text, x1, Y); ctx.globalAlpha = 1;
    return w;
  };
  const stroke = (line, a = 1, width = 2, dash = [], colour = theme.text) => {
    ctx.globalAlpha = a; ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); line.forEach(([x, y], i) => { const [X, Y] = project(x, y, 0); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  };
  const area = (corners, a) => {                       // furniture in the chamber
    ctx.globalAlpha = a; ctx.beginPath(); corners.forEach(([x, y, z], i) => { const [X, Y] = project(x, y, z); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath();
    ctx.fillStyle = "#16181e"; ctx.fill(); ctx.strokeStyle = "#565964"; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = 1;
  };
  const curve = (x0, x1, height, u) => {
    stroke([[x0, BASE], [1, BASE]], u, 1.5, [], theme.soft);
    const n = Math.max(2, Math.round(160 * clamp(u * 1.4, 0, 1)));
    stroke(Array.from({ length: n }, (_, i) => { const t = i / 159; return [lerp(x0, x1, t), height(t)]; }), 1, 2.5);
  };
  const rgb = (c) => `rgb(${c.map(Math.round).join(",")})`;
  const marks = (u, ax, answer, bx, belief, yx, yy, you) => {
    const a = clamp(u * 2 - 0.6, 0, 1), b = clamp(u * 2 - 0.9, 0, 1), c = clamp(u * 3 - 2, 0, 1), top = 0.8, second = 0.68;
    const fact = rgb(theme.fact);
    stroke([[ax, lerp(top, BASE, a) - 0.02], [ax, top - 0.02]], a, 8, [], theme.back);
    stroke([[ax, top - 0.02], [ax, lerp(top, BASE, a)]], a, 4, [], fact);
    stroke([[bx, second - 0.02], [bx, lerp(second, BASE, b)]], b, 2.5, [5, 7], theme.text);
    write(answer, ax, top, { a, align: "center", colour: fact, big: true });
    write(belief, bx, second, { a: b, align: "center", halo: true });
    if (!c) return;
    const [X, Y] = project(yx, yy, 0), R = clamp(unit * 0.03, 6, 10);
    ctx.globalAlpha = c; ctx.fillStyle = theme.back; ctx.beginPath(); ctx.arc(X, Y, R * 1.45 * c, 0, TAU); ctx.fill();
    ctx.fillStyle = theme.text; ctx.beginPath(); ctx.arc(X, Y, R * c, 0, TAU); ctx.fill();
    write(you, yx, yy + 0.075, { a: c, align: "center", halo: true, big: true });
  };
  const measure = (u, a, b, text) => {
    const v = clamp(u * 3 - 2, 0, 1); if (!v) return;
    const y = BASE - 0.21, end = lerp(a, b, v);
    stroke([[a, y], [end, y]], v, 3); stroke([[a, y - 0.025], [a, y + 0.025]], v, 3); stroke([[end, y - 0.025], [end, y + 0.025]], v, 3);
    write(text, (a + b) / 2, y - 0.05, { a: v, align: "center", top: true, big: true });
  };

  /* ---------- Drawing ---------- */
  const resize = () => {
    const box = canvas.getBoundingClientRect(), css = getComputedStyle(canvas.parentElement);
    W = box.width; H = canvas.parentElement.clientHeight - parseFloat(css.paddingTop); dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr; wake();
  };
  const draw = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!paused) clock += dt;
    const f = F[current], n = f.pts.length, t = paused ? 99 : (now - started) / 1000, k = paused ? 1 : 1 - Math.exp(-dt * 3.2);
    if (yearPlaying && current === "germany" && t > 1.6) { setYear(Math.min(LAST, year + dt * 2.4)); if (year >= LAST) { yearPlaying = false; showPlay(); } }

    ["yaw", "pitch", "zoom"].forEach((q) => (cam[q] = lerp(cam[q], f.cam[q], k)));
    cam.sway = lerp(cam.sway, f.sway, k); mouse.x = lerp(mouse.x, mouse.tx, k); mouse.y = lerp(mouse.y, mouse.ty, k);
    const loose = f.cam.pitch ? 1 : 0.35;                                   // charts stay nearly still
    const yaw = cam.yaw + Math.sin(clock * 0.22) * cam.sway + (paused ? 0 : mouse.x * 0.16 * loose), pitch = cam.pitch + (paused ? 0 : mouse.y * 0.09 * loose);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), small = W < 700 && H < 520;
    unit = Math.min(W / (small ? 2.16 : 2.36), H / (small ? 2.0 : 2.3)) * cam.zoom;
    ox = W * (small ? 0.5 : 0.52); oy = H * (small ? 0.48 : 0.52); const dot = unit * 0.0148;
    project = (x, y, z) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cp - Z * sp, D = y * sp + Z * cp, q = 3.6 / (3.6 + D); return [ox + X * q * unit, oy - Y * q * unit, q, D]; };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (f.tick) f.tick(dt, t);
    if (f.under) { const a = paused ? 1 : clamp((t - 0.9) / 0.8, 0, 1); if (a > 0) f.under(a); }
    const list = [], order = mix[current];
    for (let i = 0; i < N; i++) {
      const p = P[i], at = order[i % n], g = f.pts[at], show = i < n ? (g.a === undefined ? 1 : g.a) : 0;
      if (g.leg !== undefined && i < n) f.flow(g);
      const e = ease(clamp((t - p.delay) / (LENGTH - 0.45), 0, 1)), swirl = Math.sin(Math.PI * e) * 0.4;
      p.x = lerp(p.sx, g.x, e) + p.wx * swirl; p.y = lerp(p.sy, g.y, e) + p.wy * swirl; p.z = lerp(p.sz, g.z, e) + p.wz * swirl * 1.6;
      p.a = lerp(p.sa, show, e); p.r = lerp(p.sr, g.r, e);
      const c = f.colour ? f.colour(at) : colourOf(g);
      for (let j = 0; j < 3; j++) p.c[j] = lerp(p.sc[j], c[j], e);
      if (p.a < 0.02) continue;
      let [X, Y, q, D] = project(p.x, p.y, p.z);
      if (!paused && !f.calm) {                                             // points give way to the pointer
        const dx = X - mouse.px, dy = Y - mouse.py, d = Math.hypot(dx, dy);
        if (d < 80 && d > 0.1) { const push = Math.pow(1 - d / 80, 2) * 22; X += (dx / d) * push; Y += (dy / d) * push; }
      }
      list.push([D, X, Y, dot * p.r * q * q, p.c, p.a]);
    }
    list.sort((a, b) => b[0] - a[0]);
    for (const [D, X, Y, r, c, a] of list) {
      ctx.globalAlpha = a * clamp(1.05 - D * 0.35, 0.45, 1); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
      ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const u = paused ? 1 : clamp((t - 1.25) / 1.1, 0, 1);
    if (f.extra && u > 0) f.extra(u);
  };
  let frame = 0;
  const loop = (now) => { frame = 0; draw(now); if (!paused) wake(); };
  function wake() { if (!frame) frame = requestAnimationFrame(loop); }

  /* ---------- Scrolling ---------- */
  const sections = [...document.querySelectorAll("[data-figure]")], navLinks = [...document.querySelectorAll(".top nav a")], cover = $("scale-cover");
  let activeId = "top";
  const onScroll = () => {
    const line = innerHeight * (innerWidth <= 860 ? 0.68 : 0.55), max = root.scrollHeight - innerHeight, y = scrollY;
    cover.style.transform = `scaleX(${1 - clamp(y / Math.max(max, 1), 0, 1)})`;
    document.body.classList.toggle("scrolled", y > innerHeight * 0.5);
    let active = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) active = s;
    if (y >= max - 4 && max > 0) active = sections[sections.length - 1];
    activeId = active.id;
    go(activeId === "top" ? gameFigure() : active.dataset.figure);
    if (activeId === "germany" && !yearSeen) { yearSeen = true; if (paused) setYear(LAST); else playYears(); }
    navLinks.forEach((a) => (a.hash === "#" + (["question", "germany"].includes(activeId) ? "research" : activeId) ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { resize(); onScroll(); });
  if (matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", (e) => {
      const b = canvas.getBoundingClientRect(); mouse.px = e.clientX - b.left; mouse.py = e.clientY - b.top;
      mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
    root.addEventListener("pointerleave", () => { mouse.px = mouse.py = -999; });
  }

  /* ---------- The two questions ---------- */
  const fill = (r) => r.style.setProperty("--fill", ((r.value - r.min) / (r.max - r.min)) * 100 + "%");
  const verdict = (guess, truth, gap) => (guess === truth ? "You were exactly right." : `You were ${percentOff(guess, truth)}: ${gap} too ${guess > truth ? "high" : "low"}.`);
  const respondents = (list) => list.reduce((a, b) => a + b, 0);
  const shareCloser = () => {                          // % of respondents whose guess was further off than the visitor's
    const all = respondents(SHARE.counts), n = SHARE.counts.reduce((a, c, v) => a + (Math.abs(v - SHARE.actual) > Math.abs(share - SHARE.actual) ? c : 0), 0);
    return n === 0 ? 0 : n === all ? 100 : clamp(Math.round((100 * n) / all), 1, 99);
  };
  const compare = (id, percent) => {
    const el = $(id), b = document.createElement("b"); b.textContent = percent + "%";
    if (percent === 0) el.textContent = "Every respondent came at least as close.";
    else if (percent === 100) el.textContent = "You were closer than every single respondent.";
    else el.replaceChildren("You were closer than ", b, " of respondents.");
  };
  const onShare = () => { share = +$("share").value; fill($("share")); $("share-out").textContent = `${share}%, or ${seats(share)} MPs`; wake(); };
  const onIncome = () => {                              // the slider is logarithmic: steps of £25 below £1,000, two digits above
    const raw = INCOME.min * Math.pow(INCOME.max / INCOME.min, $("income").value / 400), step = raw < 1000 - 1e-6 ? 25 : Math.pow(10, Math.floor(Math.log10(raw) + 1e-9) - 1);
    income = Math.round(raw / step) * step; fill($("income"));
    $("income-out").textContent = pounds(income) + " a month"; $("income").setAttribute("aria-valuetext", pounds(income) + " a month"); wake();
  };
  const show = (s, focus) => {
    stage = s;
    ["q1", "a1", "q2", "a2"].forEach((id, i) => ($(id).hidden = i !== s));
    if (activeId === "top") go(gameFigure());
    if (focus) $(focus).focus({ preventScroll: true });
    wake();
  };
  $("share").addEventListener("input", onShare); $("income").addEventListener("input", onIncome);
  $("q1").addEventListener("submit", (e) => {
    e.preventDefault(); played = true;
    $("a1-text").textContent = verdict(share, SHARE.actual, `${Math.abs(share - SHARE.actual)} point${Math.abs(share - SHARE.actual) === 1 ? "" : "s"}`);
    compare("a1-rank", shareCloser()); story(); show(1, "a1");
  });
  $("q2").addEventListener("submit", (e) => {
    e.preventDefault(); playedIncome = true;
    $("a2-text").textContent = verdict(income, INCOME.actual, pounds(Math.abs(income - INCOME.actual)));
    compare("a2-rank", INCOME.closer[$("income").value]); story(); show(3, "a2");
  });
  $("next").addEventListener("click", () => show(2, "income"));

  // The gap section speaks to the visitor's own guess when it was far off, else to the survey average.
  const story = () => {
    const far = farOff(), typical = `the typical guess in my survey was ${SHARE.typical}%`, real = `In 2025, there were about ${seats(SHARE.actual)}, or ${SHARE.actual}%.`;
    $("gap-title").textContent = far ? `You were ${percentOff(share, SHARE.actual)}` : `The typical guess was ${percentOff(SHARE.typical, SHARE.actual)}`;
    let s = !played ? `Half of the people in my survey thought that ${SHARE.typical}% or more of British MPs had a second job. The real figure for 2025 is ${SHARE.actual}%.`
      : !far ? `You came close, which is rare. Half of the people in my survey thought that ${SHARE.typical}% or more of MPs had a second job. The real figure for 2025 is ${SHARE.actual}%.`
      : share > SHARE.actual ? `You pictured ${seats(share)} MPs with a second job. ${real} You are not alone: ${typical}.`
      : `You pictured ${seats(share)} MPs with a second job. ${real} Most people err the other way: ${typical}.`;
    if (playedIncome && incomeFar()) {
      const worse = far && Math.abs(income - INCOME.actual) / INCOME.actual > Math.abs(share - SHARE.actual) / SHARE.actual;
      s += ` On their income, you were ${worse ? "even further off: " + percentOff(income, INCOME.actual).replace(" off", "") : percentOff(income, INCOME.actual)}.`;
    }
    $("gap-text").textContent = s;
  };

  /* ---------- Germany: the year slider ---------- */
  function setYear(v) {
    year = v; const y = Math.floor(v), r = $("year"), all = Object.values(REFORMS);
    const full = all.filter(([, s]) => s && s <= y).length, some = all.filter(([w]) => w && w <= y).length - full;
    r.value = y; fill(r); $("year-out").textContent = y; $("n-none").textContent = all.length - some - full; $("n-some").textContent = some; $("n-full").textContent = full; wake();
  }
  const showPlay = () => ($("play").textContent = yearPlaying ? "Stop" : "Replay");
  function playYears() { setYear(2005); yearPlaying = true; showPlay(); wake(); }
  $("year").addEventListener("input", () => { yearPlaying = false; showPlay(); setYear(+$("year").value + 0.999); });
  $("play").addEventListener("click", () => {
    if (yearPlaying) { yearPlaying = false; showPlay(); return; }
    if (paused) { setYear(LAST); return; }
    playYears();
  });

  /* ---------- Working papers: point at one to light up its emblem ---------- */
  document.querySelectorAll("[data-paper]").forEach((el) => {
    const on = () => { pointed = +el.dataset.paper; wake(); }, out = () => { pointed = -1; wake(); };
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") on(); }); el.addEventListener("pointerleave", out);
    el.addEventListener("focusin", on); el.addEventListener("focusout", out);
  });

  /* ---------- Motion switch ---------- */
  const motion = $("motion"), showMotion = () => { motion.textContent = paused ? "Play motion" : "Pause motion"; };
  motion.addEventListener("click", () => {
    paused = !paused; last = performance.now(); if (!paused) started = last - 9000;
    if (paused && yearPlaying) { yearPlaying = false; setYear(LAST); showPlay(); } showMotion(); wake();
  });
  reduced.addEventListener("change", () => { paused = reduced.matches; showMotion(); wake(); });

  /* ---------- Start: the points fly in and take their seats ---------- */
  P.forEach((p) => {
    const a = rand() * TAU, R = 1.6 + rand() * 1.6;
    p.x = p.sx = Math.cos(a) * R; p.y = p.sy = Math.sin(a) * R; p.z = p.sz = (rand() - 0.5) * 3; p.c = theme.dim.slice(); p.sc = theme.dim.slice();
  });
  started = last = performance.now();
  showMotion(); onShare(); onIncome(); setYear(2005); story(); resize(); onScroll();
  if (document.fonts && document.fonts.load) document.fonts.load(`700 40px "IBM Plex Mono"`).then(buildSigns, buildSigns); else buildSigns();
})();
