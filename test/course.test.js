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
{ // 左手版：公式、口訣、題目和說明都是左右鏡像，照著做一樣會完成
  const lv = K.LEVELS.find(l => l.kind === 'review');
  for (const c of lv.cases) {
    const alg = C.expand(`左(${c.alg})`); assert.equal(C.apply(C.SOLVED, C.expand(c.left)).join(''), C.apply(C.SOLVED, alg).join(''), c.id); assert.deepEqual(C.expand(K.reword(c.show || c.alg)), C.expand(`左(${c.show || c.alg})`), c.id);
    for (let i = 0; i < 15; i++) for (const front of 'BF') {
      const q = K.make(c.stage, c.quiz || c.test, front), m = K.lefty(q); assert(C.check(m.state).ok); assert.deepEqual(K.reflect(m.state), q.state); assert.equal(m.state[22], front); assert.equal(m.state[13], q.state[13]);
      assert(!K.reached(c.stage, m.state)); assert(K.reached(c.stage, C.apply(m.state, m.steps.flatMap(s => s.parts.flatMap(p => p.moves)))), c.id);
      for (const st of m.steps) { let s = m.state; for (const p of st.focus) assert([...C.CORNERS, ...C.EDGES].some(n => C.pieceAt(s, n) === p)); for (const p of st.parts) { const f = p.label.split('，')[0].replace(/[左-]\([^()URFL]*\)|L 形/g, '').match(/[(URFL].*$/); if (/[URFL]['2]? /.test(p.label) && f) assert.deepEqual(C.expand(f[0]), p.moves, p.label); } }
    }
  }
  assert.equal(K.reword('把 L 形擺在後面和左邊，像時鐘的 9 點'), '把 L 形擺在後面和右邊，像時鐘的 3 點'); assert.equal(K.reword("上下互換 R U R' U'"), "-(上下互換) L' U' L U"); assert.equal(K.reword('擺到右面(4)'), '擺到左面(8)');
  // 上3邊選手：後面擺好後，前面中間那格和左面的角同色用原本的，和右面的角同色用左手版，各 1 次
  const e = lv.cases[6]; for (let i = 0; i < 80; i++) { const { state, steps } = K.make(7, st => /有一面已經完成/.test(st[0].title)), s = C.apply(state, steps[0].parts.slice(0, -1).flatMap(p => p.moves)), use = s[19] === s[36] && s[36] === s[38] ? e.alg : (assert(s[19] === s[9] && s[9] === s[11]), `左(${e.alg})`), t = C.apply(s, C.expand(use)); assert(['', 'U', 'U2', "U'"].some(u => C.isSolved(C.apply(t, u)))); }
}
