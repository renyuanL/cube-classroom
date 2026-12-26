// 執行：node test/record.test.js
const assert = require('assert'), C = require('../cube.js'), L = require('../solver.js'), R = require('../record.js');
for (let i = 0; i < 1000; i++) {
  const top = C.FACES[i % 6], front = [...C.FACES].find(f => f !== top && C.FACES[(C.FACES.indexOf(top) + 3) % 6] !== f);
  const s = C.apply(C.orient(C.SOLVED, top, front), C.scramble()), steps = L.solve(s).steps;
  const text = JSON.stringify(R.make({ name: '測試', state: s, steps, pos: 7 })), back = R.read(JSON.parse(text));
  assert.equal(back.state, s.join('')); assert.deepEqual(back.steps, steps); assert.equal(back.pos, 7);
  assert.equal(R.id(s), R.id(C.apply(s, ['y', 'x']))); // 換拿法仍是同一顆
  assert(text.length < 60000);
}
const good = R.make({ name: 'a', state: C.apply(C.SOLVED, "R U F'") });
assert.throws(() => R.read({})); assert.throws(() => R.read(null)); assert.throws(() => R.read({ ...good, state: 'U'.repeat(54) }));
const twisted = [...good.state]; [twisted[8], twisted[9]] = [twisted[9], twisted[8]];
assert.throws(() => R.read({ ...good, state: twisted.join('') }));
for (const solution of [undefined, [], [{ stage: 0, title: 'x', see: 'x', focus: [], parts: [{ label: '', moves: 'R' }] }], 'x']) { // 壞掉的解法要重算
  const r = R.read({ ...good, solution, pos: 5 }); assert.deepEqual(r.steps, L.solve([...good.state]).steps); assert.equal(r.pos, 0);
}
console.log('存檔格式測試通過');
