// 執行：node test/speed.test.js
const assert = require('assert'), C = require('../cube.js'), K = require('../course.js'), A = require('../algs.js'), S = require('../speed.js');
const U = [[], ['U'], ['U2'], ["U'"]], inv = a => C.expand(`(${a})^(-1)`), std = s => C.orient(s, 'U', 'F');
const f2l = s => K.reached(3, s), bad = [];
const chk = (ok, msg) => { if (!ok) bad.push(msg); };
assert.deepEqual([A.F2L.length, A.OLL.length, A.PLL.length], [41, 57, 21]);
// 情形的特徵：轉 U 四個方向取最小的字串，用來確認每一種都不同；size 是轉 U 後有幾種樣子
const sig = (s, view) => { const all = U.map(u => view(std(C.apply(std(s), u)))); return { key: [...all].sort()[0], size: new Set(all).size }; };
const recolor = s => [0, 1, 2, 3].map(k => [1, 2, 4, 5].flatMap(f => s.slice(f * 9, f * 9 + 3)).map(c => 'FRBL'.includes(c) ? 'FRBL'['FRBL'.indexOf(c) + k & 3] : c).join(''));
const views = {
  OLL: s => s.map(c => c === 'U' ? 1 : 0).join(''),
  // 四個側面的顏色一起輪換，仍然是同一種
  PLL: s => recolor(s).sort()[0],
  F2L: s => { const p = n => [...C.CORNERS, ...C.EDGES].flatMap(q => C.pieceAt(s, q) === n ? C.cells(q).map(i => i + s[i]) : []).join(); return p(C.sort('DFR')) + '|' + p(C.sort('FR')); },
};
for (const set of ['F2L', 'OLL', 'PLL']) {
  const seen = new Map(); let weight = 0;
  for (const c of A[set]) {
    const s = std(C.apply(C.SOLVED, inv(c.alg)));
    if (set !== 'F2L') chk(f2l(s), `${c.id} 動到前兩層`); else { chk(!f2l(s), c.id); chk([28, 30, 32, 34].every(i => s[i] === 'D') && ['DLF', 'DBL', 'DRB', 'FL', 'BL', 'BR'].every(p => C.cells(p).every(i => s[i] === C.SOLVED[i])), `${c.id} 動到別的位置`); }
    if (set === 'PLL') chk(K.reached(5, s), `${c.id} 上面不是全黃`);
    const { key, size } = sig(s, views[set]); chk(!seen.has(key), `${c.id} 和 ${seen.get(key)} 相同`); seen.set(key, c.id); weight += set === 'PLL' ? new Set(U.flatMap(u => recolor(std(C.apply(s, u))))).size : size;
    for (const alt of c.alts) { const e = C.apply(s, C.expand(alt)); chk(set === 'OLL' ? K.reached(5, e) : S.GOALS.pll(e), `${c.id} 的其他寫法不成立：${alt}`); }
  }
  console.log(set, seen.size, '種，轉 U 展開', weight);
  if (set === 'PLL') chk(weight === 284, `PLL 涵蓋 ${weight}`); // 4!×4!÷2 = 288，扣掉只差轉 U 的 4 種
  if (set === 'OLL') chk(weight === 215, 'OLL 應涵蓋全部 216 種（扣掉已完成）'); if (set === 'F2L') chk(weight === 149, `F2L 涵蓋 ${weight}`);
}
assert.deepEqual(bad, []);
// 每個關卡的示範與練習題
let n = 0, slow = 0;
for (const front of 'BR') for (const lv of S.LEVELS) for (const c of lv.cases || []) for (const shuffle of [false, true, true]) {
  const t = Date.now(), ex = S.make(lv, c, front, shuffle); slow = Math.max(slow, Date.now() - t); n++;
  assert(C.check(ex.state).ok); assert.equal(ex.state[22], front); assert(!S.finished(lv.set, ex.state), c.id);
  assert.equal(ex.steps.length, 1); assert(S.finished(lv.set, C.apply(ex.state, ex.steps[0].parts.flatMap(p => p.moves))), c.id);
  if (!shuffle && lv.set !== 'corner') assert(!/擺好|空位/.test(ex.steps[0].parts[0].label), `${c.id} 的示範不該先轉 U`);
  if (lv.set !== 'corner') assert.equal(S.hint(lv, ex.state)[0].id, c.id, `${lv.name} 把 ${c.id} 認成別的`);
}
// 九宮格系列：和公式庫的 41 種一一對應，而且每種都接到兩個結尾之一
{ const hit = S.PAIRS.map(c => { const s = std(C.apply(C.SOLVED, inv(c.alg))); return A.F2L.filter(k => U.some(u => f2l(C.apply(C.apply(s, u), C.expand(k.alg))))).map(k => k.id).join(); });
  assert.equal(S.PAIRS.length, 41); assert.equal(new Set(hit).size, 41); assert(hit.every(h => h && !h.includes(',')));
  for (const c of S.PAIRS) assert.match(c.parts.at(-1).alg, /^(R U'? R'|F' U'? F)$/);
  for (const lv of S.LEVELS.filter(l => l.grid)) for (const tone of ['同色', '異色', '白色']) for (const d of [1, 3, 5]) assert.equal(lv.cases.filter(c => c.tone === tone && c.diff === d && c.left === (lv.grid === 'left')).length, 1); }
// 三個數字：27 種組合涵蓋九宮格和一塊在槽裡的 13 種；號碼、還原、等價規則都要成立
{ const T = S.TRIPLES, full = S.LEVELS.find(l => l.triple), lv = { cases: full.cases.filter(c => !c.star) }, at = (s, a) => C.apply(s, C.expand(a)), by = c => T.find(t => t.code === c), pair = s => views.F2L(s);
  assert.equal(new Set(T.map(t => t.code)).size, 27); assert.deepEqual(lv.cases.map(c => c.id).sort(), [...new Set(T.map(t => t.solves).filter(Boolean))].sort());
  assert.deepEqual(T.filter(t => !t.makes).map(t => t.code), ['112', '233']); assert.equal(lv.cases.filter(c => c.code.length === 3).length, 11); assert.equal(lv.cases.length, 13);
  for (const t of T) {
    assert(C.isSolved(at(at(C.SOLVED, t.alg), by(t.back).alg)), t.code); assert.equal(by(t.back).solves, t.makes);
    if (t.same) assert.equal(pair(at(C.SOLVED, t.alg)), pair(at(C.SOLVED, by(t.same).alg)), t.code);
    const ok = (s, alg) => U.some(u => f2l(at(C.apply(s, u), alg))), c = id => lv.cases.find(c => c.id === id);
    if (!t.makes) { assert(f2l(at(C.SOLVED, t.alg))); continue; }
    assert(ok(at(C.SOLVED, t.alg), c(t.makes).alg), t.code); assert(ok(at(C.SOLVED, `(${c(t.solves).alg})^(-1)`), t.alg), t.code);
  }
  for (const c of lv.cases) {
    assert(c.code.length === 3 ? c.alg.replace(/^U[2']? /, '') === by(c.code).alg && by(c.code).solves === c.id : c.alg.endsWith(`R ${U[c.code]} R'`), c.alg); assert.equal(c.parts.map(p => p.alg).join(' '), c.alg);
    // 1 在上層時固定在 3，1 在槽裡時 2 固定在 4；送去躲之後，躲的那塊在 5 或 4；目的地看顏色，或看做了 R 以後白色朝哪裡；另一塊剛好走 n 格
    const a = ['front', 'right'].includes(c.fam), s = at(C.orient(C.SOLVED, 'U', 'B'), `(${c.alg})^(-1)`), spot = (t, p) => C.pieceAt(t, p), corner = C.sort(s[31] + s[22] + s[13]), edge = C.sort(s[22] + s[13]);
    if (c.fam === 'slot') { assert.equal(spot(s, 'DFR'), corner); assert.equal(c.spots.join(), '1,4'); } else { assert.equal(spot(s, 'URF'), corner); assert.equal(c.spots[0], 3); }
    const hid = c.pre ? at(s, c.parts[0].alg) : s; if (c.n) assert.equal(spot(hid, a ? 'UBR' : 'UR'), a ? corner : edge, c.id); if (!a) assert.equal(c.up, c.goal === 5);
    if (a) assert.equal(s[C.cells('URF').find(i => i < 9)], c.fam === 'front' ? s[22] : s[13]);
    const ring = a ? [4, 10, 8, 6] : [3, 9, 7, 5], goal = { front: 6, right: 8 }[c.fam] || c.goal; assert.equal(c.goal, goal); assert.equal(ring[(ring.indexOf(c.rise) + c.n) % 4], goal, c.id);
  }
  // ★：表的每一格剛好一種，合起來是邊塊方向正確的 20 種。擺法和欄位一致，27 種組合解不開，做完前兩步就是 to 送去躲之後的樣子
  const stars = full.cases.filter(c => c.star), key = s => pair(s); assert.equal(stars.length, 7); assert.equal(new Set(full.cases.map(c => c.id)).size, 20);
  assert.equal(new Set(full.cases.map(c => `${c.fam === 'slot' ? c.side : c.fam} ${c.spots[1]}`)).size, 20);
  for (const c of stars) {
    const s0 = C.orient(C.SOLVED, 'U', 'B'), s = at(s0, `(${c.alg})^(-1)`), next = lv.cases.find(k => k.id === c.to), ready = at(s0, `(${next.parts.slice(next.pre ? 1 : 0).map(p => p.alg).join(' ')})^(-1)`);
    assert(f2l(at(s, c.alg))); assert.equal(c.spots[0], c.fam === 'slot' ? 1 : 3); assert.match(c.alg, /^[RU2' ]+$/);
    assert.equal(key(at(s, c.parts.slice(0, 2).map(p => p.alg).join(' '))), key(ready), c.id);
    for (const t of T) assert(!U.some(u => f2l(at(C.apply(s, u), t.alg))), `${c.id} 不用 3 次 V`);
  }
  assert(f2l(at(at(C.orient(C.SOLVED, 'U', 'B'), `(${stars.find(c => c.id === 'g5').alg})^(-1)`), "(R U R' U')^3"))); }
for (const lv of S.LEVELS) for (const r of lv.rounds) for (const c of r.from || []) for (let i = 0; i < 3; i++) { const ex = S.make(lv, c, 'B', true); assert.equal(ex.steps[0].id, c.id); assert.equal(S.hint(lv, ex.state)[0].id, c.id); }
// 從任何打亂的方塊一路看提示都能做完
for (const lv of S.LEVELS.filter(l => l.set)) for (let i = 0; i < 12; i++) {
  let s = C.apply(C.SOLVED, C.scramble()), k = 0; while (!S.finished(lv.set, s)) { assert(k++ < 60, lv.name); s = C.apply(s, S.hint(lv, s)[0].parts.flatMap(p => p.moves)); }
}
// 成績
const r = (...v) => v.map(t => ({ t: t * 1000, pen: '' }));
assert.equal(S.average(r(1, 2, 3, 4), 5), null); assert.equal(S.average(r(9, 1, 2, 3, 4, 5), 5), 3000);
{ const l = r(10, 11, 12, 13, 14); l[0].pen = 'DNF'; assert.equal(S.average(l, 5), 13000 - 0 * 1); l[1].pen = 'DNF'; assert.equal(S.average(l, 5), Infinity); }
assert.equal(S.show(61239), '1:01.23'); assert.equal(S.show(9999), '9.99'); assert.equal(S.show(125000), '2:05.00'); assert.equal(S.show(Infinity), 'DNF');
console.log(`${n} 題全部正確，最慢 ${slow} 毫秒`);
// 兩塊分別卡在兩個槽裡，要取出兩次（以前會當掉）
{ const s = [...'LRFRUDBLBRFDFRLLDLDDUBFLFRUDUBDDRUUFDFRLLUFBLRBBUBBUFR']; for (const full of [false, true]) assert(C.isSolved(C.apply(s, S.solve(s, full).steps.flatMap(st => st.parts.flatMap(p => p.moves))))); }
// 「跟著還原」的進階解法：任何打亂、任何拿法都要還原，段落照順序，而且比新手解法短
{ const L = require('../solver.js'), len = steps => steps.reduce((n, st) => n + st.parts.reduce((k, p) => k + p.moves.length, 0), 0), sum = [0, 0, 0], N = +process.argv[2] || 400; let max = 0, out = 0, slowest = 0;
  const HOLDS = [...C.FACES].flatMap(a => [...C.FACES].map(b => [a, b])).filter(([a, b]) => a !== b && C.FACES[(C.FACES.indexOf(a) + 3) % 6] !== b);
  for (let i = 0; i < N; i++) {
    const start = C.apply(C.orient(C.SOLVED, ...HOLDS[i % 24]), C.scramble(i % 5 ? 25 : i % 25 + 1));
    sum[0] += len(L.solve(start).steps);
    [false, true].forEach((full, k) => {
      const t = process.hrtime.bigint(), { steps } = S.solve(start, full), plan = full ? S.PLANS.full : S.PLANS.fast; slowest = Math.max(slowest, Number(process.hrtime.bigint() - t) / 1e6);
      assert(C.isSolved(C.apply(start, steps.flatMap(st => st.parts.flatMap(p => p.moves)))));
      steps.forEach((st, j) => { assert(st.title && st.see && st.stage < plan.length && st.stage >= (steps[j - 1]?.stage ?? 0) && st.parts.every(p => p.moves.length && !/undefined/.test(p.label))); if (/先取出/.test(st.title)) out++; });
      assert(steps.filter(st => st.stage === 2).length <= 8); if (full) for (const g of [3, 4]) assert(steps.filter(st => st.stage === g && !/對齊|轉回/.test(st.title)).length <= 1);
      sum[k + 1] += len(steps); max = Math.max(max, len(steps));
    });
  }
  for (const full of [false, true]) assert.equal(S.solve(C.SOLVED, full).steps.length, 0);
  // 三軸對稱：每一條等式兩邊轉出來的方塊相同
{ const id = [...Array(54).keys()], st = t => C.apply(id, C.expand(t)).join(), { same, far } = S.LEVELS[0].axis;
  for (const [a, b] of [...same, ...far]) assert.equal(st(a), st(b), a);
  assert.equal(st("x y 去勾去'勾' y' x'"), st("勾壓勾'壓'")); }
console.log(`進階解法 ${N} 組全部還原；平均 新手 ${sum.map(v => (v / N).toFixed(0)).join('、進階 ').replace(/、進階 (\d+)$/, '、完整公式 $1')} 步，最多 ${max} 步，取出卡住的塊 ${out} 次，最慢 ${slowest.toFixed(0)} 毫秒`); }
