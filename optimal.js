/* 步數最少解法：只用指定的層，盡量找最短的解。
   一步的算法：轉一層算一步（R、R2、R'、M 都是一步），整顆轉動 x、y、z 不算步數。
   1. 雙向搜尋：從方塊和完成的樣子同時一層一層往外找。先碰到的一定是最短，可以證明。
   2. 兩段式搜尋（Kociemba）：雙向搜尋到不了的深度，改在時限內不斷找更短的解，但不保證最短。
   搜尋都切成小段，讓網頁不會卡住。不碰畫面，也能在 Node 執行。 */
const Optimal = (() => {
  const C = typeof require === 'function' ? require('./cube.js') : Cube;
  const LAYERS = [...'RUFLDBMESxyz'], TURNS = ['', '2', "'"];
  const isTurn = l => 'xyz'.includes(l);
  const ID = [...Array(54).keys()];
  const mul = (a, b) => b.map(i => a[i]);                // 先 a 再 b
  const inverse = a => { const r = []; a.forEach((v, i) => { r[v] = i; }); return r; };
  const permOf = ms => C.apply(ID, ms);

  /* ── 整顆方塊的 24 種拿法 ── */
  const ROT = [ID], rotIndex = new Map([[ID.join(), 0]]);
  for (let i = 0; i < ROT.length; i++) for (const m of ['x', 'y']) {
    const p = mul(ROT[i], permOf([m])), k = p.join();
    if (!rotIndex.has(k)) { rotIndex.set(k, ROT.length); ROT.push(p); }
  }
  const ROTI = ROT.map(inverse);

  /* ── 27 種核心轉法：18 種面轉，加上用兩個面轉表示的中層轉（中心不動） ── */
  const CORE = [];
  for (const f of 'URFDLB') for (const t of TURNS) CORE.push([f + t]);
  for (const [a, b] of [['D', 'U'], ['L', 'R'], ['F', 'B']]) for (const t of TURNS) CORE.push([a + t, C.invert(b + t)]);
  const COREP = CORE.map(permOf), coreIndex = new Map(COREP.map((p, i) => [p.join(), i]));
  const AXIS = CORE.map((_, i) => i < 18 ? (i / 3 | 0) % 3 : (i - 18) / 3 | 0);
  const RANK = CORE.map((_, i) => i < 18 ? (i / 9 | 0) : 2);

  /* 在拿法 q 之下轉 m，等於哪個核心轉法，之後的拿法是哪個 */
  const actions = {};
  for (const l of LAYERS) for (const t of TURNS) {
    const m = l + t, p = permOf([m]);
    actions[m] = ROT.map((q, qi) => {
      const base = mul(mul(ROTI[qi], p), ID);
      if (isTurn(l)) return { core: -1, q: rotIndex.get(mul(inverse(p), q).join()) };
      for (let r = 0; r < 24; r++) {
        const c = coreIndex.get(mul(base, ROT[r]).join());
        if (c !== undefined) return { core: c, q: r };
      }
    });
  }

  /* ── 座標：角塊方向、邊塊方向、角塊位置、三組邊塊的位置 ── */
  const CN = C.CORNERS, EN = C.EDGES;
  // 邊塊改排成：先 8 個上下層，再 4 個中層
  const EO_ORDER = [...EN.filter(e => /[UD]/.test(e)), ...EN.filter(e => !/[UD]/.test(e))];
  const cc = CN.map(n => C.cells(n)), ec = EO_ORDER.map(n => C.cells(n));
  const locate = (cells, c) => { for (let p = 0; p < cells.length; p++) { const o = cells[p].indexOf(c); if (o >= 0) return [p, o]; } };
  const cubieOf = p => ({                                // 每個位置現在是哪一塊、轉了幾格
    c: cc.map(cs => locate(cc, p[cs[0]])), e: ec.map(cs => locate(ec, p[cs[0]])),
  });
  const COREC = COREP.map(cubieOf);
  const rank = a => { let r = 0; for (let i = 0; i < a.length; i++) { let k = 0; for (let j = i + 1; j < a.length; j++) if (a[j] < a[i]) k++; r = r * (a.length - i) + k; } return r; };
  const unrank = (r, n) => { const d = []; for (let i = 1; i <= n; i++) { d.unshift(r % i); r = r / i | 0; } const left = [...Array(n).keys()]; return d.map(k => left.splice(k, 1)[0]); };
  const N4 = 11880;
  const id4 = new Int32Array(12 ** 4).fill(-1), list4 = [];
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) for (let c = 0; c < 12; c++) for (let d = 0; d < 12; d++) {
    if (a !== b && a !== c && a !== d && b !== c && b !== d && c !== d) { id4[((a * 12 + b) * 12 + c) * 12 + d] = list4.length; list4.push([a, b, c, d]); }
  }
  const enc4 = a => id4[((a[0] * 12 + a[1]) * 12 + a[2]) * 12 + a[3]];
  const setOf = new Int16Array(N4), setId = {};
  let nset = 0;
  list4.forEach((a, i) => { const k = [...a].sort((x, y) => x - y).join(); setOf[i] = setId[k] ??= nset++; });

  let T = null;
  function tables() {
    if (T) return T;
    const M = 27, co = new Uint16Array(2187 * M), eo = new Uint16Array(2048 * M), cp = new Uint16Array(40320 * M), e4 = new Uint16Array(N4 * M), ud = new Uint16Array(40320 * M);
    const g1 = [];
    COREC.forEach((mv, m) => {
      const { c, e } = mv;
      for (let i = 0; i < 2187; i++) {
        const o = []; let v = i, s = 0; for (let k = 6; k >= 0; k--) { o[k] = v % 3; s += o[k]; v = v / 3 | 0; } o[7] = (3 - s % 3) % 3;
        let r = 0; for (let k = 0; k < 7; k++) r = r * 3 + (o[c[k][0]] + c[k][1]) % 3; co[i * M + m] = r;
      }
      for (let i = 0; i < 2048; i++) {
        const o = []; let v = i, s = 0; for (let k = 10; k >= 0; k--) { o[k] = v & 1; s += o[k]; v >>= 1; } o[11] = s & 1;
        let r = 0; for (let k = 0; k < 11; k++) r = r * 2 + (o[e[k][0]] ^ e[k][1]); eo[i * M + m] = r;
      }
      const to = []; e.forEach(([p], j) => { to[p] = j; });
      for (let i = 0; i < N4; i++) e4[i * M + m] = enc4(list4[i].map(p => to[p]));
      const keep = e.slice(0, 8).every(([p]) => p < 8) && e.every(([, o]) => !o) && c.every(([, o]) => !o);
      if (keep) g1.push(m);
      for (let i = 0; i < 40320; i++) {
        const a = unrankCache(i); let r = [];
        for (let k = 0; k < 8; k++) r[k] = a[c[k][0]];
        cp[i * M + m] = rank(r);
        if (keep) { for (let k = 0; k < 8; k++) r[k] = a[e[k][0]]; ud[i * M + m] = rank(r); }
      }
    });
    perms = null;
    return T = { M, co, eo, cp, e4, ud, g1 };
  }
  let perms = null;
  const unrankCache = i => (perms ??= Array.from({ length: 40320 }, (_, k) => unrank(k, 8)))[i];

  function coords(p) {                                   // p：中心在原位的貼紙排列
    const { c, e } = cubieOf(p), at = [];
    e.forEach(([k], j) => { at[k] = j; });
    return {
      co: c.slice(0, 7).reduce((r, [, o]) => r * 3 + o, 0), eo: e.slice(0, 11).reduce((r, [, o]) => r * 2 + o, 0),
      cp: rank(c.map(x => x[0])), a: enc4(at.slice(0, 4)), b: enc4(at.slice(4, 8)), s: enc4(at.slice(8)),
    };
  }

  /* 貼紙顏色 → 貼紙排列。每個位置寫著它原本在哪裡。 */
  function stickers(state) {
    const p = [];
    ID.filter(i => i % 9 === 4).forEach(i => { p[i] = 'URFDLB'.indexOf(state[i]) * 9 + 4; });
    for (const n of [...CN, ...EN]) {
      const here = C.cells(n), col = here.map(c => state[c]);
      const home = [...CN, ...EN].find(m => m.length === n.length && [...m].every(f => col.includes(f)));
      here.forEach((c, k) => { p[c] = C.cells(home)[home.indexOf(col[k])]; });
    }
    return p;
  }

  /* ── 只用這些層，到不到得了：Schreier-Sims，不必列出所有狀態 ── */
  const groups = new Map();
  function group(layers) {
    const key = LAYERS.filter(l => layers.includes(l)).join('');
    if (groups.has(key)) return groups.get(key);
    const levels = [];                                   // {point, gens, orbit: Map(點 → 代表排列的反排列)}
    const sift = (p, from = 0) => {
      for (let i = from; i < levels.length; i++) {
        const u = levels[i].orbit.get(p[levels[i].point]);
        if (!u) return [p, i];
        p = mul(u, p);
      }
      return [p, levels.length];
    };
    const add = (p, i) => {                              // p 固定前 i 個基點
      if (i === levels.length) { const point = p.findIndex((v, k) => v !== k); levels.push({ point, gens: [], orbit: new Map([[point, ID]]) }); }
      const L = levels[i]; L.gens.push(p);
      const queue = [...L.orbit.keys()].map(x => [x, [p]]);
      for (let h = 0; h < queue.length; h++) {
        const [x, gens] = queue[h];
        for (const g of gens) {
          const ux = inverse(L.orbit.get(x)), y = g[x], t = mul(g, ux);     // t：基點 → y
          if (!L.orbit.has(y)) { L.orbit.set(y, inverse(t)); queue.push([y, L.gens]); }
          else { const [r, j] = sift(mul(L.orbit.get(y), t), i + 1); if (r.some((v, k) => v !== k)) for (let z = i + 1; z <= j; z++) add(r, z); }
        }
      }
    };
    for (const l of LAYERS.filter(l => layers.includes(l))) {
      const p = permOf([l]), [r, j] = sift(p);
      if (r.some((v, k) => v !== k)) for (let z = 0; z <= j; z++) add(r, z);
    }
    const g = { has: p => sift(p)[0].every((v, k) => v === k), size: levels.reduce((n, l) => n * l.orbit.size, 1) };
    groups.set(key, g);
    return g;
  }
  const reachable = (state, layers) => { const p = stickers(state), g = group(layers); return ROT.some(r => g.has(mul(r, p))); };

  /* ── 這些層在每種拿法下能做的核心轉法 ── */
  function movesFor(layers) {
    const turns = layers.filter(isTurn).flatMap(l => TURNS.map(t => l + t)), acts = layers.filter(l => !isTurn(l)).flatMap(l => TURNS.map(t => l + t));
    const cls = Array(24).fill(-1), members = [];
    for (let q = 0; q < 24; q++) if (cls[q] < 0) {
      const id = members.length, list = [q]; cls[q] = id;
      for (let h = 0; h < list.length; h++) for (const m of turns) { const n = actions[m][list[h]].q; if (cls[n] < 0) { cls[n] = id; list.push(n); } }
      members.push(list);
    }
    const next = members.map(qs => {
      const seen = new Map();
      for (const q of qs) for (const m of acts) { const a = actions[m][q], k = a.core * 24 + cls[a.q]; if (!seen.has(k)) seen.set(k, { core: a.core, to: cls[a.q] }); }
      return [...seen.values()];
    });
    return { cls, members, next, turns, acts };
  }
  /* 核心轉法串 → 真正要轉的步驟；需要時插入最少的整顆轉動 */
  function spell(path, q0, mv) {
    let best = new Map([[q0, { n: 0, out: null }]]);
    const spin = () => {
      const q = [...best.keys()].sort((a, b) => best.get(a).n - best.get(b).n);
      for (let h = 0; h < q.length; h++) for (const m of mv.turns) {
        const to = actions[m][q[h]].q, cur = best.get(q[h]);
        if (!best.has(to) || best.get(to).n > cur.n + 1) { best.set(to, { n: cur.n + 1, out: { m, prev: cur.out } }); q.push(to); }
      }
    };
    for (const core of path) {
      spin();
      const nx = new Map();
      for (const [q, v] of best) for (const m of mv.acts) { const a = actions[m][q]; if (a.core === core && (!nx.has(a.q) || nx.get(a.q).n > v.n)) nx.set(a.q, { n: v.n, out: { m, prev: v.out } }); }
      best = nx;
    }
    let o = [...best.values()].sort((a, b) => a.n - b.n)[0].out; const out = [];
    for (; o; o = o.prev) out.unshift(o.m);
    return out;
  }

  /* 只看兩個座標 (a, b) 的最短距離，編號是 a × nb + b。ta、tb 是轉法表 */
  function* distances(na, nb, b0, cores, ta, tb) {
    const d = new Uint8Array(na * nb).fill(255), queue = new Int32Array(na * nb), k = cores.length, ms = Int32Array.from(cores);
    let end = 1; queue[0] = b0; d[b0] = 0;
    for (let h = 0; h < end; h++) {
      const v = queue[h], a = v / nb | 0, b = v - a * nb, n = d[v] + 1, ra = a * 27, rb = b * 27;
      for (let i = 0; i < k; i++) { const m = ms[i], w = ta[ra + m] * nb + tb[rb + m]; if (d[w] === 255) { d[w] = n; queue[end++] = w; } }
      if (!(h & 32767)) yield;
    }
    return d;
  }

  /* ── 求解：呼叫 step(毫秒) 直到 done ──
     best：目前最短的解；proven：已證明最短；least：已確認至少要幾步
     到了時限就停；改大 limit、把 done 設回 false，可以從停下來的地方繼續找 */
  function start(state, layers, { limit = 8000, size = 700000 } = {}) {
    layers = LAYERS.filter(l => layers.includes(l));
    const job = { done: false, limit, possible: true, best: null, length: Infinity, proven: false, least: 0, spent: 0 };
    const finish = () => { job.done = true; return job; };
    if (C.isSolved(state)) { Object.assign(job, { best: [], length: 0, proven: true }); job.step = () => job; return finish(); }
    if (!reachable(state, layers)) { job.possible = false; job.step = () => job; return finish(); }
    const run = search(); job.step = ms => {
      const t = now(), end = t + ms; let r;
      do r = run.next(end); while (!r.done && now() < end);
      job.spent += now() - t;
      if (r.done || job.spent > job.limit * (job.best ? 1 : 5)) finish();
      return job;
    };
    return job;

    function* search() {
      const { M, co, eo, cp, e4, ud, g1 } = tables(); yield;
      const mv = movesFor(layers), S = stickers(state), centre = ROT.findIndex(r => [4, 13, 22, 31, 40, 49].every(c => S[r[c]] === c));
      const found = (path, q0) => {
        const moves = spell(path, q0, mv);
        if (path.length < job.length) { job.best = moves; job.length = path.length; if (job.length <= job.least) job.proven = true; }
      };
      const X = coords(mul(S, ROT[centre])), home = coords(ID), q0 = mv.cls[centre];
      yield;

      /* 1. 雙向搜尋。反方向從完成的樣子出發，每一種最後的拿法都算 */
      const bits = 22, mask = (1 << bits) - 1, slot = new Int32Array(1 << bits).fill(-1);
      const cap = size * 2 + 64, A = new Int32Array(cap), B = new Int32Array(cap), D = new Int32Array(cap), par = new Int32Array(cap), via = new Int8Array(cap), side = new Uint8Array(cap);
      let n = 0;
      const look = (a, b, c) => {
        let h = Math.imul(Math.imul(a, 0x9E3779B1) ^ b, 0x85EBCA6B) ^ Math.imul(c, 0xC2B2AE35); h = (h ^ h >>> 15) & mask;
        for (; ;) { const j = slot[h]; if (j < 0) return ~h; if (A[j] === a && B[j] === b && D[j] === c) return j; h = h + 1 & mask; }
      };
      const push = (h, a, b, c, p, m, s) => { slot[h] = n; A[n] = a; B[n] = b; D[n] = c; par[n] = p; via[n] = m; side[n] = s; return n++; };
      const pack = (x, o) => [(x.co * 2048 + x.eo) * 24 + o, x.cp * N4 + x.a, x.b * N4 + x.s];
      const f0 = pack(X, q0); push(~look(...f0), ...f0, -1, -1, 0);
      const alive = new Set([q0]); for (const o of alive) for (const e of mv.next[o]) alive.add(e.to);
      let back = [];
      for (const o of alive) { const k = pack(home, o), h = look(...k); if (h < 0) back.push(push(~h, ...k, -1, -1, 1)); }
      let front = [0], fd = 0, bd = 0;
      const prev = mv.next.map(() => []);                // 反方向：從哪個拿法、用哪個核心轉法來到這裡
      mv.next.forEach((es, o) => es.forEach(e => prev[e.to].push({ core: e.core, undo: e.core - e.core % 3 + 2 - e.core % 3, to: o })));
      const trail = i => { const r = []; for (; par[i] >= 0; i = par[i]) r.push(via[i]); return r; };
      let meet = null, count = 0;
      while (!meet && front.length && back.length) {
        const fwd = front.length <= back.length, now_ = fwd ? front : back, nx = [];
        if (n + now_.length * 3 > size * 2) break;
        let full = false;
        for (const i of now_) {
          const a = A[i], b = B[i], c = D[i], o = a % 24, x = (a - o) / 24, cO = x >> 11, eO = x & 2047, cP = b / N4 | 0, a4 = b % N4, b4 = c / N4 | 0, s4 = c % N4;
          for (const e of fwd ? mv.next[o] : prev[o]) {
            const m = fwd ? e.core : e.undo;
            const k1 = (co[cO * M + m] * 2048 + eo[eO * M + m]) * 24 + e.to, k2 = cp[cP * M + m] * N4 + e4[a4 * M + m], k3 = e4[b4 * M + m] * N4 + e4[s4 * M + m];
            const h = look(k1, k2, k3);
            if (h >= 0) { if (side[h] !== (fwd ? 0 : 1)) { meet = fwd ? [...trail(i).reverse(), m, ...trail(h)] : [...trail(h).reverse(), e.core, ...trail(i)]; break; } continue; }
            if (n >= size * 2) { full = true; break; }
            nx.push(push(~h, k1, k2, k3, i, e.core, fwd ? 0 : 1));
          }
          if (meet || full) break;
          if (!(++count & 1023)) yield;
        }
        if (meet || full) break;
        if (fwd) { front = nx; fd++; } else { back = nx; bd++; }
        job.least = fd + bd + 1;
      }
      if (meet) { job.least = Math.min(job.least || 1, meet.length); found(meet, centre); job.proven = true; return; }
      yield;

      /* 2. 兩段式。換三個方向各找一次，輪流加深 */
      // 中層轉讓選擇變多，第一個解反而難找。先不用中層找一個解，再從那裡往下縮短
      const outerOnly = layers.filter(l => !'MES'.includes(l));
      if (outerOnly.length < layers.length && reachable(state, outerOnly)) {
        const easy = start(state, outerOnly, { limit: 800, size: 1000 });
        while (!easy.done && !(easy.best && easy.length < 24)) { easy.step(10); yield; }
        if (easy.best) { job.best = easy.best; job.length = easy.length; job.proven = job.length <= job.least; if (job.proven) return; }
      }
      const all = [...new Set([...alive].flatMap(o => mv.next[o].map(e => e.core)))];
      const tries = [];
      const relabel = (p, g) => mul(mul(ROTI[g], p), ROT[g]);
      for (const g of [0, ROT.findIndex(r => r[4] === 13), ROT.findIndex(r => r[4] === 22)]) {
        const P = relabel(mul(S, ROT[centre]), g), q = rotIndex.get(mul(ROT[centre], ROT[g]).join());
        const reach = new Set([mv.cls[q]]); for (const o of reach) for (const e of mv.next[o]) reach.add(e.to);
        const cores = [...new Set([...reach].flatMap(o => mv.next[o].map(e => e.core)))], inner = cores.filter(m => g1.includes(m));
        const key = cores.join() + '|' + mv.cls.join();
        let t = prunes.get(key);
        if (!t) {
          const ns = 495, S0 = setOf[home.s], sets = new Uint16Array(ns * M), rep = []; for (let i = 0; i < N4; i++) rep[setOf[i]] ??= i;
          for (let i = 0; i < ns; i++) for (let m = 0; m < M; m++) sets[i * M + m] = setOf[e4[rep[i] * M + m]];
          t = { sets, S0 };
          t.co = yield* distances(2187, ns, S0, cores, co, sets);
          t.eo = yield* distances(2048, ns, S0, cores, eo, sets);
          const sp = new Int8Array(N4).fill(-1), sl = []; for (let i = 0; i < N4; i++) if (setOf[i] === S0) { sp[i] = sl.length; sl.push(i); }
          const h0 = sp[home.s], mid = new Uint8Array(24 * M); // 中層四塊的排列
          sl.forEach((v, i) => inner.forEach(m => { mid[i * M + m] = sp[e4[v * M + m]]; }));
          t.sp = sp; t.sl = sl;
          t.cp = yield* distances(40320, 24, h0, inner, cp, mid);
          t.ud = yield* distances(40320, 24, h0, inner, ud, mid);
          // 拿法會影響能轉哪些層時，把拿法也算進距離裡（反著走，所以要反過來找）
          t.held = null;
          if (reach.size > 1) {
            const into = mv.next.map(() => []);
            mv.next.forEach((es, o) => es.forEach(e => { if (g1.includes(e.core)) into[e.to].push({ undo: e.core - e.core % 3 + 2 - e.core % 3, o }); }));
            const from = table => {
              const d = new Uint8Array(40320 * 24).fill(255); let list = [...reach], k = 0; list.forEach(o => { d[o] = 0; });
              while (list.length) { k++; const nx = []; for (const v of list) for (const e of into[v % 24]) { const w = table[(v / 24 | 0) * M + e.undo] * 24 + e.o; if (d[w] === 255) { d[w] = k; nx.push(w); } } list = nx; }
              return d;
            };
            t.held = [from(cp)]; yield; t.held.push(from(ud)); yield;
          }
          if (prunes.size > 8) prunes.clear();
          prunes.set(key, t);
        }
        // 每種拿法排好順序：能進第二段的轉法另外列
        const outer = mv.next, in2 = mv.next.map(es => es.filter(e => g1.includes(e.core)));
        tries.push({ t, x: coords(P), o: mv.cls[q], q, outer, in2 });
      }
      const udOf = (a, b) => { const at = []; list4[a].forEach((p, k) => { at[p] = k; }); list4[b].forEach((p, k) => { at[p] = k + 4; }); return rank(at); };
      const path = []; let nodes = 0, budget = 0, patience = 30000;
      const blocked = (l, m) => l >= 0 && AXIS[l] === AXIS[m] && RANK[m] <= RANK[l];
      const second = (y, t, cP, u, s, o, left, last) => {
        let h = Math.max(t.cp[cP * 24 + s], t.ud[u * 24 + s]);
        if (t.held) h = Math.max(h, t.held[0][cP * 24 + o], t.held[1][u * 24 + o]);
        if (h > left) return false;
        if (!h) return true;
        if (--budget < 0) return false;
        for (const e of y.in2[o]) {
          const m = e.core; if (blocked(last, m)) continue;
          path.push(m);
          if (second(y, t, cp[cP * M + m], ud[u * M + m], t.sp[e4[t.sl[s] * M + m]], e.to, left - 1, m)) return true;
          path.pop();
        }
        return false;
      };
      /* 第一段用自己的堆疊，才能隨時停下來 */
      function* first(y, depth) {
        const { t } = y, st = [];
        const frame = (x, o, left, last) => ({ x, o, left, last, i: 0 });
        const cost = x => Math.max(t.co[x[0] * 495 + setOf[x[5]]], t.eo[x[1] * 495 + setOf[x[5]]]);
        const root = [y.x.co, y.x.eo, y.x.cp, y.x.a, y.x.b, y.x.s];
        path.length = 0;
        if (cost(root) > depth) return;
        st.push(frame(root, y.o, depth, -1));
        while (st.length) {
          if (!(++nodes & 255)) yield;
          const f = st[st.length - 1];
          if (!f.left) {
            let room = Math.min(job.length - 1 - depth, 40 - depth);
            const s = t.sp[f.x[5]], u = udOf(f.x[3], f.x[4]), low = Math.max(t.cp[f.x[2] * 24 + s], t.ud[u * 24 + s], t.held ? Math.max(t.held[0][f.x[2] * 24 + f.o], t.held[1][u * 24 + f.o]) : 0);
            path.length = depth;
            if (low <= room) {
              for (let d = low, spare = patience; d <= room && spare > 0; d++) {
                budget = spare;
                if (second(y, t, f.x[2], u, s, f.o, d, f.last)) { found([...path], y.q); path.length = depth; break; }
                spare = budget; path.length = depth;
              }
              if (job.proven) return;
              if (!job.best) patience = Math.min(patience * 1.2, 1e6);
            }
            st.pop(); path.length = Math.max(0, depth - 1); continue;
          }
          const es = y.outer[f.o];
          if (f.i >= es.length) { st.pop(); path.length = Math.max(0, st.length - 1); continue; }
          const e = es[f.i++], m = e.core; if (blocked(f.last, m)) continue;
          const c1 = co[f.x[0] * M + m], c2 = eo[f.x[1] * M + m], s = e4[f.x[5] * M + m], ss = setOf[s], h = Math.max(t.co[c1 * 495 + ss], t.eo[c2 * 495 + ss]);
          if (h > f.left - 1) continue;
          path.length = st.length - 1; path.push(m);
          st.push(frame([c1, c2, cp[f.x[2] * M + m], e4[f.x[3] * M + m], e4[f.x[4] * M + m], s], e.to, f.left - 1, m));
        }
      }
      for (let depth = 0; depth < job.length && depth <= 30; depth++) for (const y of tries) {
        yield* first(y, depth);
        if (job.proven) return;
      }
    }
  }
  const prunes = new Map();
  const now = () => (typeof performance === 'object' ? performance : Date).now();

  function solve(state, layers, options) { const j = start(state, layers, options); while (!j.done) j.step(200); return j; }

  return { LAYERS, start, solve, reachable, group, isTurn };
})();
if (typeof module !== 'undefined') module.exports = Optimal;
