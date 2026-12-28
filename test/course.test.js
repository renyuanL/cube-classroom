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
{ // 中層邊塊的判斷表：邊塊朝上的顏色和位置，決定先轉幾下 U、做哪一條；裝反時做「右插 U2 右插」
  const H = C.orient(C.SOLVED, 'U', 'B'), f = H[22], r = H[13], undo = m => C.parse(m).reverse().map(C.invert);
  for (const [top, alg, turns] of [[r, L.ALG.right, { UF: '', UR: 'U', UB: 'U2', UL: "U'" }], [f, L.ALG.left, { UF: "U'", UR: '', UB: 'U', UL: 'U2' }]])
    for (const p in turns) { const s = C.apply(H, undo(C.expand(`${turns[p]} ${alg}`).join(' '))); assert.equal(C.pieceAt(s, p), C.sort(f + r)); assert.equal(s[C.POS[p].U], top); }
  const s = H.slice(), { F, R } = C.POS.FR; [s[F], s[R]] = [r, f]; const e = C.apply(s, C.expand(`${L.ALG.right} U2 ${L.ALG.right}`)); assert.equal(e[F], f); assert.equal(e[R], r);
}
{ // 總複習：分段的寫法和公式相同，每條都出得了題，照提示做得完
  const lv = K.LEVELS.find(l => l.kind === 'review'), run = m => C.apply(C.SOLVED, C.expand(m)).join('');
  assert.equal(lv.cases.length, 7); assert.equal(K.LEVELS.at(-1).kind, 'final');
  for (const c of lv.cases) {
    if (c.show) assert.equal(run(c.show), run(c.alg)); assert(L.STAGES[c.stage]);
    for (const test of [c.test, c.quiz || c.test]) for (let i = 0; i < 30; i++) { const { state, steps } = K.make(c.stage, test); assert(!K.reached(c.stage, state)); assert(K.reached(c.stage, C.apply(state, steps.flatMap(s => s.parts.flatMap(p => p.moves)))), c.id); if (test === c.test && c.stage < 7) assert(C.expand(steps.at(-1).parts.at(-1).moves.join(' ')).join() === C.expand(c.alg).join(), c.id); }
  }
  assert.equal(run(lv.cases[4].alg.split(' ').slice(-5).join(' ')), run(lv.cases[5].alg.split(' ').slice(-5).join(' '))); // 記法：後五步相同
}
