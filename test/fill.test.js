// 執行：node test/fill.test.js
const assert = require('assert'), C = require('../cube.js');
const HOLDS = [...C.FACES].flatMap(t => [...C.FACES].map(f => [t, f])).filter(([t, f]) => t !== f && C.FACES[(C.FACES.indexOf(t) + 3) % 6] !== f);
const keeps = (part, full) => part.every((c, i) => c === '.' || c === full[i]);
// 第一層完成、其他沒填：剩 28 格。4 個角 4!×3³、8 個邊 8!×2⁷，奇偶相同的只有一半
const first = C.orient(C.SOLVED, 'U', 'B').map((c, i) => i % 9 === 4 || Math.floor(i / 9) === 3 || (![0, 3].includes(Math.floor(i / 9)) && i % 9 > 5) ? c : '.');
assert.equal(first.filter(c => c === '.').length, 28);
const w = C.completions(first); assert.equal(w.count, 24n * 27n * 40320n * 128n / 2n);
for (let i = 0; i < 300; i++) { const s = w.pick(); assert(C.check(s).ok); assert(keeps(first, s)); }
// 全空：三階方塊的狀態總數
assert.equal(C.completions(C.SOLVED.map((c, i) => i % 9 === 4 ? c : '.')).count, 43252003274489856000n);
// 合法方塊隨便擦掉幾格，一定補得回來，而且保留沒擦的格子
for (let i = 0; i < 400; i++) {
  const full = C.apply(C.orient(C.SOLVED, ...HOLDS[i % 24]), C.scramble()), part = full.map((c, k) => k % 9 !== 4 && Math.random() < (i % 10) / 9 ? '.' : c);
  const x = C.completions(part), s = x.pick(); assert(x.count > 0n); assert(C.check(s).ok); assert(keeps(part, s)); if (!part.includes('.')) assert.equal(x.count, 1n);
}
// 補法數量與機會均等：擦掉三個邊塊，用 check 暴力數
{ const part = C.apply(C.SOLVED, "R U F'"); for (const n of ['UF', 'UR', 'DF']) for (const i of C.cells(n)) part[i] = '.';
  const blank = part.flatMap((c, i) => c === '.' ? [i] : []), all = new Set();
  for (let k = 0; k < 6 ** 6; k++) { const s = part.slice(); let v = k; for (const i of blank) { s[i] = C.FACES[v % 6]; v = Math.floor(v / 6); } if (C.check(s).ok) all.add(s.join('')); }
  const x = C.completions(part), hit = {}; assert.equal(x.count, BigInt(all.size));
  for (let i = 0; i < 6000; i++) { const s = x.pick().join(''); assert(all.has(s)); hit[s] = (hit[s] || 0) + 1; }
  const e = 6000 / all.size; assert.equal(Object.keys(hit).length, all.size); assert(Object.values(hit).every(n => Math.abs(n - e) < 6 * Math.sqrt(e))); }
// 不可能的情況
const put = (s, o) => { const r = s.slice(); for (const [i, c] of Object.entries(o)) r[i] = c; return r; };
const blank = C.SOLVED.map((c, i) => i % 9 === 4 ? c : '.');
{ const x = C.completions(put(blank, { [C.POS.UF.U]: 'U', [C.POS.UF.F]: 'D' })); assert.equal(x.count, 0n); assert.deepEqual([...x.cells].sort(), [...C.cells('UF')].sort()); } // 黃白同一邊
{ const s = C.SOLVED.slice(), [a, b, c] = C.cells('URF'); [s[a], s[b], s[c]] = [s[b], s[c], s[a]]; for (const n of C.EDGES) for (const i of C.cells(n)) s[i] = '.'; assert.equal(C.completions(s).count, 0n); } // 角塊扭轉，邊塊全空
console.log('隨機補色測試通過');
