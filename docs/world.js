// A small software 3D renderer that draws to text characters, plus the world
// Sage walks through. No libraries: triangles, a z-buffer and a glyph atlas.
(function () {
  const RAMP = " .,:;-=+*#%@";
  // 0 ink, 1 accent, 2 cool, 3 dim, 4 bright accent, 5 floor
  const COLORS = ["#f3ece6", "#ff6a3d", "#7fe0d0", "#a08c84", "#ffc09f", "#a0432a"];
  const { sin, cos, PI, min, max, abs, floor, hypot, sqrt } = Math;
  const TAU = PI * 2, clamp = (x, a, b) => max(a, min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

  // ---- meshes: positions, normals, optional uv, triangles
  const mesh = () => ({ v: [], n: [], uv: [], t: [] });
  function quad(m, a, b, c, d, n) {
    const i = m.v.length; m.v.push(a, b, c, d); m.n.push(n, n, n, n);
    m.uv.push([0, 1], [1, 1], [1, 0], [0, 0]); m.t.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
  }
  function box(w, h, d) {
    const m = mesh(), x = w / 2, y = h / 2, z = d / 2;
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
  function knot(r) {
    const c = t => [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -sin(3 * t)];
    const unit = a => { const l = hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return grid(90, 9, (u, v) => {
      const t = u * TAU, p = c(t), q = c(t + .01), T = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), S = unit(cross(T, [0, 0, 1])), U = cross(S, T);
      const n = [0, 1, 2].map(i => S[i] * cos(v * TAU) + U[i] * sin(v * TAU)); return [p.map((x, i) => x + n[i] * r), n];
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
  let cols, rows, zb, lum, col, V;
  const LIGHT = (l => { const k = hypot(...l); return l.map(x => x / k); })([-.45, .75, .6]);
  function resize(c, r) { cols = c; rows = r; zb = new Float32Array(c * r); lum = new Float32Array(c * r); col = new Uint8Array(c * r); }
  function clear() { zb.fill(0); lum.fill(0); col.fill(3); }
  function view(p) {
    const x = p[0] - V.x, y = p[1] - V.y, z = p[2] - V.z;
    const x1 = V.cy * x + V.sy * z, z1 = -V.sy * x + V.cy * z;       // looking down -z
    return [x1, V.cp * y + V.sp * z1, -(V.cp * z1 - V.sp * y)];
  }
  const fog = z => clamp(1.12 - z / 34, .12, 1);
  function draw(me, T, c, o = {}) {
    const { glow = 0, tex, dimBy = 1 } = o, S = [];
    for (let i = 0; i < me.v.length; i++) {
      const w = rot(T.m, me.v[i]), p = view([w[0] + T.p[0], w[1] + T.p[1], w[2] + T.p[2]]);
      let n = rot(T.m, me.n[i]); const l = hypot(...n) || 1;
      const d = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l;
      S.push(p[2] < .35 ? null : [V.x0 + V.w / 2 + p[0] / p[2] * V.f, V.mid - p[1] / p[2] * V.f * V.a, 1 / p[2], (max(glow, .27 + .8 * max(0, d))) * fog(p[2]) * dimBy, me.uv[i]]);
    }
    const lo = V.x0, hi = V.x0 + V.w;
    for (const t of me.t) {
      const a = S[t[0]], b = S[t[1]], e = S[t[2]]; if (!a || !b || !e) continue;
      const area = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]); if (abs(area) < 1e-4) continue;
      const xa = max(lo, floor(min(a[0], b[0], e[0]))), xb = min(hi - 1, Math.ceil(max(a[0], b[0], e[0])));
      const ya = max(0, floor(min(a[1], b[1], e[1]))), yb = min(rows - 1, Math.ceil(max(a[1], b[1], e[1])));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const px = x + .5, py = y + .5;
        const u = ((b[0] - px) * (e[1] - py) - (b[1] - py) * (e[0] - px)) / area, v = ((e[0] - px) * (a[1] - py) - (e[1] - py) * (a[0] - px)) / area, w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = u * a[2] + v * b[2] + w * e[2], i = y * cols + x; if (z <= zb[i]) continue;
        let L = u * a[3] + v * b[3] + w * e[3], C = c;
        if (tex) {
          const tu = (u * a[4][0] * a[2] + v * b[4][0] * b[2] + w * e[4][0] * e[2]) / z, tv = (u * a[4][1] * a[2] + v * b[4][1] * b[2] + w * e[4][1] * e[2]) / z;
          const k = tex(tu, tv); if (k < 0) continue; L *= k; if (o.on != null && k > .6) C = o.on;
        }
        zb[i] = z; lum[i] = L; col[i] = C;
      }
    }
  }
  function dot(p, c, L = 1) {
    const q = view(p); if (q[2] < .4) return;
    const x = floor(V.x0 + V.w / 2 + q[0] / q[2] * V.f), y = floor(V.mid - q[1] / q[2] * V.f * V.a);
    if (x < V.x0 || x >= V.x0 + V.w || y < 0 || y >= rows) return;
    const i = y * cols + x, z = 1 / q[2]; if (z <= zb[i]) return; zb[i] = z; lum[i] = L * fog(q[2]); col[i] = c;
  }
  const seg = (a, b, c, L, n = 30) => { for (let i = 0; i <= n; i++) dot([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)], c, L); };
  function ground() {
    for (let y = 0; y < rows; y++) for (let x = V.x0; x < V.x0 + V.w; x++) {
      const i = y * cols + x; if (zb[i]) continue;
      const dx = (x + .5 - V.x0 - V.w / 2) / V.f, dy = -(y + .5 - V.mid) / (V.f * V.a);
      const y1 = V.cp * dy + V.sp * -1, z1 = V.cp * -1 - V.sp * dy * 1;
      const wy = V.cp * dy - V.sp * 1, wz0 = -(V.cp + V.sp * dy);
      const X = V.cy * dx - V.sy * wz0, Z = V.sy * dx + V.cy * wz0;
      if (wy < -.004) {
        const t = V.y / -wy, gx = V.x + X * t, gz = V.z + Z * t; if (t > 60) continue;
        const px = t / V.f * .62, pz = t * t / (V.y * V.f * V.a) * .55;
        const fx = abs(gx / 2 - Math.round(gx / 2)) * 2, fz = abs(gz / 2 - Math.round(gz / 2)) * 2;
        if (fx < px || fz < min(pz, .55)) { lum[i] = clamp(.62 - t / 70, .1, .6); col[i] = 5; }
      } else {
        const h = Math.atan2(X, -Z), e = Math.atan(wy / hypot(X, Z)), a = floor(h * 110), b = floor(e * 80), s = sin(a * 127.1 + b * 311.7) * 43758.5;
        if (s - floor(s) > .993) { lum[i] = .12 + .3 * abs(sin(s)); col[i] = 3; }
      }
    }
  }

  // ---- textures
  const bitmap = rowsOf => (u, v) => { const r = rowsOf[clamp(floor(v * rowsOf.length), 0, rowsOf.length - 1)], c = r[clamp(floor(u * r.length), 0, r.length - 1)]; return c === "#" ? 1 : .1; };
  const FACE = {
    idle: ["..............", "...##....##...", "...##....##...", "...##....##...", "..............", "...#......#...", "....######....", ".............."],
    blink: ["..............", "..............", "..............", "..####..####..", "..............", "...#......#...", "....######....", ".............."],
    talk: ["..............", "...##....##...", "...##....##...", "...##....##...", "..............", "....######....", "....#....#....", "....######...."],
    think: ["..............", "....##....##..", "....##....##..", "..............", "..............", "..............", ".....#####....", ".............."],
  };
  const HEART = [".............", "..###...###..", ".#####.#####.", ".###########.", "..#########..", "...#######...", ".....###.....", "......#......", "............."];
  const BOOK = [".............", ".#####.#####.", ".#...#.#...#.", ".#...#.#...#.", ".#...#.#...#.", ".#...#.#...#.", ".#####.#####.", "......#......", "............."];

  const M = {
    cube: box(1, 1, 1), ball: sphere(1), knot: knot(.5), ring: ring(1, .09), thin: ring(1, .035), pawn: cone(.5, .22, 1), pole: cone(1, 1, 1, 9), plate: plate(1, 1), dish: cone(.1, .5, .5),
  };
  // box with independent sides, via a cache of scaled meshes
  const cache = {}; const bx = (w, h, d) => cache[[w, h, d]] || (cache[[w, h, d]] = box(w, h, d));
  const pl = (w, h) => cache["p" + w + h] || (cache["p" + w + h] = plate(w, h));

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
  const EXHIBIT = [
    (T, t) => draw(M.knot, at(T, 0, 1.75, 0, t * .5, .35, 0, .5), 1),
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
      for (const p of CLOUD) { const d = ((p.a + TAU) % TAU); if (d < s) { const q = rot(R.m, p); dot([q[0] + R.p[0], q[1] + R.p[1], q[2] + R.p[2]], p.c, s - d < .35 ? 1.2 : .75); } }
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

  // ---- Sage
  function sage(P, t, s) {
    const step = s.walk ? sin(t * 9) : 0, bob = s.walk ? abs(cos(t * 9)) * .1 : sin(t * 2) * .035;
    const B = at(P, 0, 1.45 + bob, 0);
    draw(bx(.85, .95, .55), B, 0); draw(pl(.42, .3), at(B, 0, .12, .29), 1, { glow: .6 + .4 * sin(t * 3) });
    for (const k of [-1, 1]) {
      draw(bx(.24, .62, .28), at(at(B, k * .23, -.45, 0, 0, step * k * .7), 0, -.38, 0), 0);
      draw(bx(.32, .16, .48), at(at(B, k * .23, -.45, 0, 0, step * k * .7), 0, -.75, .08), 1);
      const point = k === s.side && !s.walk, S = at(B, k * .56, .3, 0, 0, point ? -.35 : -step * k * .6 - (s.talk && !point ? .5 + .25 * sin(t * 5) : 0), point ? k * (1.35 + .08 * sin(t * 2)) : k * .12);
      draw(bx(.2, .75, .22), at(S, 0, -.33, 0), 0); draw(M.ball, at(S, 0, -.78, 0, 0, 0, 0, .17), 1);
    }
    draw(bx(.25, .2, .25), at(B, 0, .57, 0), 3);
    const H = at(B, 0, 1.13, 0, s.look, s.talk ? sin(t * 4) * .05 : 0, s.think ? .14 : 0);
    draw(bx(1.45, 1.05, .95), H, 0);
    const face = s.think ? "think" : s.talk && floor(t * 8) % 2 ? "talk" : t % 4.3 < .14 ? "blink" : "idle";
    draw(pl(1.24, .84), at(H, 0, 0, .49), 2, { glow: 1, tex: bitmap(FACE[face]) });
    draw(bx(.07, .4, .07), at(H, .35, .7, 0), 3); draw(M.ball, at(H, .35, .98, 0, 0, 0, 0, .13), 1, { glow: s.talk ? .6 + .4 * sin(t * 12) : .4 });
  }

  // ---- scene and loop
  const GAP = 17, N = EXHIBIT.length, side = i => i % 2 ? 1 : -1;
  window.World = function (canvas) {
    const g = canvas.getContext("2d", { alpha: false }), calm = matchMedia("(prefers-reduced-motion: reduce)");
    const st = { from: 0, to: 0, k: 1, dur: 1, talk: false, think: false, stereo: false, yaw: 0, pitch: 0, pad: 0 };
    let cw, ch, atlas, dpr, last = 0, clock = 0;
    function fit() {
      dpr = min(2, devicePixelRatio || 1); const W = innerWidth, H = innerHeight;
      cw = W < 620 ? 4 : clamp(W / 230, 5, 9); ch = cw * 1.7;
      canvas.width = W * dpr; canvas.height = H * dpr;
      resize(Math.ceil(W / cw), Math.ceil(H / ch));
      atlas = document.createElement("canvas"); const w = Math.ceil(cw * dpr), h = Math.ceil(ch * dpr);
      atlas.width = w * RAMP.length; atlas.height = h * COLORS.length; atlas.w = w; atlas.h = h;
      const a = atlas.getContext("2d"); a.font = `700 ${ch * dpr * .82}px ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace`; a.textAlign = "center"; a.textBaseline = "middle";
      COLORS.forEach((c, r) => [...RAMP].forEach((s, i) => { a.globalAlpha = .68 + .32 * i / (RAMP.length - 1); a.fillStyle = c; a.fillText(s, (i + .5) * w, (r + .52) * h); }));
    }
    function scene(t) {
      const e = ease(st.k), pos = lerp(st.from, st.to, e), z = -pos * GAP, walking = st.k < 1;
      const eye = z + 8.2, views = st.stereo ? [-.13, .13] : [0];
      clear();
      const w = floor(cols / views.length), used = rows * (1 - (st.stereo ? 0 : st.pad)), asp = cw / ch;
      views.forEach((o, n) => {
        const yaw = st.yaw, pitch = st.pitch - .03;
        V = { x: o * cos(yaw), y: 2.5, z: eye, cy: cos(yaw), sy: sin(yaw), cp: cos(pitch), sp: sin(pitch), x0: n * w, w, a: asp, mid: used * .53, f: min(w * .93, used * 1.45 / asp) };
        const lo = max(0, floor(pos) - 1), hi = min(N - 1, Math.ceil(pos) + 1);
        for (let i = lo; i <= hi; i++) {
          const X = -side(i) * 2.15, Z = -i * GAP;
          draw(bx(2.9, .5, 2.9), at(I, X, .25, Z), 0, { dimBy: .62 }); draw(bx(2.5, .14, 2.5), at(I, X, .57, Z), 1, { dimBy: .8 });
          EXHIBIT[i](at(I, X, .65, Z), t);
          for (const k of [-1, 1]) { draw(bx(.35, 5.4, .35), at(I, k * 5.6, 2.7, Z - 6), 0, { dimBy: .6 }); seg([k * 5.4, .1, Z - 6], [k * 5.4, 5.2, Z - 6], 1, .8, 40); }
          draw(bx(11.6, .35, .35), at(I, 0, 5.4, Z - 6), 1, { dimBy: .8 });
        }
        const cur = Math.round(pos), a = side(st.from) * 2.1, b = side(st.to) * 2.1, back = st.to < st.from;
        const gx = walking ? lerp(a, b, e) : b;
        sage(at(I, gx, 0, z + .7, walking ? (back ? 0 : PI) : -gx * .07), t, { walk: walking, talk: st.talk && !walking, think: st.think, side: -side(st.to), look: walking ? 0 : -gx * .1 });
        ground();
      });
    }
    function paint() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0c0807"; g.fillRect(0, 0, canvas.width, canvas.height);
      const L = RAMP.length - 1, sx = cw * dpr, sy = ch * dpr;
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        const v = lum[i]; if (v <= 0) continue; const k = clamp(Math.ceil(v * L), 1, L);
        g.drawImage(atlas, k * atlas.w, col[i] * atlas.h, atlas.w, atlas.h, Math.round(x * sx), Math.round(y * sy), atlas.w, atlas.h);
      }
      if (st.stereo) { g.fillStyle = "#0c0807"; g.fillRect(canvas.width / 2 - 3 * dpr, 0, 6 * dpr, canvas.height); }
    }
    function tick(now) {
      requestAnimationFrame(tick); if (now - last < 31) return;
      const dt = min(.1, (now - last) / 1000); last = now;
      if (st.k < 1) { st.k = calm.matches ? 1 : min(1, st.k + dt / st.dur); if (st.k === 1) api.onarrive && api.onarrive(st.to); }
      if (calm.matches) clock = 2.2; else clock += dt;
      if (!api.dragging) { st.yaw *= .9; st.pitch *= .9; }
      scene(clock); paint();
    }
    const api = {
      state: st, dragging: false,
      go(i) { const e = ease(st.k); if (st.k < 1) { st.from = Math.round(lerp(st.from, st.to, e)); } else st.from = st.to; st.to = i; st.k = i === st.from ? .999 : 0; st.dur = 1.5 + .45 * min(5, abs(i - st.from)); },
      frame(t, set) { Object.assign(st, set); scene(t); paint(); }, start() { requestAnimationFrame(tick); }, fit,
    };
    fit(); addEventListener("resize", fit); return api;
  };
})();
