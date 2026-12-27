// 找重複公式：看目前的方塊是不是「一段短公式重複幾次」轉出來的。
// 狀態不會記錄過程，所以這裡只能把短公式全部試一遍，列出總步數最少的幾條。
const Repeats = (() => {
  const C = typeof module !== 'undefined' ? require('./cube.js') : Cube;
  const FACES6 = 'RUFLDB', SLICES = 'MES', AXIS = { R: 0, L: 0, M: 0, U: 1, D: 1, E: 1, F: 2, B: 2, S: 2 }, RANK = 'RUFLDBMES';
  const IDS = Uint8Array.from({ length: 54 }, (_, i) => i);
  const MOVES = [...FACES6 + SLICES].flatMap(f => ['', "'", '2'].map(s => ({ name: f + s, f, perm: Uint8Array.from(C.apply([...IDS], [f + s])) })));
  // 每一格的貼紙原本在完成方塊的哪一格。同一塊的顏色組合只有一種，所以可以認出來
  function source(state) {
    const done = C.orient(C.SOLVED, state[4], state[22]), names = [...C.CORNERS, ...C.EDGES], home = new Map(), out = IDS.slice();
    const kind = (s, name) => C.cells(name).map(i => s[i]).sort().join('');
    for (const n of names) for (const i of C.cells(n)) home.set(kind(done, n) + done[i], i);
    for (const n of names) for (const i of C.cells(n)) out[i] = home.get(kind(state, n) + state[i]);
    return out;
  }
  const primes = h => h.moves.filter(m => m.endsWith("'")).length, rank = h => h.moves.map(m => String.fromCharCode(65 + RANK.indexOf(m[0]))).join('');
  // 總步數少的在前；一樣多時，重複次數多的（公式短）、逆轉少的、R 開頭的在前
  const better = (a, b) => a.total - b.total || a.moves.length - b.moves.length || primes(a) - primes(b) || (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0);
  const MAX = 120, KEEP = 6;
  // 六個面的公式找到 5 步，用到中層 M E S 的找到 4 步；總步數最多 MAX。
  // 產生器：每試完一批就 yield 一次，讓畫面有機會更新。最後回傳 [{moves, times, total}]
  function* search(state, { faces = 5, slices = 4 } = {}) {
    const T = source(state), best = [];
    if (T.every((x, i) => x === i)) return best;
    const same = (a, b) => { for (let i = 0; i < 54; i++) if (a[i] !== b[i]) return false; return true; };
    const mix = (p, m) => { const r = new Uint8Array(54); for (let i = 0; i < 54; i++) r[i] = p[m[i]]; return r; };
    function test(p, names) {
      for (let i = 0; i < 54; i++) if (p[T[i]] !== T[p[i]]) return; // p 重複幾次等於 T，p 和 T 一定可以交換順序
      const most = Math.floor((best.length < KEEP ? MAX : best.at(-1).total) / names.length);
      for (let q = p, n = 1; n <= most; n++, q = mix(q, p)) {
        if (same(q, T)) { best.push({ moves: names.slice(), times: n, total: n * names.length }); best.sort(better); best.length = Math.min(best.length, KEEP); return; }
        if (same(q, IDS)) return;
      }
    }
    function* go(p, names, last, sliced) {
      if (names.length) test(p, names);
      if (names.length === 2) yield;
      for (const m of MOVES) {
        const s = sliced || SLICES.includes(m.f); if (names.length >= (s ? slices : faces)) continue;
        if (last && AXIS[last] === AXIS[m.f] && RANK.indexOf(m.f) <= RANK.indexOf(last)) continue; // 同方向的兩層先後都一樣，只試一種順序
        names.push(m.name); yield* go(mix(p, m.perm), names, m.f, s); names.pop();
      }
    }
    yield* go(IDS, [], '', false);
    return best;
  }
  const find = (state, limits) => { const job = search(state, limits); let r; do r = job.next(); while (!r.done); return r.value; };
  const text = h => h.times === 1 ? h.moves.join(' ') : h.moves.length === 1 ? `${h.moves[0]}^${h.times}` : `(${h.moves.join(' ')})^${h.times}`;
  return { search, find, text };
})();
if (typeof module !== 'undefined') module.exports = Repeats;
