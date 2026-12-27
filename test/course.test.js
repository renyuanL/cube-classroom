// 執行：node test/course.test.js
const assert = require('assert'), C = require('../cube.js'), L = require('../solver.js'), K = require('../course.js');
let n = 0, slow = 0;
for (const front of 'FRBL') for (const lv of K.LEVELS) {
  if (lv.stage === undefined || lv.kind) continue;
  for (const q of [...lv.cases, ...lv.rounds]) for (let i = 0; i < 15; i++) {
    const t = Date.now(), { state, steps } = K.make(lv.stage, q.test, front); slow = Math.max(slow, Date.now() - t); n++;
    assert(C.check(state).ok); assert.equal(state[4], 'U'); assert.equal(state[22], front);
    assert(!K.reached(lv.stage, state), `${lv.name}/${q.name} 出題時已完成`);
    if (lv.stage) assert(K.reached(lv.stage - 1, state) || lv.stage === 1);
    let s = state;
    steps.forEach((st, k) => st.parts.forEach(p => p.moves.forEach((m, j) => { // 照示範做，最後一步才算完成
      s = C.apply(s, [m]);
      if (k === steps.length - 1 && p === st.parts[st.parts.length - 1] && j === p.moves.length - 1) assert(K.reached(lv.stage, C.apply(s, ['y'])), `${lv.name}/${q.name}`);
    })));
  }
}
{ const s = C.SOLVED, m = C.parse("R U2 F'"); // 進度判斷
  assert.equal(K.along(s, m, s).at, 0); assert.equal(K.along(s, m, C.apply(s, "R")).at, 1);
  assert.deepEqual(K.along(s, m, C.apply(s, "R U'")), { at: 1, half: "U'" }); assert.equal(K.along(s, m, C.apply(s, m)).at, 3); assert.equal(K.along(s, m, C.apply(s, 'L')).at, -1); }
console.log(`${n} 題全部正確，最慢 ${slow} 毫秒`);
{ // 課文寫的次數上限：黃色十字 3 次、黃色上面 3 次、上層角邊 2 次、上層邊塊 2～3 次（都沒完成時多一次）
  const max = {}; for (let i = 0; i < 3000; i++) { const count = {}; for (const st of L.solve(C.apply(C.SOLVED, C.scramble())).steps) if (st.stage > 3 && st.title !== '對齊上層') count[st.stage] = (count[st.stage] || 0) + 1; for (const k in count) max[k] = Math.max(max[k] || 0, count[k]); }
  assert.deepEqual(max, { 4: 3, 5: 3, 6: 2, 7: 3 }); }
