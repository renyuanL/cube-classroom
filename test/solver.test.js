// 執行：node test/solver.test.js [次數]
const assert = require('assert'), C = require('../cube.js'), L = require('../solver.js');
const N = +process.argv[2] || 20000;
for (const f of [...C.FACES, 'x', 'y', 'z']) assert(C.isSolved(C.apply(C.SOLVED, [f, f, f, f])));
{ let s = C.SOLVED, n = 0; do { s = C.apply(s, "R U R' U'"); n++; } while (!C.isSolved(s)); assert.equal(n, 6); }
// 24 種拿法
const HOLDS = [...C.FACES].flatMap(t => [...C.FACES].map(f => [t, f])).filter(([t, f]) => t !== f && C.FACES[(C.FACES.indexOf(t) + 3) % 6] !== f);
assert.equal(HOLDS.length, 24);
{ const s = C.orient(C.SOLVED, 'U', 'B'); assert.equal(C.zh([s[4], s[13], s[22]].join('')), '黃紅藍'); }
const lens = []; let max = 0, skip = 0;
const done = [ // 每段結束時必須成立的條件
  s => ['UF', 'UR', 'UB', 'UL'].every(p => s[C.POS[p].U] === 'D'),
  s => [28, 30, 32, 34].every(i => s[i] === 'D') && [16, 25, 43, 52].every(i => s[i] === s[Math.floor(i / 9) * 9 + 4]),
  s => s.slice(27, 36).every(c => c === 'D') && [15, 16, 17, 24, 25, 26, 42, 43, 44, 51, 52, 53].every(i => s[i] === s[Math.floor(i / 9) * 9 + 4]),
  s => [1, 2, 4, 5].every(f => s.slice(f * 9 + 3, f * 9 + 9).every(c => c === s[f * 9 + 4])),
  s => [1, 3, 5, 7].every(i => s[i] === 'U'),
  s => s.slice(0, 9).every(c => c === 'U'),
  s => [1, 2, 4, 5].every(f => s[f * 9] === s[f * 9 + 2]),
  C.isSolved,
];
for (let i = 0; i < N; i++) {
  const start = C.apply(C.orient(C.SOLVED, ...HOLDS[(i / 30 | 0) % 24]), C.scramble(i % 30 + 1));
  assert(C.check(start).ok);
  const { steps } = L.solve(start);
  let s = start, n = 0;
  steps.forEach((st, k) => {
    for (const p of st.parts) { s = C.apply(s, p.moves); n += p.moves.length; }
    // 例外：底層十字原本就完成時，第 0 段只有「翻面」，沒有小花
    if (steps[k + 1]?.stage !== st.stage) assert(done[st.stage](s) || (st.stage === 0 && /黃色中心轉到上面/.test(st.title)), `第 ${st.stage} 段沒完成`);
    assert(st.see && st.title);
    for (const p of st.parts) for (const m of p.moves) assert(!'BD'.includes(m[0]), `初學者教學不該轉 ${m}`);
    if (st.stage === 2) assert(st.parts.filter(p => /頂底互換/.test(p.label)).length <= 3); // 不再連做 5 次
  });
  assert(C.isSolved(s)); if (i % 30 > 18) lens.push(n); max = Math.max(max, n);
}
assert.equal(L.solve(C.SOLVED).steps.length, 0);
for (let i = 0; i < 300; i++) { // 十字做到一半重新求解，不會倒退去重做小花
  let s = C.apply(C.SOLVED, C.scramble()); const { steps } = L.solve(s);
  for (const st of steps.filter(x => x.stage < 2)) { if (st.stage === 1) assert.equal(L.solve(s).steps[0].stage, 1); for (const p of st.parts) s = C.apply(s, p.moves); }
}
// 不可能的狀態都要被擋下
const sw = (...p) => { const s = C.SOLVED.slice(); const v = p.map(i => s[i]); p.forEach((i, k) => s[i] = v[(k + 1) % p.length]); return s; };
for (const h of HOLDS) {
  const msg = s => C.check(C.orient(s, ...h)).message;
  assert(C.check(C.orient(C.SOLVED, ...h)).ok);
  assert(/角塊的方向/.test(msg(sw(...C.cells('URF')))));
  assert(/填反/.test(msg(sw(...C.cells('UF')))));
  assert(/互換/.test(msg(sw(C.POS.UF.F, C.POS.UR.R))));
  // 標出來的格子要跟著拿法走
  const bad = C.orient(sw(C.POS.UF.F, C.POS.DF.D), ...h), r = C.check(bad);
  assert(/不存在/.test(r.message)); assert(r.message.includes(C.zh(r.cells.map(i => bad[i]).join(''))));
}
console.log(`${N} 組打亂全部還原；平均 ${(lens.reduce((a, b) => a + b) / lens.length).toFixed(0)} 步，最多 ${max} 步`);
// 頂層兩個公式：前兩層和黃色頂面都不能動
for (const alg of [L.ALG.cross, L.ALG.sune]) assert(done[3](C.apply(C.SOLVED, C.expand(alg))));
for (const alg of [L.ALG.corners, L.ALG.edges]) { const s = C.apply(C.SOLVED, C.expand(alg)); assert(done[3](s) && done[5](s)); }
