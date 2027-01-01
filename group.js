// 群論計算：把轉法當成置換來算。只做數學，不碰畫面，群論課程的實驗和題目都用它。
// 慣例和五份參考資料相同：由左往右做，XY 是先做 X 再做 Y；交換子 [X, Y] = X Y X⁻¹ Y⁻¹；共軛是 Z X Z⁻¹。
const Group = (() => {
  const C = typeof module !== 'undefined' ? require('./cube.js') : Cube;
  const { CORNERS, EDGES, FACES } = C;
  const ID = [...Array(54).keys()];
  const mul = (a, b) => b.map(i => a[i]);               // 先 a 再 b；p[j] 是轉完後第 j 格的貼紙原本在哪一格
  const inverse = a => { const r = []; a.forEach((v, i) => { r[v] = i; }); return r; };
  const isOne = p => p.every((v, i) => v === i);
  const same = (a, b) => a.every((v, i) => v === b[i]);
  const perm = moves => C.apply(ID, typeof moves === 'string' ? C.expand(moves) : moves);
  const back = moves => moves.map(C.invert).reverse();
  const commutator = (x, y) => [...x, ...y, ...back(x), ...back(y)];
  const conjugate = (z, x) => [...z, ...x, ...back(z)];
  const centred = p => [4, 13, 22, 31, 40, 49].every(i => p[i] === i); // 六個中心都在原位，才是六個面轉出來的樣子

  /* ── 四元組 (v, ρ, w, σ) ──
     ρ[i]：原本在第 i 個角位置的塊，現在在哪個位置；σ 是邊塊。
     v[j]：現在在位置 j 的角塊，參考貼紙（原本朝上或朝下那片）從 j 的參考格順時針偏了幾格，0、1、2。
     w[j]：同樣的意思，邊塊是 0 或 1。參考格就是 CORNERS、EDGES 名稱的第一個字母。 */
  const cc = CORNERS.map(C.cells), ec = EDGES.map(C.cells);
  function tuple(p) {
    const one = cells => {
      const to = [], turn = [];
      cells.forEach((here, j) => { const from = cells.findIndex(c => c.includes(p[here[0]])); to[from] = j; turn[j] = here.findIndex(x => p[x] === cells[from][0]); });
      return [to, turn];
    };
    const [rho, v] = one(cc), [sigma, w] = one(ec);
    return { v, rho, w, sigma };
  }
  // 反過來：由四元組做出貼紙排列。拆開重裝的方塊（不一定轉得出來）也可以
  function assemble({ v, rho, w, sigma }) {
    const p = ID.slice();
    for (const [cells, to, turn] of [[cc, rho, v], [ec, sigma, w]])
      to.forEach((j, from) => cells[from].forEach((x, k) => { p[cells[j][(k + turn[j]) % cells[j].length]] = x; }));
    return p;
  }
  const cyclesOf = to => { const seen = new Set(), out = []; to.forEach((_, i) => { if (seen.has(i)) return; const c = []; for (let k = i; !seen.has(k); k = to[k]) { seen.add(k); c.push(k); } if (c.length > 1) out.push(c); }); return out; };
  const sign = to => cyclesOf(to).reduce((s, c) => c.length % 2 ? s : -s, 1);
  const sum = a => a.reduce((x, y) => x + y, 0);
  // 三個不變量：排列奇偶是否相同、角塊方向總和、邊塊方向總和。全部是 0 才轉得回來
  const invariants = t => ({ parity: sign(t.rho) === sign(t.sigma) ? 0 : 1, twist: sum(t.v) % 3, flip: sum(t.w) % 2 });
  const legal = t => { const i = invariants(t); return !i.parity && !i.twist && !i.flip; };

  /* ── 循環：每個循環經過哪些位置，繞一圈後扭了多少 ── */
  function cycles(p) {
    const t = tuple(p), out = [];
    for (const [type, names, to, turn, k] of [['角塊', CORNERS, t.rho, t.v, 3], ['邊塊', EDGES, t.sigma, t.w, 2]])
      to.forEach((_, i) => {
        const c = []; let n = i, s = 0; do { c.push(n); n = to[n]; s += turn[n]; } while (n !== i);
        if (Math.min(...c) !== i || (c.length === 1 && !(s % k))) return;
        out.push({ type, places: c.map(x => names[x]), turn: s % k, need: c.length * (s % k ? k : 1) });
      });
    return out;
  }
  // 循環型：共軛的元素一定相同。例如「角塊 2+ 2−、邊塊 3」
  const MARK = { 角塊: ['', '₊', '₋'], 邊塊: ['', '₊'] };
  const typeOf = p => { const cs = cycles(p), part = t => cs.filter(c => c.type === t).sort((a, b) => b.places.length - a.places.length || a.turn - b.turn).map(c => c.places.length + MARK[t][c.turn]).join(' '); return ['角塊', '邊塊'].map(t => [t, part(t)]).filter(x => x[1]).map(x => x.join(' ')).join('，') || '不動'; };
  const show = (p, type) => cycles(p).filter(c => !type || c.type === type).map(c => `(${c.places.join(' ')})${MARK[c.type][c.turn]}`).join(' ') || '不動';
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const order = p => cycles(p).reduce((a, c) => a / gcd(a, c.need) * c.need, 1);
  // 支集：被移動或轉向的塊，用位置的名稱表示
  const support = p => [...CORNERS, ...EDGES].filter(n => C.cells(n).some(i => p[i] !== i));

  /* ── Schreier–Sims：不必列出元素，就能算出子群的大小，也能判斷一個元素在不在裡面 ── */
  function generate(gens) {
    const levels = [];
    const sift = (p, from = 0) => { for (let i = from; i < levels.length; i++) { const u = levels[i].orbit.get(p[levels[i].point]); if (!u) return [p, i]; p = mul(u, p); } return [p, levels.length]; };
    const add = (p, i) => {
      if (i === levels.length) { const point = p.findIndex((v, k) => v !== k); levels.push({ point, gens: [], orbit: new Map([[point, ID]]) }); }
      const L = levels[i]; L.gens.push(p);
      const queue = [...L.orbit.keys()].map(x => [x, [p]]);
      for (let h = 0; h < queue.length; h++) {
        const [x, gs] = queue[h];
        for (const g of gs) {
          const y = g[x], t = mul(g, inverse(L.orbit.get(x)));
          if (!L.orbit.has(y)) { L.orbit.set(y, inverse(t)); queue.push([y, L.gens]); }
          else { const [r, j] = sift(mul(L.orbit.get(y), t), i + 1); if (!isOne(r)) for (let z = i + 1; z <= j; z++) add(r, z); }
        }
      }
    };
    for (const p of gens) { const [r, j] = sift(p); if (!isOne(r)) for (let z = 0; z <= j; z++) add(r, z); }
    return { has: p => isOne(sift(p)[0]), order: levels.reduce((n, l) => n * BigInt(l.orbit.size), 1n), orbits: levels.map(l => l.orbit.size) };
  }
  const factor = n => { const out = []; for (let p = 2n; p * p <= n; p++) { let k = 0; while (n % p === 0n) { n /= p; k++; } if (k) out.push([p, k]); } if (n > 1n) out.push([n, 1]); return out; };
  const ORDER = 43252003274489856000n;

  /* ── Cayley 圖：從單位元素一層一層往外走 ──
     gens 是 [{name, perm}]。走完或超過 max 就停。回傳每個距離各有幾個元素；keep 時連同節點和邊 */
  function ball(gens, { max = 50000, depth = Infinity, keep = false } = {}) {
    const key = p => String.fromCharCode(...p), seen = new Map([[key(ID), 0]]), counts = [1], nodes = [ID], edges = [];
    let layer = [ID], full = true;
    while (layer.length && counts.length <= depth) {
      const next = [];
      for (const p of layer) { const from = seen.get(key(p)); gens.forEach((g, k) => { const q = mul(p, g.perm), s = key(q); if (!seen.has(s)) { seen.set(s, nodes.length); nodes.push(q); next.push(q); } if (keep) edges.push([from, seen.get(s), k]); }); if (nodes.length > max) { full = false; break; } }
      if (!full) break;
      if (next.length) counts.push(next.length); layer = next;
    }
    return { counts, size: nodes.length, full: full && !layer.length, nodes, edges };
  }
  return { ID, mul, inverse, isOne, same, perm, back, commutator, conjugate, centred, tuple, assemble, cyclesOf, sign, invariants, legal, cycles, typeOf, show, order, support, generate, factor, ORDER, ball, CORNERS, EDGES, FACES };
})();
if (typeof module !== 'undefined') module.exports = Group;
