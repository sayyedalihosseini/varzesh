/* Faceless people drawn as flat shapes from a small skeleton. An exercise is a list of poses, about 1 KB.
   Box: 400 x 400, floor at y = 350 before framing.
   Arms: e = elbow, h = wrist, a = finger angle (0 = right, 90 = down). Shoulders come from the body.
   Head: tilt (deg around the neck), yaw (-1..1 turn), pitch (0..1 looking down), dx (slide).
   Side view faces right and has a free spine and free legs, for lying and all-fours poses.
   Top view is the front body lying on a mat, seen from above, with free legs (k = knee, f = ankle, t = toes).
   Framing per exercise: fit = [scale, centre x, floor y] (front, side) or [scale, centre y, turn] (top); mirror flips it.
   Women always wear long sleeves, a closed neckline and long trousers. */
(function () {
  // c = [main, shade]. sleeve: how far the sleeve runs (1 = elbow, 2 = wrist)
  const man = { k: 1, sh: 52, body: 'm', sleeve: .62 }, woman = { k: .89, sh: 45, body: 'w', sleeve: 1.88 };
  const WHO = {
    omid:   { ...man, hair: 'short', hairC: ['#9EA4A8', '#858B90'], shirt: ['#C8B697', '#AD9A7B'], pants: ['#7A5545', '#614235'], shoe: ['#F1F0EC', '#BDBDB9'] },
    bahram: { ...man, hair: 'swept', beard: true, hairC: ['#E3E2DD', '#C7C6C0'], shirt: ['#24506A', '#1A3D52'], pants: ['#262D3B', '#1A202B'], shoe: ['#D9694A', '#F3EDE4'] },
    kaveh:  { ...man, hair: 'short', hairC: ['#4A3127', '#38241C'], shirt: ['#E9E4D8', '#CBC5B6'], pants: ['#3F5548', '#2F4136'], shoe: ['#2A2B2E', '#E6E4DF'] },
    mina:   { ...woman, hair: 'bob', hairC: ['#B3B5B8', '#96999D'], shirt: ['#A84A5E', '#8B3A4C'], pants: ['#352F47', '#262135'], shoe: ['#F1F0EC', '#C4C1BC'] },
    zari:   { ...woman, hair: 'bun', hairC: ['#3D2A24', '#2C1D18'], shirt: ['#2F7F79', '#23635F'], pants: ['#23393F', '#182A2F'], shoe: ['#E9B44C', '#F5EFE2'] },
    parvin: { ...woman, hair: 'pony', hairC: ['#7B4A30', '#603822'], shirt: ['#D9A441', '#B98730'], pants: ['#5B4636', '#453428'], shoe: ['#F1F0EC', '#C4C1BC'] }
  };
  const SKIN = ['#F3CFB8', '#DFB097'], NECK = '#EAC1A8';
  const SCENE = {
    night: { bg: '#2E4E5B', mat: '#D8CCBA', mark: '#FFE3B8' }, sage: { bg: '#86B2A1', mat: '#527A6C', mark: '#7E2A20' },
    sea: { bg: '#15586C', mat: '#83A44B', mark: '#FFE3B8' }, honey: { bg: '#E2BE73', mat: '#73795B', mark: '#8A2E22' },
    clay: { bg: '#C67F66', mat: '#8E342C', mark: '#FFF0DC' }, sky: { bg: '#B9CDD8', mat: '#53718A', mark: '#A33225' }
  };

  const BASE = {
    front: {
      head: { tilt: 0, yaw: 0, pitch: 0, dx: 0 }, force: 0,
      L: { e: [126, 248], h: [143, 306], a: 68 }, R: { e: [274, 248], h: [257, 306], a: 112 }
    },
    side: {
      head: { tilt: 0, yaw: 1, pitch: 0, dx: 0 }, force: 0, belly: 0,
      spine: [[160, 302], [163, 244], [172, 192], [180, 168]],
      L: { e: [184, 258], h: [232, 292], a: 14 }, R: { e: [182, 258], h: [240, 289], a: 14 },
      legL: { k: [276, 320], f: [150, 338], t: [112, 345] }, legR: { k: [284, 316], f: [158, 336], t: [122, 344] }
    },
    top: {
      head: { tilt: 0, yaw: 0, pitch: 0, dx: 0 }, force: 0,
      L: { e: [128, 254], h: [114, 326], a: 94 }, R: { e: [272, 254], h: [286, 326], a: 86 },
      legL: { k: [180, 372], f: [174, 410], t: [172, 440] }, legR: { k: [220, 372], f: [226, 410], t: [228, 440] }
    }
  };

  /* ---------- geometry ---------- */
  const n = v => Math.round(v * 10) / 10;
  const mix = (a, b, k) => {
    if (typeof a === 'number') return a + (b - a) * k;
    if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], k));
    const o = {}; for (const key in a) o[key] = mix(a[key], b[key], k); return o;
  };
  const ease = k => (1 - Math.cos(Math.PI * k)) / 2;
  const full = (view, p) => {
    const b = BASE[view], o = {};
    for (const key in b) o[key] = Array.isArray(b[key]) || typeof b[key] !== 'object' ? (p[key] === undefined ? b[key] : p[key]) : { ...b[key], ...(p[key] || {}) };
    return o;
  };
  const at = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

  // tapered limb piece: two circles joined by their tangents. flat = cut end (sleeve, trouser hem)
  function piece(a, ra, b, rb, flat) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < Math.abs(ra - rb) + .1) return `M${n(a[0] - ra)} ${n(a[1])}a${ra} ${ra} 0 1 0 ${2 * ra} 0a${ra} ${ra} 0 1 0 ${-2 * ra} 0Z`;
    const th = Math.atan2(b[1] - a[1], b[0] - a[0]), ph = Math.acos((ra - rb) / d);
    const p = (c, r, t) => `${n(c[0] + r * Math.cos(t))} ${n(c[1] + r * Math.sin(t))}`;
    const end = flat ? `Q${p(b, 4, th)} ` : `A${n(rb)} ${n(rb)} 0 ${ph > Math.PI / 2 ? 1 : 0} 0 `;
    return `M${p(a, ra, th + ph)}L${p(b, rb, th + ph)}${end}${p(b, rb, th - ph)}L${p(a, ra, th - ph)}A${n(ra)} ${n(ra)} 0 ${ph < Math.PI / 2 ? 1 : 0} 0 ${p(a, ra, th + ph)}Z`;
  }
  // smooth closed curve through points
  function blob(pts) {
    const L = pts.length; let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
    for (let i = 0; i < L; i++) {
      const a = pts[(i + L - 1) % L], b = pts[i], c = pts[(i + 1) % L], e = pts[(i + 2) % L];
      d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
    }
    return d + 'Z';
  }
  // smooth tube along a spine, given front and back thickness at each point
  function tube(pts, front, back) {
    const left = [], right = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      left.push([p[0] + nx * front[i], p[1] + ny * front[i]]); right.unshift([p[0] - nx * back[i], p[1] - ny * back[i]]);
    });
    return blob([...left, ...right]);
  }
  const fill = (d, c) => [].concat(d).map(x => `<path d="${x}" fill="${c}"/>`).join('');
  // move every point of a path (paths here only use M, L, C, Q, Z with absolute points)
  const move = (d, f) => d.replace(/(-?[\d.]+)[ ,]?(-?[\d.]+)/g, (m, x, y) => { const p = f(+x, +y); return ` ${n(p[0])} ${n(p[1])}`; });
  const turn = (d, x, y, deg, kx = 1, ky = kx, ox = 0, oy = 0) => {
    const c = Math.cos(deg * Math.PI / 180), z = Math.sin(deg * Math.PI / 180);
    return move(d, (a, b) => { const u = (a + ox) * kx, v = (b + oy) * ky; return [x + u * c - v * z, y + u * z + v * c]; });
  };
  const soft = pts => { // closed smooth line through many points
    const L = pts.length, m = (a, b) => `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
    let d = `M${m(pts[L - 1], pts[0])}`;
    pts.forEach((p, i) => { d += `Q${n(p[0])} ${n(p[1])} ${m(p, pts[(i + 1) % L])}`; });
    return d + 'Z';
  };
  const along = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) / l * d, a[1] + (b[1] - a[1]) / l * d]; };
  const level = (prof, t) => { // body thickness at t: a smooth curve through the measured stations
    const L = prof.length - 1;
    if (t <= prof[0][0]) return prof[0].slice(1);
    if (t >= prof[L][0]) return prof[L].slice(1);
    let i = 1; while (t > prof[i][0]) i++;
    const slope = (q, j) => { const a = prof[Math.max(0, q - 1)], b = prof[Math.min(L, q + 1)]; return (b[j] - a[j]) / (b[0] - a[0]); };
    const a = prof[i - 1], b = prof[i], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    return [1, 2].map(j => (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * slope(i - 1, j) + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * slope(i, j));
  };
  // outline around a centre line P(t), with a different thickness on each side
  function skin(P, prof, t0, t1, { k = 1, grow = 0, swap = false, cap = false, N = 26 } = {}) {
    const left = [], right = []; let first;
    for (let i = 0; i <= N; i++) {
      const t = t0 + (t1 - t0) * i / N, p = P(t), a = P(t - .03), b = P(t + .03), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; let [u, v] = level(prof, t).map(r => r * k + grow); if (swap) [u, v] = [v, u];
      if (!i) first = { p, dx, dy, u, v };
      left.push([p[0] - dy * u, p[1] + dx * u]); right.push([p[0] + dy * v, p[1] - dx * v]);
    }
    const start = [];
    if (cap) for (let i = 1; i < 6; i++) {
      const g = Math.PI * i / 6, r = mix(first.v, first.u, i / 6), c = -Math.cos(g) * r, z = Math.sin(g) * r;
      start.push([first.p[0] - first.dy * c - first.dx * z, first.p[1] + first.dx * c - first.dy * z]);
    }
    else { start.push(right[0], left[0]); }
    const end = [left[N], right[N]];
    return soft([...start, ...left, ...end, ...right.reverse()]);
  }
  const knob = (p, q) => piece(p, q, [p[0] + .05, p[1]], q);
  const J = .15;
  const bone = (a, b, c) => t => { // a-b-c with a rounded joint at b
    if (t <= 1 - J) return at(a, b, t);
    if (t >= 1 + J) return at(b, c, t - 1);
    const u = (t - 1 + J) / (2 * J), p = at(a, b, 1 - J), q = at(b, c, J);
    return at(at(p, b, u), at(b, q, u), u);
  };
  const spline = pts => t => { // curve through the spine points, t = 0 .. pts.length - 1
    const i = Math.max(0, Math.min(pts.length - 2, Math.floor(t))), u = t - i, g = j => pts[Math.max(0, Math.min(pts.length - 1, j))];
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    if (t < 0) return at(b, c, t); if (t > pts.length - 1) return at(b, c, u);
    return [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u));
  };
  // soft shadow of one shape, only where it falls on another
  let ids = 0;
  const cast = (over, onto, c, dx = 0, dy = 6) => {
    const id = 'c' + (++ids);
    return `<clipPath id="${id}">${[].concat(onto).map(d => `<path d="${d}"/>`).join('')}</clipPath><g clip-path="url(#${id})"><g transform="translate(${dx} ${dy})">${fill(over, c)}</g></g>`;
  };

  /* ---------- the body, as thickness along each limb: [t, back or outer side, front or inner side] ---------- */
  const ARM = [[0, 16, 16], [.22, 16.5, 15], [.5, 13.5, 13.5], [.85, 10.5, 11], [1, 10.5, 10.5], [1.22, 12, 11.5], [1.5, 10, 9.5], [1.8, 7.2, 7], [2, 7, 7]];
  const LEG = [[0, 33, 27], [.18, 33, 28], [.45, 26, 27], [.75, 19.5, 22], [.96, 16, 18.5], [1.1, 16.5, 16], [1.32, 20.5, 13.5], [1.55, 17, 12.5], [1.8, 12, 11], [2, 10, 10]];
  const LEG_TOP = [[0, 25, 24], [.35, 25, 22], [.75, 20, 19], [1, 18, 17], [1.3, 18, 16], [1.6, 14, 13], [2, 10, 10]];
  const TORSO = {
    m: [[-.16, 32, 27], [.1, 31, 28], [.6, 24, 28], [1.1, 23, 28], [1.6, 27, 31], [2, 28, 28], [2.45, 23, 19], [3, 14, 13]],
    w: [[-.22, 34, 28], [.1, 31, 28], [.6, 23, 25], [1.1, 20, 25], [1.6, 23, 32], [1.95, 24, 28], [2.45, 20, 17], [3, 13, 12]]
  };

  function handPath(h, a, point, flip, k) {
    const d = point
      ? 'M-5-6.8C4-8.5 11-9.5 17-9.2L44-7.6C49-7 49-1.8 44-1.6L26-1.2C30 3 29 10 22 12.5C13 15 3 12-5 6.8ZM7 5C13 0 22 1 27 4C30 7 27 10 22 9.5L12 11Z'
      : 'M-5-6.8C4-8.6 12-10.5 20-10L38-7.2C42-6.6 42-4 39.500-3.600L45-2.400C48-1.600 47.500 1.400 44 1.500L42 1.600C44 3 43 5.400 40 5.300L37 5.400C37 7.800 34.500 8.600 32 8.400C24 10.800 15 11.200 8 9.400C4 8.600-1 7.600-5 6.800ZM2 6C7 13 13 18.500 21 20.500C26.500 21.500 28.500 17 24.500 14.600C19 12 16 9 13 4Z';
    return d.split(/(?<=Z)/).map(x => turn(x, h[0], h[1], a, k, flip ? -k : k));
  }
  function arm(s, j, w, o = {}) {
    const P = bone(s, j.e, j.h), k = w.k, swap = !!o.swap;
    const long = w.sleeve > 1.5;
    const c = o.far ? 1 : 0, skinC = SKIN[c], shirtC = w.shirt[c];
    const sleeve = (a, b, cap) => skin(P, ARM, a, b, { k, swap, cap, grow: long ? 2 : 3 }), bare = (a, b) => skin(P, ARM, a, b, { k, swap });
    const hand = handPath(j.h, j.a, o.point, o.flip, k);
    // upper and lower half are separate, so the other hand can lie between them
    const upper = long ? [[sleeve(0, 1.2, true), shirtC]] : [[bare(.3, 1.2), skinC], [sleeve(0, w.sleeve, true), shirtC]];
    const lower = long ? [[bare(1.6, 2.03), skinC], ...hand.map(d => [d, skinC]), [sleeve(.84, w.sleeve), shirtC], [sleeve(.6, 1.02), shirtC], [knob(P(1), 12 * k), shirtC]]
      : [[bare(.84, 2.03), skinC], [bare(.7, 1.02), skinC], [knob(P(1), 10 * k), skinC], ...hand.map(d => [d, skinC])];
    // the shadow starts below the shoulder, so no curve is drawn across the chest
    const shade = [long ? sleeve(.42, w.sleeve) : bare(.42, 2.03), ...hand];
    return { upper, lower, shade, all: [...upper, ...lower].map(x => x[0]) };
  }
  const drawArm = list => list.map(([d, c]) => fill(d, c)).join('');

  // f = ankle, t = toes. The sole is on the correct side in every pose, also when kneeling or lying.
  function shoe(f, t, w, far) {
    const deg = Math.atan2(t[1] - f[1], t[0] - f[0]) * 180 / Math.PI - 4, put = d => turn(d, f[0], f[1], deg, .92 * w.k);
    const up = far ? w.shoe[1] : w.shoe[0], sole = far ? w.shoe[0] : w.shoe[1];
    return fill(put('M-13 8L-13 13C-13 17-9 18-3 17.500L32 18C40 18 45 14 44 8Z'), sole) +
      fill(put('M-11-9C-14-3-15 4-14 11L43 12.500C46 7 42 3 35 1C26-2 18-7 11-10C4-12-4-11-11-9Z'), up);
  }
  function shoeTop(f, t, w) {
    const deg = Math.atan2(t[1] - f[1], t[0] - f[0]) * 180 / Math.PI, put = d => turn(d, f[0], f[1], deg, w.k);
    return fill(put('M-8-10C2-12 14-13 26-13C38-12 42-6 42 0C42 6 38 12 26 13C14 13 2 12-8 10Z'), w.shoe[1]) + fill(put('M-8-9C4-11 14-11 24-11C33-10 36-5 36 0C36 5 33 10 24 11C14 11 4 11-8 9Z'), w.shoe[0]);
  }

  /* ---------- heads: front and profile share their point order, so a turn is a true blend ---------- */
  const SKULL = {
    front: [[0, -36], [14, -32], [22.5, -21], [25, -10], [25.5, -4], [25.5, 5], [24.5, 11], [23.5, 15], [22.5, 18], [20.5, 22], [17.5, 26.5], [10.5, 33], [0, 36], [-10.5, 33], [-20.5, 22], [-24.5, 11], [-25.5, 2], [-22.5, -21], [-14, -32]],
    side: [[2, -36], [17, -31.5], [25, -20], [26.5, -10], [26, -5], [34, 5.5], [29, 9.5], [29.2, 14.5], [28.2, 17.5], [28.6, 21], [26.6, 25], [26.5, 31], [17, 35.5], [5, 31], [-7, 23], [-17, 20], [-30, 1], [-31, -17], [-17, -32]]
  };
  const CAP = [[-20, 23], [-32.5, 3], [-33.5, -19], [-15, -40]];
  const HAIR = { // inner = first point of the hairline
    short: { inner: 7,
      front: [[-26, 0], [-28.5, -17], [-20, -36], [-2, -43], [19, -38], [28.5, -18], [26, 0], [23, -9], [19.5, -20], [7, -24], [-8, -22], [-19, -19], [-23, -9]],
      side: [...CAP, [8, -43], [25, -36], [29, -24], [21, -23], [14, -18], [11, -5], [5, 2], [-2, -3], [-11, 17]] },
    swept: { inner: 7,
      front: [[-26, 2], [-28, -15], [-22, -34], [-3, -42], [17, -40], [28, -20], [26, 2], [23.5, -6], [20, -19], [12, -29], [-4, -27], [-19, -21], [-23, -7]],
      side: [...CAP, [6, -43], [20, -37], [22, -29], [14, -26], [10, -17], [9, -3], [4, 3], [-3, -2], [-11, 17]] },
    tied: { inner: 7,
      front: [[-25.5, 2], [-28, -16], [-19, -35], [0, -41], [19, -35], [28, -16], [25.5, 2], [22.5, -8], [17, -21], [4, -28], [-6, -27], [-17, -21], [-22.5, -8]],
      side: [...CAP, [6, -41], [21, -34], [26, -24], [19, -25], [12, -18], [7, -7], [1, 2], [-6, 8], [-12, 20]] },
    bob: { inner: 9,
      front: [[-24, 31], [-34, 9], [-32, -19], [-18, -38], [0, -43], [18, -38], [32, -19], [34, 9], [24, 31], [20, 17], [22, -2], [15, -19], [4, -28], [-13, -18], [-22, -2], [-20, 17]],
      side: [[-21, 34], [-36, 14], [-35, -16], [-19, -37], [0, -43], [17, -38], [27, -28], [27, -21], [21, -19], [15, -13], [10, -4], [8, 8], [8, 19], [4, 28], [-3, 34], [-11, 37]] }
  };
  const BACK_HAIR = { front: [[-23, 34], [-33, 6], [0, -38], [33, 6], [23, 34], [0, 30]], side: [[-22, 37], [-36, 8], [-8, -36], [6, 0], [2, 34], [-10, 39]] };
  const PONY = { front: [[14, -10], [30, 2], [36, 26], [33, 52], [26, 62], [24, 40], [18, 16]], side: [[-24, -22], [-40, -18], [-50, 6], [-47, 36], [-38, 52], [-36, 26], [-28, 4]] };
  const BEARD = {
    front: [[-25.5, 0], [-25, 14], [-18, 29], [-9, 36.5], [0, 38.5], [9, 36.5], [18, 29], [25, 14], [25.5, 0], [20, 12], [10, 15], [0, 13.5], [-10, 15], [-20, 12]],
    side: [[2, -4], [-3, 10], [-3, 24], [8, 34], [18, 38], [27, 35], [28.5, 28], [27.5, 23], [28.5, 20], [30.5, 14], [25, 13], [17, 15], [10, 12], [8, 2]]
  };
  function head(hd, w, put) {
    const y = Math.min(1, Math.abs(hd.yaw)), s = hd.yaw < 0 ? -1 : 1, p = hd.pitch;
    const shape = (o, f = (a, b) => [a, b]) => put(blob(mix(o.front, o.side, y).map(([a, b], i) => { const q = f(a, b, i); return [q[0] * s, q[1]]; })));
    const sag = (a, b) => [a, b > 8 ? b - p * (b - 8) * .16 : b];
    const H = HAIR[HAIR[w.hair] ? w.hair : 'tied'];
    const back = (w.hair === 'bob' ? fill(shape(BACK_HAIR), w.hairC[1]) : '') + (w.hair === 'pony' ? fill(shape(PONY), w.hairC[1]) : '') +
      (w.hair === 'bun' ? fill(put(blob(mix([[-12, -46], [0, -56], [12, -46], [8, -34], [-8, -34]], [[-41, -30], [-30, -45], [-15, -40], [-17, -23], [-32, -16]], y).map(([a, b]) => [a * s, b]))), w.hairC[1]) : '');
    const face = shape({ front: SKULL.front, side: SKULL.side }, sag);
    return { back, face, front: fill(face, SKIN[0]) + (w.beard ? fill(shape(BEARD, sag), w.hairC[0]) : ''),
      hair: fill(shape(H, (a, b, i) => [a, i >= H.inner && b < 10 ? b + p * 5 : b]), w.hairC[0]) };
  }
  const HEAD = .92; // head size against the body

  function arrow(x, y, deg, k, pulse, c) {
    if (k < .03) return '';
    return `<g transform="translate(${x} ${y}) rotate(${deg}) translate(${n(pulse * 4)} 0)" opacity="${n(k)}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M-26 0H0M-10-10L0 0L-10 10"/></g>`;
  }

  function front(ex, p, w) {
    const h = p.head, m = w.body === 'm', s = w.sh, L = [206 - s, 183], R = [194 + s, 183];
    const hd = head(h, w, d => turn(d, 200 + h.dx, 160, h.tilt, HEAD, HEAD, 0, (-56 + h.pitch * 8) / HEAD));
    const g = h.tilt * Math.PI / 180, top = [200 + h.dx + Math.sin(g) * 34, 160 - Math.cos(g) * 34];
    const half = m
      ? [[0, 157], [13, 155], [20, 153], [33, 157], [s - 6, 163], [s + 2, 175], [s - 3, 200], [s - 7, 230], [s - 9, 262], [s - 6, 292], [s - 5, 312], [22, 317], [0, 318]]
      : [[0, 151], [11, 149], [17, 150], [29, 156], [s - 6, 163], [s + 1, 175], [s - 4, 200], [s - 5, 218], [s - 10, 246], [s - 5, 280], [s + 2, 318], [22, 325], [0, 326]];
    const torso = soft([...half.map(([a, b]) => [200 + a, b]), ...half.slice(1, -1).reverse().map(([a, b]) => [200 - a, b])]);
    let legs, under = '';
    if (p.legL) {
      const one = (g, x, swap) => {
        const P = bone([x, 300], g.k, g.f);
        return shoeTop(g.f, g.t, w) + fill(piece(P(1.7), 8 * w.k, g.f, 8 * w.k), SKIN[1]) + fill([skin(P, LEG_TOP, 1, 1.9, { k: w.k, swap }), knob(P(1), 16 * w.k)], w.pants[1]) + fill([skin(P, LEG_TOP, 0, 1.02, { k: w.k, swap, cap: true }), knob(P(1), 17.5 * w.k)], w.pants[0]);
      };
      const two = [one(p.legL, 178, false), one(p.legR, 222, true)];
      if (p.legL.k[0] + p.legR.k[0] > 400) two.reverse();
      legs = two.join('') + fill(piece([182, 300], 25, [218, 300], 25), w.pants[0]);
    } else { // kneeling: thighs come towards the viewer, knees on the mat
      const lobe = [[0, 292], [s - 8, 290], [s + 8, 304], [s + 21, 324], [s + 21, 342], [s + 8, 354], [s - 12, 355], [s - 30, 347], [6, 330], [0, 326]];
      under = fill(piece([172, 330], 15, [228, 330], 15), w.pants[0]);
      legs = fill(soft([...lobe.map(([a, b]) => [200 + a, b]), ...lobe.slice(1, -1).reverse().map(([a, b]) => [200 - a, b])]), w.pants[0]);
    }
    const neck = skin(bone([200, 164], at([200, 164], top, .5), top), [[0, 17, 17], [.5, 14.5, 14.5], [2, 14, 14]], m ? 0 : .28, 2, { k: w.k, cap: true });
    const ra = arm(R, p.R, w, { flip: ex.flipR !== false, swap: true }), la = arm(L, p.L, w, { flip: !!ex.flipL });
    return `${hd.back}${under}${legs}${cast(torso, legs.match(/d="([^"]+)"[^>]*>$/)[1], w.pants[1], 0, 5)}${fill(torso, w.shirt[0])}
      ${m ? '' : fill(piece([192, 151], 9, [208, 151], 9), w.shirt[1])}${fill(neck, NECK)}${hd.front}${hd.hair}
      ${cast(la.shade, torso, w.shirt[1])}${drawArm(la.upper)}
      ${cast(ra.shade, torso, w.shirt[1])}${cast(ra.shade, hd.face, SKIN[1], 0, 4)}${cast(ra.shade, la.upper.map(x => x[0]), w.shirt[1], 0, 4)}${drawArm(ra.upper)}${drawArm(ra.lower)}
      ${cast(la.shade, hd.face, SKIN[1], 0, 4)}${cast(la.shade, ra.lower.map(x => x[0]), w.sleeve > 1.5 ? w.shirt[1] : SKIN[1], 0, 4)}${drawArm(la.lower)}`;
  }

  function side(ex, p, w) {
    const h = p.head, sp = p.spine, k = w.k, top = sp[3];
    const dir = Math.atan2(top[0] - sp[2][0], sp[2][1] - top[1]) * 180 / Math.PI - 18, deg = dir + h.tilt;
    const hd = head(h, w, d => turn(d, top[0], top[1], deg, HEAD, HEAD, (7 + h.dx) / HEAD, -58 / HEAD));
    const r = deg * Math.PI / 180, spot = (x, y) => [top[0] + x * Math.cos(r) - y * Math.sin(r), top[1] + x * Math.sin(r) + y * Math.cos(r)];
    const nape = spot(1 + h.dx * .95, -40), base = along(top, sp[2], 10), sh = along(sp[2], top, 6);
    const neck = skin(bone(base, at(base, nape, .5), nape), [[0, 17, 16], [1, 14.5, 14], [2, 15, 14]], 0, 2, { k });
    const prof = TORSO[w.body].map(([t, b, f]) => [t, b, f + p.belly * Math.max(0, 1 - Math.abs(t - .85) / .9)]);
    const torso = skin(spline(sp), prof, prof[0][0], 3.05, { N: 34 });
    const leg = (g, far) => {
      const c = w.pants[far ? 1 : 0], P = bone(sp[0], g.k, g.f);
      return { d: [skin(P, LEG, 0, 1.84, { k: k * .97, cap: true, N: 56, grow: .5 }), knob(P(1), 13 * k)], draw() {
        return fill(piece(at(g.k, g.f, .74), 9 * k, g.f, 8 * k), SKIN[far ? 1 : 0]) + shoe(g.f, g.t, w, far) + fill(this.d, c);
      } };
    };
    const far = leg(p.legR, true), near = leg(p.legL), ra = arm(sh, p.R, w, { far: true }), la = arm(sh, p.L, w, { point: ex.point, flip: !!ex.flipL });
    return `${hd.back}${drawArm(ra.upper)}${drawArm(ra.lower)}${far.draw()}${near.draw()}${cast(torso, near.d, w.pants[1], 0, 4)}
      ${fill(neck, NECK)}${fill(torso, w.shirt[0])}${hd.front}${hd.hair}
      ${cast(la.shade, torso, w.shirt[1])}${cast(la.shade, hd.face, SKIN[1], 0, 4)}${drawArm(la.upper)}${drawArm(la.lower)}`;
  }

  const scene = ex => SCENE[ex.scene] || SCENE.night;
  function draw(ex, part, pose, clock) {
    const w = WHO[ex.who] || WHO.omid, c = scene(ex), pulse = Math.sin(clock / 170), top = ex.view === 'top';
    const fit = ex.fit || [.94, 200, 326], floor = fit[2];
    const arrows = (part.arrows || ex.arrows || []).map(a => arrow(a.x, a.y, a.deg, pose.force, a.steady ? 0 : pulse, c.mark)).join('');
    const body = ex.view === 'side' ? side(ex, pose, w) : front(ex, pose, w);
    const place = top ? `translate(200 200) rotate(${fit[2]}) scale(${fit[0]}) translate(-200 ${-fit[1]})`
      : `translate(200 ${floor}) scale(${fit[0]}) translate(${-fit[1]} -350)`;
    const flip = !!ex.mirror !== !!part.mirror ? 'matrix(-1 0 0 1 400 0) ' : '';
    // the mat is as wide as the round player window allows at that height
    const b = floor + 17, a = floor - 13, W = Math.min(188, Math.sqrt(200 * 200 - (b - 200) * (b - 200)) - 4), V = W - 22;
    const mat = top ? 'M22 88L378 88Q392 88 392 102L392 298Q392 312 378 312L22 312Q8 312 8 298L8 102Q8 88 22 88Z'
      : `M${n(200 - V)} ${a}L${n(200 + V - 5)} ${a}Q${n(200 + V)} ${a} ${n(200 + V + 2)} ${a - 3}L${n(200 + W)} ${b - 4}Q${n(200 + W - 5)} ${b} ${n(200 + W - 14)} ${b}L${n(200 - W + 2)} ${b}Q${n(200 - W)} ${b} ${n(200 - W + 1)} ${b - 3}Z`;
    return `<rect width="400" height="400" fill="${c.bg}"/>${fill(mat, c.mat)}<g transform="${flip}${place}">${body}${arrows}</g>`;
  }

  /* ---------- time ----------
     One pass through part.steps = one repetition, so the counter and the body can never drift apart. */
  const parts = ex => ex.parts || [{ steps: ex.steps }];
  const repMs = part => part.steps.reduce((s, x) => s + x.move + x.hold, 0);
  function sample(ex, part, ms) {
    const steps = part.steps; let t = ms % repMs(part);
    for (let i = 0; i < steps.length; i++) {
      const cur = steps[i], to = full(ex.view, ex.poses[cur.pose]);
      if (t < cur.move) return mix(full(ex.view, ex.poses[steps[(i + steps.length - 1) % steps.length].pose]), to, ease(t / cur.move));
      t -= cur.move;
      if (t < cur.hold) return to;
      t -= cur.hold;
    }
    return full(ex.view, ex.poses[steps[steps.length - 1].pose]);
  }
  const svg = (ex, inner) => `<svg viewBox="0 0 400 400" role="img" aria-label="${ex.name.replace(/[&<>"]/g, '')}">${inner}</svg>`;

  window.Character = {
    parts, repMs, bg: ex => scene(ex).bg,
    still(ex, pose) { return svg(ex, draw(ex, parts(ex)[0], full(ex.view, ex.poses[pose || ex.cover]), 0)); },
    /* Runs its own clock. onTick(ms) gets exercise time: paused or hidden time does not count. */
    play(el, ex, part = parts(ex)[0], { speed = 1, onTick } = {}) {
      el.innerHTML = svg(ex, draw(ex, part, sample(ex, part, 0), 0));
      const node = el.firstChild; let ms = 0, last = null, id, paused = false, drawn = -99, off = false;
      const tick = now => {
        if (off) return;
        if (last !== null && !paused) ms += Math.min(100, now - last) * speed;
        last = now;
        if (now - drawn > 30 && !paused) { drawn = now; node.innerHTML = draw(ex, part, sample(ex, part, ms), ms); }
        if (onTick && !paused) onTick(ms);
        if (!off) id = requestAnimationFrame(tick);
      };
      id = requestAnimationFrame(tick);
      return { stop() { off = true; cancelAnimationFrame(id); }, pause(on) { paused = on; } };
    }
  };
})();
