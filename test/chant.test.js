// 執行：node test/chant.test.js
// 每一條公式翻成的口訣，展開後要和原本的公式轉出相同的方塊
const assert = require('assert'), C = require('../cube.js'), H = require('../chant.js'), A = require('../algs.js'), S = require('../speed.js'), K = require('../course.js'), L = require('../solver.js');
const id = [...Array(54).keys()], st = t => C.apply(id, C.expand(t)).join(), algs = new Set(Object.values(L.ALG));
for (const set of [A.F2L, A.OLL, A.PLL]) for (const c of set) for (const a of [c.alg, ...c.alts]) algs.add(a);
for (const l of [...K.LEVELS, ...S.LEVELS]) {
  for (const c of l.cases || []) { for (const a of [c.alg, c.first, ...(c.parts || []).map(p => p.alg)]) if (a) algs.add(a); }
  for (const r of l.rounds || []) if (r.path) algs.add(r.path);
  for (const m of JSON.stringify([l.text, (l.cases || []).map(c => [c.see, c.tip, c.use, c.pick])]).matchAll(H.FIND)) algs.add(m[0]); // 說明文字裡的公式
}
const names = `右插 = ${L.ALG.right}\n左插 = ${L.ALG.left}\n`, cards = K.LEVELS.find(l => l.kind === 'review').cases; let n = 0;
for (const style of ["'", '-']) { // 標準寫法、指法寫法
  H.style = style;
  for (const a of algs) for (const c of new Set([H.of(a), ...H.both(a)])) { assert(c, `沒有口訣：${a}`); assert.equal(st(names + c), st(names + a), `${a} | ${c}`); if (style === "'") assert(!/-[勾壓]/.test(c.replace(/-\(.*?\)/g, '')), c); n++; }
  for (const c of cards) { assert.equal(H.of(c.alg), H.card(c)); assert.equal(st(H.card(c)), st(c.alg), c.id); assert.equal(st(H.left(c)), st(c.left), c.id); }
}
assert.equal(H.of("R U' R'"), '去 -勾 +回'); assert.deepEqual(H.both("F' U F"), ['y -(去 -勾 +回 y)', '-壓 +(勾壓)']);
H.style = "'"; assert.equal(H.of("R U' R'"), "去勾'回"); assert.deepEqual(H.both("F' U F"), ["y -(去勾'回 y)", "壓'勾壓"]);
assert.deepEqual([..."第 17 號 F2L 做 R U2 R'，再轉 U。".matchAll(H.FIND)].map(m => m[0]), ["R U2 R'"]);
console.log(`${algs.size} 條公式、${n} 種口訣全部正確`);
