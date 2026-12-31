// The universe: a small software 3D renderer that draws everything as dots.
// Solid shapes go through a z-buffer, then only their outlines are lit, the way
// a braille-art drawing works. No libraries, no WebGL.
(function () {
  // 0 white, 1 signal pink, 2 ice blue, 3 grey, 4 bright white, 5 floor
  const COLORS = ["#ffffff", "#ff8ecb", "#a8c6ff", "#b9b9c6", "#ffffff", "#8f93ad"], LEVELS = 10;
  const { sin, cos, PI, min, max, abs, floor, hypot, sqrt } = Math;
  const TAU = PI * 2, clamp = (x, a, b) => max(a, min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const hash = n => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };

  // ---- meshes: positions, normals, optional uv, triangles
  const mesh = () => ({ v: [], n: [], uv: [], t: [] });
  function quad(m, a, b, c, d, n) {
    const i = m.v.length; m.v.push(a, b, c, d); m.n.push(n, n, n, n);
    m.uv.push([0, 1], [1, 1], [1, 0], [0, 0]); m.t.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
  }
  function box(w, h, d) {
    const m = mesh(), x = w / 2, y = h / 2, z = d / 2; m.faces = 1;
    quad(m, [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1]);
    quad(m, [x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], [0, 0, -1]);
    quad(m, [x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z], [1, 0, 0]);
    quad(m, [-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z], [-1, 0, 0]);
    quad(m, [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [0, 1, 0]);
    quad(m, [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0]);
    return m;
  }
  const plate = (w, h) => { const m = mesh(), x = w / 2, y = h / 2; quad(m, [-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [0, 0, 1]); return m; };
  function grid(nu, nv, f) {        // closed parametric surface
    const m = mesh();
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [p, n] = f(i / nu, j / nv); m.v.push(p); m.n.push(n); m.uv.push([i / nu, j / nv]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; m.t.push([a, b, b + 1], [a, b + 1, a + 1]); }
    return m;
  }
  const sphere = (r, q = 14) => grid(q, q, (u, v) => { const n = [sin(v * PI) * cos(u * TAU), cos(v * PI), sin(v * PI) * sin(u * TAU)]; return [n.map(x => x * r), n]; });
  const cone = (r0, r1, h, q = 14) => grid(q, 1, (u, v) => { const c = cos(u * TAU), s = sin(u * TAU), r = lerp(r0, r1, v); return [[c * r, (v - .5) * h, s * r], [c, 0, s]]; });
  const ring = (R, r, q = 26) => grid(q, 7, (u, v) => { const a = u * TAU, b = v * TAU, k = R + r * cos(b); return [[cos(a) * k, r * sin(b), sin(a) * k], [cos(a) * cos(b), sin(b), sin(a) * cos(b)]]; });
  function tube(path, r0, r1, nu = 26, nv = 8) {      // swept circle, for tails
    return grid(nu, nv, (u, v) => {
      const p = path(u), q = path(min(1, u + .02)), o = path(max(0, u - .02)), T = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = hypot(...T) || 1; T.forEach((x, i) => T[i] = x / l);
      let S = abs(T[2]) < .9 ? [T[1], -T[0], 0] : [0, T[2], -T[1]]; const k = hypot(...S) || 1; S = S.map(x => x / k);
      const U = [S[1] * T[2] - S[2] * T[1], S[2] * T[0] - S[0] * T[2], S[0] * T[1] - S[1] * T[0]], c = cos(v * TAU), s = sin(v * TAU), n = [0, 1, 2].map(i => S[i] * c + U[i] * s);
      const R = lerp(r0, r1, u) * (u > .94 ? sqrt(max(0, 1 - ((u - .94) / .06) ** 2)) : 1); return [p.map((x, i) => x + n[i] * R), n];
    });
  }

  // ---- transforms: {m: 3x3 rows, p: position}
  const I = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], p: [0, 0, 0] };
  const rot = (M, a) => [M[0] * a[0] + M[1] * a[1] + M[2] * a[2], M[3] * a[0] + M[4] * a[1] + M[5] * a[2], M[6] * a[0] + M[7] * a[1] + M[8] * a[2]];
  const mul = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; };
  function at(P, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
    let m = I.m;
    if (ry) m = mul(m, [cos(ry), 0, sin(ry), 0, 1, 0, -sin(ry), 0, cos(ry)]);
    if (rx) m = mul(m, [1, 0, 0, 0, cos(rx), -sin(rx), 0, sin(rx), cos(rx)]);
    if (rz) m = mul(m, [cos(rz), -sin(rz), 0, sin(rz), cos(rz), 0, 0, 0, 1]);
    if (s !== 1) m = m.map(v => v * s);
    const p = rot(P.m, [x, y, z]); return { m: mul(P.m, m), p: [p[0] + P.p[0], p[1] + P.p[1], p[2] + P.p[2]] };
  }

  // ---- renderer
  let cols, rows, zb, lum, col, id, flag, fogs, V, nextId = 10, sparks = [];
  const PLAIN = 0, FULL = 1, CAT = 2;
  const LIGHT = (l => { const k = hypot(...l); return l.map(x => x / k); })([-.45, .75, .6]);
  function resize(c, r) { cols = c; rows = r; const n = c * r; zb = new Float32Array(n); lum = new Float32Array(n); fogs = new Float32Array(n); col = new Uint8Array(n); flag = new Uint8Array(n); id = new Uint16Array(n); }
  function clear() { zb.fill(0); lum.fill(0); id.fill(0); nextId = 10; sparks = []; }
  function view(p) {
    const x = p[0] - V.x, y = p[1] - V.y, z = p[2] - V.z, x1 = V.cy * x + V.sy * z, z1 = -V.sy * x + V.cy * z;
    return [x1, V.cp * y + V.sp * z1, -(V.cp * z1 - V.sp * y)];
  }
  const screen = q => [V.x0 + V.w / 2 + q[0] / q[2] * V.f, V.mid - q[1] / q[2] * V.f];
  const fog = z => clamp(1.42 - z / 19, .05, 1);
  function draw(me, T, c, o = {}) {
    const { glow = 0, tex, dimBy = 1 } = o, S = [], oid = o.cat ? 1 : nextId, kind = o.cat ? CAT : glow >= .85 || tex ? FULL : PLAIN;
    if (!o.cat) nextId += me.faces ? 6 : 1;
    for (let i = 0; i < me.v.length; i++) {
      const w = rot(T.m, me.v[i]), p = view([w[0] + T.p[0], w[1] + T.p[1], w[2] + T.p[2]]), n = rot(T.m, me.n[i]), l = hypot(...n) || 1;
      const d = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l;
      S.push(p[2] < .35 ? null : [...screen(p), 1 / p[2], max(glow, .2 + .8 * max(0, d)) * dimBy, me.uv[i], fog(p[2])]);
    }
    const lo = V.x0, hi = V.clip || V.x0 + V.w;
    for (let q = 0; q < me.t.length; q++) {
      const t = me.t[q], a = S[t[0]], b = S[t[1]], e = S[t[2]]; if (!a || !b || !e) continue;
      const area = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]); if (abs(area) < 1e-4) continue;
      const xa = max(lo, floor(min(a[0], b[0], e[0]))), xb = min(hi - 1, Math.ceil(max(a[0], b[0], e[0])));
      const ya = max(0, floor(min(a[1], b[1], e[1]))), yb = min(rows - 1, Math.ceil(max(a[1], b[1], e[1]))), me1 = oid + (me.faces ? q >> 1 : 0);
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const px = x + .5, py = y + .5;
        const u = ((b[0] - px) * (e[1] - py) - (b[1] - py) * (e[0] - px)) / area, v = ((e[0] - px) * (a[1] - py) - (e[1] - py) * (a[0] - px)) / area, w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = u * a[2] + v * b[2] + w * e[2], i = y * cols + x; if (z <= zb[i]) continue;
        let L = u * a[3] + v * b[3] + w * e[3], C = c;
        if (tex) {
          const tu = (u * a[4][0] * a[2] + v * b[4][0] * b[2] + w * e[4][0] * e[2]) / z, tv = (u * a[4][1] * a[2] + v * b[4][1] * b[2] + w * e[4][1] * e[2]) / z;
          const k = tex(tu, tv); L *= k; if (o.on != null && k > .6) C = o.on;
        }
        zb[i] = z; lum[i] = L; col[i] = C; id[i] = me1; flag[i] = kind; fogs[i] = a[5];
      }
    }
  }
  function dot(p, c, L = 1, f) {
    const q = view(p); if (q[2] < .5) return; const s = screen(q), x = floor(s[0]), y = floor(s[1]);
    if (x < V.x0 || x >= (V.clip || V.x0 + V.w) || y < 0 || y >= rows) return;
    const i = y * cols + x, z = 1 / q[2]; if (z <= zb[i]) return; zb[i] = z; lum[i] = L; col[i] = c; id[i] = 0; flag[i] = FULL; fogs[i] = f == null ? fog(q[2]) : f;
  }
  const seg = (a, b, c, L, n = 30) => { for (let i = 0; i <= n; i++) dot([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)], c, L); };
  function sparkAt(p, size, a) { const q = view(p); if (q[2] < .5) return; const s = screen(q); if (s[0] > V.x0 && s[0] < V.x0 + V.w) sparks.push([s[0], s[1], size, a]); }

  // Light the outlines: an edge is where a surface ends or another one begins.
  function outline(t) {
    const out = new Float32Array(cols * rows), beat = floor(t * 2.2);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      if (!zb[i]) continue; const k = flag[i], f = fogs[i]; let L = lum[i];
      if (k !== FULL && id[i]) {
        let edge = false; const Z = 1 / zb[i], reach = k === CAT ? 2 : 1;
        for (let r = 1; r <= reach && !edge; r++) for (let n = 0; n < 4; n++) {
          const X = x + (n === 0 ? r : n === 1 ? -r : 0), Y = y + (n === 2 ? r : n === 3 ? -r : 0); if (X < 0 || X >= cols || Y < 0 || Y >= rows) continue;
          const j = Y * cols + X, far = !zb[j] || 1 / zb[j] - Z > (k === CAT ? .2 : .3);
          if (far || k !== CAT && id[j] !== id[i] && flag[j] !== CAT && zb[j] <= zb[i]) { edge = true; break; }
        }
        if (k === CAT) { L = edge ? 1 : 0; if (edge && hash(i * .37 + beat * 3.1) > .972) sparks.push([x, y, 5 + 7 * hash(i), .35 + .65 * abs(sin((t * 2.2 - beat) * PI))]); }
        else L = edge ? max(.72, L) : L * .4;
      }
      out[i] = L * f;
    }
    lum = out;
  }

  // ---- textures
  const bitmap = rowsOf => (u, v) => { const r = rowsOf[clamp(floor(v * rowsOf.length), 0, rowsOf.length - 1)], c = r[clamp(floor(u * r.length), 0, r.length - 1)]; return c === "#" ? 1 : .1; };
  const HEART = [".............", "..###...###..", ".#####.#####.", ".###########.", "..#########..", "...#######...", ".....###.....", "......#......", "............."];
  const BOOK = [".............", ".#####.#####.", ".#...#.#...#.", ".#...#.#...#.", ".#...#.#...#.", ".#...#.#...#.", ".#####.#####.", "......#......", "............."];

  const M = { cube: box(1, 1, 1), ball: sphere(1, 12), ring: ring(1, .07, 40), thin: ring(1, .03, 44), pawn: cone(.5, .22, 1, 18), pole: cone(1, 1, 1, 9), disc: cone(1.62, 1.5, .22, 34), ear: cone(1, .02, 1, 16) };
  // box with independent sides, via a cache of scaled meshes
  const cache = {}; const bx = (w, h, d) => cache[[w, h, d]] || (cache[[w, h, d]] = box(w, h, d));
  const pl = (w, h) => cache["p" + w + h] || (cache["p" + w + h] = plate(w, h));

  // ---- a neural network to walk through: one layer of neurons per stop
  const GAP = 17, NODES = 11, neuron = (l, n) => { const a = PI * (n + .5 * (l & 1)) / (NODES - .5); return [cos(a) * 6.1, .25 + sin(a) * 5.7, -l * GAP - 7]; };
  function network(pos, t, busy) {
    const l0 = floor(pos) - 1;
    for (let l = l0; l < l0 + 4; l++) for (let n = 0; n < NODES; n++) {
      const a = neuron(l, n), fire = max(0, sin(t * 1.6 - l * 1.3 + n * 1.9)) ** 6;
      draw(M.ball, at(I, ...a, 0, 0, 0, .16 + fire * .1), fire > .3 || busy ? 1 : 0, { glow: 1 }); if (fire > .8) sparkAt(a, 15, fire);
      for (const m of [n - 1, n, n + 1]) {
        if (m < 0 || m >= NODES) continue; const b = neuron(l + 1, m), q = hash(l * 31 + n * 7 + m);
        for (let i = 1; i < 60; i++) { const u = i / 60, z = lerp(a[2], b[2], u); dot([lerp(a[0], b[0], u), lerp(a[1], b[1], u), z], 5, .46); }
        if (q > (busy ? .1 : .55)) { const u = (t * (busy ? 1.1 : .32) + q * 7) % 1; for (let k = 0; k < 7; k++) { const w = u - k * .009; if (w > 0) dot([lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)], 1, 1.1 - k * .12, 1); } }
      }
    }
  }
  // The ground is a loss landscape: a smooth valley with hills either side.
  const height = (x, z) => { const d = max(0, abs(x) - 4.6); return min(1, d / 7) ** 1.4 * (1.9 + 1.5 * sin(x * .42 + z * .19) + 1.1 * cos(z * .33 - x * .2)); };
  function landscape(t, px, pz) {
    const s = .62, z0 = floor(V.z / s) * s;
    for (let j = 2; j < 78; j++) for (let i = -44; i <= 44; i++) {
      const x = i * s, z = z0 - j * s, d = V.z - z; if (abs(x) > d * 1.6 + 2) continue;
      const r = hypot(x - px, z - pz), w = max(0, 1 - abs(r - (t * 3.2) % 26) / 1.1);
      dot([x, height(x, z), z], w > .4 ? 1 : 5, .42 + w * .5, clamp(1.1 - d / 46, .1, 1));
    }
  }

  // ---- exhibits, one per stop. T sits on top of the plinth, t is seconds.
  const CLOUD = (() => {           // a little house and tree, as scanned points
    const a = [], r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
    for (let i = 0; i < 760; i++) {
      const k = r(); let p;
      if (k < .5) { const s = floor(r() * 4), u = r() * 2 - 1, y = r() * 1.2; p = s < 2 ? [u * .8, y, s ? .7 : -.7] : [s === 2 ? .8 : -.8, y, u * .7]; if (s === 1 && abs(p[0]) < .2 && y < .7) continue; p.c = 0; }
      else if (k < .76) { const u = r() * 2 - 1, v = r(); p = [u * .95, 1.2 + v * .75, (r() < .5 ? 1 : -1) * (1 - v) * .85]; p.c = 1; }
      else if (k < .94) { const b = r() * TAU, c = r() * 2 - 1, q = sqrt(1 - c * c) * .45; p = [1.5 + q * cos(b), 1.35 + c * .5, q * sin(b)]; p.c = 2; }
      else { p = [1.5, r() * .9, 0]; p.c = 3; }
      p.a = Math.atan2(p[2], p[0]); a.push(p);
    } return a;
  })();
  const NET = [4, 6, 6, 3].flatMap((n, l) => [...Array(n)].map((_, i) => { const a = i * TAU / n + l * .5, r = [.7, 1.05, 1.05, .5][l]; return { l, p: [(l - 1.5) * .85, 1.6 + sin(a) * r, cos(a) * r] }; }));
  const EXHIBIT = [
    (T, t) => {                    // a small network, thinking
      const R = at(T, 0, 0, 0, t * .35), W = p => { const q = rot(R.m, p); return q.map((x, i) => x + R.p[i]); };
      NET.forEach((a, i) => { const on = max(0, sin(t * 2.6 - a.l * 1.1 + i)) ** 3; draw(M.ball, at(R, ...a.p, 0, 0, 0, .13 + on * .07), on > .4 ? 1 : 4, { glow: 1 });
        NET.forEach((b, j) => { if (b.l !== a.l + 1) return; const A = W(a.p), B = W(b.p); seg(A, B, 5, .5, 16); const u = (t * .7 + hash(i * 9 + j)) % 1; if (hash(i + j * 5) > .5) dot(A.map((x, k) => lerp(x, B[k], u)), 1, 1.2); }); });
    },
    (T, t) => {                    // brokers: leader fails every 9 s
      const c = t % 9, era = floor(t / 9), dead = c > 5.2, lead = era % 3, next = (lead + 1) % 3;
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + .5, down = i === lead && dead, isL = i === lead && !dead || i === next && c > 6.8;
        const drop = down ? min(1, (c - 5.2) * 1.5) * .35 : 0;
        const B = at(T, cos(a) * 1.05, .75 - drop, sin(a) * 1.05, .4, 0, down ? .25 : 0);
        for (let k = 0; k < 3; k++) draw(bx(.85, .32, .85), at(B, 0, k * .42 - .4, 0), isL ? 1 : 0, { dimBy: down ? .3 : 1 });
        if (isL) draw(M.ball, at(B, 0, 1.15 + .08 * sin(t * 4), 0, 0, 0, 0, .17), 4, { glow: .9 });
      }
      const src = dead ? next : lead; if (!dead || c > 6.8) for (let i = 0; i < 3; i++) if (i !== src && !(dead && i === lead)) for (let k = 0; k < 2; k++) {
        const q = (t * .8 + k / 2) % 1, a = src * TAU / 3 + .5, b = i * TAU / 3 + .5;
        draw(bx(.2, .2, .2), at(T, lerp(cos(a), cos(b), q) * 1.05, 1.5 + sin(q * PI) * .75, lerp(sin(a), sin(b), q) * 1.05, t * 3), 2, { glow: .7 });
      }
    },
    (T, t) => {                    // confusion matrix from Bloop's retinopathy sample
      const R = at(T, 0, 0, 0, .55 + sin(t * .4) * .35), v = [[7, 10], [2, 6]];
      v.forEach((r, i) => r.forEach((n, j) => { const h = n * .2, bad = i !== j && n > 5; draw(bx(.78, h, .78), at(R, (i - .5) * .95, h / 2, (j - .5) * .95), bad ? 1 : 0, { glow: bad ? .35 + .2 * sin(t * 4) : 0 }); }));
      const L = at(R, -.48 + .15 * cos(t), 2.75, .48, 0, 0, .5); draw(M.ring, at(L, 0, 0, 0, 0, PI / 2, 0, .52), 2); draw(bx(.12, .8, .12), at(L, 0, -.95, 0), 2);
    },
    (T, t) => {                    // orbiting camera reveals the cloud
      const s = (t * .7) % (TAU * 1.35), R = at(T, -.35, .1, 0, .5);
      for (const p of CLOUD) { const d = ((p.a + TAU) % TAU); { const seen = d < s, q = rot(R.m, p); dot([q[0] + R.p[0], q[1] + R.p[1], q[2] + R.p[2]], seen ? p.c : 5, !seen ? .3 : s - d < .35 ? 1.2 : .8); } }
      const a = s, C = at(R, cos(a) * 2, 1.4, sin(a) * 2, -a + PI / 2 + PI); draw(bx(.5, .34, .3), C, 2, { glow: .4 }); draw(bx(.2, .2, .2), at(C, 0, 0, .24), 2);
    },
    (T, t) => {                    // dust builds up, then the panel is cleaned
      const c = t % 8, dust = c < 6 ? c / 6 : 1 - (c - 6) / 1.2, wipe = c > 6 ? (c - 6) / 1.2 : -1;
      const P = at(T, 0, 1.25, 0, .35, -.75);
      draw(bx(2.7, 1.75, .12), P, 0, { dimBy: .5 });
      draw(pl(2.6, 1.65), at(P, 0, 0, .08), 0, { glow: 1, on: 2, tex: (u, v) => { const l = (u * 6) % 1 < .16 || (v * 4) % 1 < .2, k = wipe >= 0 ? u < wipe ? 0 : 1 : dust; if (l) return .12; const h = sin(floor(u * 24) * 12.9 + floor(v * 14) * 78.2) * 43758.5; return h - floor(h) < k * .72 ? .3 : .95; } });
      draw(M.pole, at(T, 0, .45, -.2, 0, 0, 0, .09), 3); draw(bx(.16, .9, .16), at(T, 0, .45, -.25), 3);
      const a = t * .35; draw(M.ball, at(T, -1.1 + cos(a) * .5, 3 + sin(a) * .2, .3, 0, 0, 0, .38), 4, { glow: .95 });
    },
    (T, t) => {                    // ship crosses its geofence
      const c = t % 9, out = c < 4.5 ? c / 4.5 : 1 - (c - 4.5) / 4.5, x = -0.4 + ease(out) * 1.95, alarm = x > 1.05, w = sin(t * 2) * .05;
      for (let i = -9; i <= 9; i++) for (let j = -7; j <= 7; j++) { const X = i * .2, Z = j * .2; dot([T.p[0] + X, T.p[1] + .22 + .07 * sin(X * 4 + t * 2.4) + .05 * cos(Z * 5 + t), T.p[2] + Z], 2, .5); }
      draw(M.thin, at(T, -.2, .4, 0, 0, 0, 0, 1.25), alarm ? 1 : 0, { glow: alarm && floor(t * 5) % 2 ? 1 : .55 });
      const S = at(T, x, .5 + w, .1, .35, 0, w); draw(bx(1.05, .28, .42), S, 0); draw(bx(.3, .2, .3), at(S, .6, .05, 0, PI / 4), 0); draw(bx(.36, .36, .3), at(S, -.2, .3, 0), 0); draw(bx(.13, .32, .13), at(S, -.05, .6, 0), 1);
      if (alarm) draw(M.ball, at(T, x, 1.75 + .1 * sin(t * 9), .1, 0, 0, 0, .2), 1, { glow: 1 });
    },
    (T, t) => {                    // a small computer that swaps lesson for heart
      const m = floor(t / 3) % 2, R = at(T, 0, 1.35, 0, .3 + .12 * sin(t * .8)); draw(bx(2.1, 1.75, 1.2), R, 0);
      draw(pl(1.75, 1.35), at(R, 0, .08, .62), m ? 1 : 2, { glow: 1, tex: bitmap(m ? HEART : BOOK) }); draw(bx(1, .22, .8), at(R, 0, -1, 0), 0); draw(bx(2, .14, .65), at(R, 0, -1.12, 1), 0);
    },
    (T, t) => {                    // files, one lead rising
      for (let i = 0; i < 9; i++) draw(bx(1.7, .1, 1.2), at(T, sin(i * 2.4) * .08, .1 + i * .17, 0, .4 + sin(i * 1.7) * .12), i % 3 ? 0 : 3);
      const k = .5 - .5 * cos(t * 1.1); const P = at(T, 0, 1.9 + k * .75, 0, .4 + k * .5, -.5 * k); draw(bx(1.5, .06, 1.05), P, 1, { glow: .45 }); 
      draw(M.ball, at(T, 0, 3.1 + k * .3, 0, 0, 0, 0, .15), 4, { glow: 1 });
    },
    (T, t) => {                    // image in, numbers out
      const R = at(T, 0, 1.45, 0, .45 + .2 * sin(t * .5));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const d = hypot(i - 2.5, j - 2.5), a = .5 + .5 * sin(d * 1.7 - t * 2.4); draw(bx(.26, .26, .26), at(R, (i - 2.5) * .36, (j - 2.5) * .36, a * .55, 0, 0, 0, .5 + a * .6), d < 1.5 ? 1 : 0); }
    },
    (T, t) => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + t * .25, R = at(T, cos(a) * 1.05, .5 + .1 * abs(sin(t * 2 + i)), sin(a) * 1.05); draw(M.pawn, at(R, 0, 0, 0, 0, 0, 0, .95), i % 2 ? 0 : 1); draw(M.ball, at(R, 0, .72, 0, 0, 0, 0, .27), i % 2 ? 0 : 1); } draw(M.ring, at(T, 0, .15, 0, 0, 0, 0, 1.05), 2); },
  ];

  // ---- Sage, a cat drawn in dots
  const ellCache = {}; const E = (a, b, c) => ellCache[[a, b, c]] || (ellCache[[a, b, c]] = (() => { const m = sphere(1, 18); return { v: m.v.map(p => [p[0] * a, p[1] * b, p[2] * c]), n: m.n.map(p => [p[0] / a, p[1] / b, p[2] / c]), uv: m.uv, t: m.t }; })());
  const earMesh = (() => { const m = M.ear; return { v: m.v.map(p => [p[0] * .43, p[1] * .86, p[2] * .2]), n: m.n, uv: m.uv, t: m.t }; })();
  const C = { cat: 1 };
  function head(H, t, s) {
    draw(E(1.02, .82, .8), H, 0, C); draw(E(.4, .26, .26), at(H, 0, -.26, .66), 0, C);
    const W = p => { const q = rot(H.m, p); return q.map((x, i) => x + H.p[i]); };
    for (const k of [-1, 1]) {
      const twitch = t % 5.2 < .3 && k > 0 ? .12 * sin(t * 40) : 0;
      draw(earMesh, at(H, k * .62, .86, .02, 0, -.08, -k * (.24 + twitch)), 0, C);
      seg(W([k * .5, .78, .24]), W([k * .68, 1.1, .16]), 5, .75, 9); seg(W([k * .84, .7, .2]), W([k * .7, 1.1, .16]), 5, .75, 9);
      const blink = t % 4.1 < .13, up = s.think ? .08 : 0;
      if (blink) seg(W([k * .5, .06, .76]), W([k * .28, .06, .82]), 0, 1, 8);
      else draw(E(.105, .155, .06), at(H, k * .39, .04 + up, .765, k * .38), 4, { glow: 1 });
      for (const w of [-1, 0, 1]) seg(W([k * .52, -.22 + w * .06, .72]), W([k * 1.32, -.2 + w * .17 + .03 * sin(t * 2 + w), .6]), 0, .8, 15);
      if (!s.talk || floor(t * 7) % 2) { seg(W([0, -.3, .94]), W([k * .1, -.37, .92]), 0, 1, 4); seg(W([k * .1, -.37, .92]), W([k * .22, -.31, .88]), 0, 1, 4); }
    }
    draw(E(.075, .05, .05), at(H, 0, -.19, .93), 1, { glow: 1 });
    if (s.talk && floor(t * 7) % 2 === 0) draw(E(.09, .1, .05), at(H, 0, -.37, .9), 1, { glow: 1 });
  }
  function sitting(P, t, s) {
    const br = 1 + .012 * sin(t * 2.1), sw = sin(t * 1.5) * .16, k = s.tail;
    draw(tube(u => { const a = u * 3.5 - .35; return u < .3 ? [k * (.35 + u * 3.57), .24, -.35 + u * .3] : [k * (1.42 + .42 * sin((u - .3) * 4.6) + sw * (u - .3) * 1.6), .24 + (u - .3) * 2.75 - max(0, u - .8) * 2.2, -.26 + (u - .3) * .2 + 0 * a]; }, .27, .22), P, 0, C);
    draw(E(.84, 1.02, .78), at(P, 0, .98, -.12, 0, 0, 0, br), 0, C); draw(E(.6, .85, .55), at(P, 0, 1.28, .14), 0, C);
    for (const q of [-1, 1]) { draw(E(.42, .56, .68), at(P, q * .58, .54, .08), 0, C); draw(E(.27, .15, .38), at(P, q * .66, .15, .62), 0, C); draw(E(.2, .68, .2), at(P, q * .23, .68, .62), 0, C); draw(E(.23, .15, .3), at(P, q * .24, .15, .76), 0, C); }
    draw(E(.1, .1, .1), at(P, 0, 1.68, .78), 1, { glow: 1 });
    head(at(P, 0, 2.5 + .02 * sin(t * 2.1), .2, s.look + sin(t * .7) * .08, s.think ? -.16 : s.talk ? sin(t * 3.4) * .05 : 0, s.think ? .16 : sin(t * .9) * .03), t, s);
  }
  // ---- the universe: Sage on her planet, with a spiral galaxy turning around her
  const GALAXY = [...Array(3400)].map((_, i) => {
    const r = 2.4 + 15 * hash(i + .1) ** .75, arm = floor(hash(i + .2) * 3) * TAU / 3, spread = (hash(i + .3) + hash(i + .4) - 1) * (1.5 / sqrt(r) + .22);
    return [r, arm + Math.log(r) * 2.3 + spread, (hash(i + .5) - .5) * .5 * (1 + 3 / r), .3 + .7 * hash(i + .6), hash(i + .7) > .93 ? 1 : hash(i + .8) > .85 ? 2 : 5];
  });
  function universe(t) {
    const turn = t * .035;
    for (const [r, a, y, l, c] of GALAXY) dot([cos(a + turn) * r, y - 1.25, sin(a + turn) * r], c, l * .85, 1);
    draw(E(1.75, 1.45, 1.75), at(I, 0, -1.34, 0), 0); const R = at(I, 0, -1.25, 0, 0, .05, .13); draw(M.thin, at(R, 0, 0, 0, 0, 0, 0, 2.5), 1, { glow: 1 }); draw(M.thin, at(R, 0, 0, 0, 0, 0, 0, 2.85), 0, { glow: 1 });
  }

  // A planet for each project. The page decides where its link goes and this draws a
  // planet there, on an orbit around Sage. x, y and r are in dots.
  function planets(list, t) {
    const x0 = V.x0 + V.w / 2, home = screen(view([0, -1.25, 0])), d = 9;
    list.forEach(({ x, y, r, c, ring }, k) => {
      const dx = x - home[0], dy = (y - home[1]) / .42, R = hypot(dx, dy), a0 = Math.atan2(dy, dx), n = floor(R * 1.5);
      const mark = (a, L, C) => { const X = floor(home[0] + cos(a) * R), Y = floor(home[1] + sin(a) * R * .42); if (X < 0 || X >= cols || Y < 0 || Y >= rows) return; const i = Y * cols + X; if (zb[i] > .02) return; zb[i] = .02; id[i] = 0; flag[i] = FULL; lum[i] = L; col[i] = C; fogs[i] = 1; };
      for (let i = 0; i < n; i++) mark(i * TAU / n, .3, 3);
      const head = t * (.1 + .02 * k) + k * 1.7; for (let i = 0; i < 14; i++) mark(head - i * 1.5 / R, 1 - i * .06, 1);
      const px = (x - x0) / V.f * d, py = -(y - V.mid) / V.f * d, P = at(I, px + V.x, V.cp * py + V.sp * d + V.y, V.sp * py - V.cp * d + V.z), s = r / V.f * d;
      draw(M.ball, at(P, 0, 0, 0, 0, 0, 0, s), c); if (ring) draw(M.thin, at(P, 0, 0, 0, 0, .3, k % 2 ? .3 : -.3, s * 1.75), c ? 0 : 1, { glow: 1 });
    });
  }

  const SKY = [...Array(30)].map((_, i) => [hash(i + 1), hash(i + 40), i % 6 ? 6 + hash(i + 80) * 9 : 24 + hash(i + 80) * 14, hash(i + 120) * 9]);
  const DUST = [...Array(420)].map((_, i) => [hash(i + 300), hash(i + 800), .14 + .4 * hash(i + 1300) ** 3]);
  const sheet = (w, h) => typeof OffscreenCanvas === "function" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  // env is the page around the canvas: { w, h, dpr, calm }. Nothing here touches the DOM,
  // so the same code runs in a worker or on the page.
  self.World = function (canvas, env) {
    const g = canvas.getContext("2d", { alpha: false });
    // cx, cy, size: where Sage sits on the page, in CSS pixels. scroll moves her with the page.
    const st = { mode: "universe", cx: 0, cy: 0, size: 300, scroll: 0, look: 0, stop: 0, turn: 0, planets: [], plain: false };
    let p, dpr, atlas, cell, star, last = 0, clock = 0, coarse = 1, slow = 0, seen = "";
    function fit() {
      dpr = min(2, env.dpr || 1); const W = env.w, H = env.h; p = clamp(W / 380, 2.9, 4.6) * coarse;
      canvas.width = W * dpr; canvas.height = H * dpr; resize(Math.ceil(W / p), Math.ceil(H / p));
      cell = Math.ceil(p * dpr * 2.2); atlas = sheet(cell * (LEVELS + 1), cell * COLORS.length);
      const a = atlas.getContext("2d");
      COLORS.forEach((c, r) => { for (let i = 1; i <= LEVELS; i++) {
        const v = i / LEVELS, x = (i + .5) * cell, y = (r + .5) * cell, R = p * dpr * (.17 + .3 * v);
        if (v > .65) { const q = a.createRadialGradient(x, y, 0, x, y, cell / 2); q.addColorStop(0, c + "55"); q.addColorStop(1, c + "00"); a.fillStyle = q; a.fillRect(x - cell / 2, y - cell / 2, cell, cell); }
        a.globalAlpha = .22 + .78 * v; a.fillStyle = c; a.beginPath(); a.arc(x, y, R, 0, TAU); a.fill(); a.globalAlpha = 1;
      } });
      star = sheet(128, 128); const s = star.getContext("2d"); s.translate(64, 64);
      const q = s.createRadialGradient(0, 0, 0, 0, 0, 26); q.addColorStop(0, "#ffffffcc"); q.addColorStop(.25, "#ffffff44"); q.addColorStop(1, "#ffffff00"); s.fillStyle = q; s.fillRect(-64, -64, 128, 128);
      s.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { s.rotate(PI / 2); s.save(); s.rotate(PI / 4); s.beginPath(); s.moveTo(0, -2.6); s.quadraticCurveTo(12, -1, 62, 0); s.quadraticCurveTo(12, 1, 0, 2.6); s.fill(); s.restore(); }
    }
    function sky(t, drift) {
      for (const [x, y, l] of DUST) { const X = floor(x * cols), Y = floor(((y - drift * .25) % 1 + 1) % 1 * rows), i = Y * cols + X; if (!zb[i]) { zb[i] = 1e-4; id[i] = 0; flag[i] = FULL; lum[i] = l; col[i] = 5; fogs[i] = 1; } }
      for (const [x, y, s, f] of SKY) { const X = x * cols, Y = ((y - drift * .4) % 1 + 1) % 1 * rows, i = floor(Y) * cols + floor(X); if (zb[i] < .01) sparks.push([X, Y, s, .15 + .85 * abs(sin(t * .55 + f))]); }
    }
    function scene(t) {
      clear(); const flat = { cy: 1, sy: 0, x0: 0, w: cols, x: 0 };
      if (st.mode === "universe") {
        const f = st.size / p * 9 / 4.1, pitch = -.3, mid = (st.cy - st.scroll) / p;
        V = { ...flat, x: 0, y: 4.1, z: 9, cp: cos(pitch), sp: sin(pitch), mid: mid - f * .055, f, w: 2 * st.cx / p };   // centred on cx
        const full = cols; if (mid > -rows) { V.w = 2 * floor(st.cx / p); V.clip = full; sitting(at(I, 0, 0, 0, -.12), t, { tail: 1, look: st.look }); universe(t); planets(st.planets.map(q => ({ ...q, x: q.x / p, y: (q.y - st.scroll) / p, r: q.r / p })), t); }
        if (!st.plain) sky(t, st.scroll / env.h);
      } else {
        const solo = st.mode === "solo", z = solo ? -st.stop * GAP : 0, pitch = -.035;
        V = { ...flat, y: 2.45, z: z + 8.2, cp: cos(pitch), sp: sin(pitch), mid: rows * (solo ? .37 : .55), f: solo ? rows * 1.66 : min(cols * .87, rows * 1.5) };
        if (!solo) sitting(at(I, 0, 0, .6, st.turn), t, { tail: 1, look: 0 });
        else { draw(M.disc, at(I, 0, .16, z), 0); draw(M.thin, at(I, 0, .28, z, 0, 0, 0, 1.5), 1, { glow: 1 }); EXHIBIT[st.stop](at(I, 0, .34, z), t); network(st.stop, 3, false); landscape(3, 0, z); }
      }
      outline(t);
    }
    // Dots sit in pairs of four, like braille characters.
    const X = x => (x + .5 + (x & 1 ? -.07 : .07)) * p, Y = y => (y + .5 + (1.5 - (y & 3)) * .045) * p;
    function paint() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, canvas.width, canvas.height);
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) { const v = lum[i]; if (v < .04) continue; g.drawImage(atlas, clamp(Math.ceil(v * LEVELS), 1, LEVELS) * cell, col[i] * cell, cell, cell, X(x) * dpr - cell / 2, Y(y) * dpr - cell / 2, cell, cell); }
      for (const [x, y, s, a] of sparks) { const S = s * 2 * dpr; g.globalAlpha = clamp(a, 0, 1); g.drawImage(star, X(x) * dpr - S / 2, Y(y) * dpr - S / 2, S, S); }
      g.globalAlpha = 1;
    }
    const next = f => typeof requestAnimationFrame === "function" ? requestAnimationFrame(f) : setTimeout(() => f(performance.now()), 33);
    const redraw = () => { fit(); scene(clock); paint(); };   // resizing wipes a canvas, so always draw straight after
    let rest = 31;                       // milliseconds to leave between frames
    function tick(now) {
      if (api.stopped) return; next(tick); if (now - last < rest) return;
      const dt = min(.1, (now - last) / 1000), key = [st.scroll, st.cx, st.cy, st.size, cols, rows].join(); last = now;
      if (env.calm) { if (key === seen) return; } else clock += dt;
      seen = key; const began = performance.now(); scene(clock); paint(); const took = performance.now() - began;
      rest = clamp(took * 2, 31, 160);   // never use more than about half of a slow processor
      slow = took > 30 ? slow + 1 : 0; if (slow > 6 && coarse < 1.6) { coarse *= 1.18; slow = 0; redraw(); }   // and draw fewer dots on it
      if (api.onframe) { api.onframe(); api.onframe = null; }
    }
    const api = {
      state: st, frame(t, set) { Object.assign(st, set); scene(t); paint(); }, start() { next(tick); }, resize(e, state) { env = e; Object.assign(st, state); redraw(); }, dataURL: () => canvas.toDataURL(),
      dots() { const o = []; for (let i = 0; i < lum.length; i++) if (lum[i] > .04) o.push([+X(i % cols).toFixed(1), +Y(floor(i / cols)).toFixed(1), +lum[i].toFixed(2), col[i]]); return o; },
    };
    fit(); return api;
  };
})();
