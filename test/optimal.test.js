// 執行：node test/optimal.test.js
const assert = require('assert'), C = require('../cube.js'), O = require('../optimal.js'), R = require('../record.js');
const pick = a => a[Math.random() * a.length | 0], turns = r => r.best.filter(m => !O.isTurn(m[0])).length;
const mix = (layers, n) => Array.from({ length: n }, () => pick(layers) + pick(['', '2', "'"]));
function check(s, layers, r) {
  assert(r.best, `${layers} 沒找到解`); assert(C.isSolved(C.apply(s, r.best))); assert(r.best.every(m => layers.includes(m[0]))); assert.equal(turns(r), r.length); assert(r.least <= r.length);
}
// 群的大小和已知的數值相同
for (const [l, n] of [['RU', 73483200], ['RUF', 170659735142400], ['RUFLDB', 43252003274489856000], ['RUFLD', 43252003274489856000], ['MES', 768]]) assert.equal(O.group([...l]).size, n, l);
// 短打亂：證明過的最短解不會比打亂長；拿法不同也一樣
for (const l of ['RUFLDB', 'RU', 'MU', 'RUFM', 'RUx', 'MES', 'FBMyz', 'RUFLDBMESxyz']) for (let i = 0; i < 4; i++) {
  const layers = [...l], n = 1 + i, s = C.apply(C.apply(C.SOLVED, [pick(['x', 'y', 'z']), pick(['x2', "y'", 'z'])]), mix(layers, n)), r = O.solve(s, layers); check(s, layers, r); assert(r.proven); assert(r.length <= n);
}
// 完全打亂
for (const l of ['RUFLDB', 'RUF', 'RU', 'RUFL', 'LDB', 'MU', 'RUFLDBMES', 'RUMxyz', 'ULDMES']) { const layers = [...l], s = C.apply(C.SOLVED, mix(layers, 60)), r = O.start(s, layers, { limit: 8000 }); while (!r.done && !(r.best && r.spent > 1200)) r.step(50); check(s, layers, r); assert(r.length <= 34, `${l} ${r.length}`); }
// 到不了的要說到不了
const f = C.apply(C.SOLVED, ['F']); assert.equal(O.solve(f, ['R', 'U']).possible, false); assert(O.reachable(f, ['R', 'U', 'x'])); assert.equal(O.solve(f, []).possible, false); assert.equal(O.solve(f, ['x']).possible, false);
assert.deepEqual(O.solve(C.apply(C.SOLVED, ['x', 'y']), ['R']).best, []);
// 到時限停下來，還能接著找
const s = C.apply(C.SOLVED, C.scramble()), j = O.start(s, [...'RUFLDB'], { limit: 900 }); while (!j.done) j.step(20); const was = j.length; j.limit = j.spent + 600; j.done = false; while (!j.done) j.step(20); check(s, 'RUFLDB', j); assert(j.length <= was);
// 存檔會記住限定的層；解法用到別的層就不採用
const steps = [{ stage: 0, title: '', see: '', focus: [], parts: [{ label: '', moves: j.best }] }], rec = R.make({ name: 'x', state: s, steps, method: 'short', short: { layers: 'RUFLDB', least: j.least, proven: j.proven }, pos: 2 });
const b = R.read(JSON.parse(JSON.stringify(rec))); assert.equal(b.method, 'short'); assert.equal(b.short.layers, 'RUFLDB'); assert.equal(b.pos, 2);
assert.equal(R.read({ ...rec, short: { layers: 'RU' } }).method, 'basic'); assert.equal(R.read({ ...rec, short: undefined }).method, 'basic');
console.log('步數最少解法測試通過');
