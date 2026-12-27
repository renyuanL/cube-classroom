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
const gs = R.read(good).state; // 程式內部的順序
assert.throws(() => R.read({})); assert.throws(() => R.read(null)); assert.throws(() => R.read({ ...good, facelets: 'U'.repeat(54) }));
const twisted = [...good.facelets]; [twisted[8], twisted[9]] = [twisted[9], twisted[8]];
assert.throws(() => R.read({ ...good, facelets: twisted.join('') }));
for (const hold of [undefined, '', '右上前=紅黃', '右上前=紅黃黃', '右上前=紅黃綠', '右上前=紅橘藍']) assert.throws(() => R.read({ ...good, hold })); // 不存在的拿法
for (const solution of [undefined, [], [{ stage: 0, title: 'x', see: 'x', focus: [], parts: [{ label: '', moves: 'R' }] }], 'x']) { // 壞掉的解法要重算
  const r = R.read({ ...good, solution, pos: 5 }); assert.deepEqual(r.steps, L.solve([...gs]).steps); assert.equal(r.pos, 0);
}
// 灰色格與標記
const part = [...gs].map((c, i) => i % 3 || i % 9 === 4 ? c : '.'), marks = Array(54).fill(''); marks[4] = '0'; marks[7] = '頂邊'; marks[53] = '12';
const p = R.read(JSON.parse(JSON.stringify(R.make({ name: '圖樣', state: part, marks }))));
assert.equal(p.state, part.join('')); assert.deepEqual(p.marks, marks); assert.equal(p.total, 0);
assert.equal(R.id(part, marks), R.id(C.apply(part, ['x', 'y']), C.apply(marks, ['x', 'y']))); assert.notEqual(R.id(part, marks), R.id(part));
assert.equal(R.id(gs, Array(54).fill('')), C.orient([...gs], 'U', 'F').join('')); // 沒有標記的舊存檔代號不變
assert(!/[^\w-]/.test(R.id(part, marks)));
assert.deepEqual(R.read({ ...good, marks: 'x' }).marks, Array(54).fill('')); assert.equal(R.read({ ...good, marks: Array(54).fill('<b>12345') }).marks[0], '<b>1');
assert.throws(() => R.read({ ...good, facelets: '.'.repeat(54) }));
// 進階解法：連同對位的位置一起存，讀回來一樣；解法壞了就用同一種解法重算
for (const method of ['fast', 'full']) for (let i = 0; i < 20; i++) {
  const s = C.apply(C.SOLVED, C.scramble()), { steps } = R.plan(s, method), f = JSON.parse(JSON.stringify(R.make({ name: 'x', state: s, steps, method, pos: 9 }))), b = R.read(f);
  assert.equal(b.method, method); assert.equal(b.pos, 9); assert.deepEqual(JSON.parse(JSON.stringify(b.steps)), JSON.parse(JSON.stringify(steps)));
  const c = R.read({ ...f, solution: 'x' }); assert.equal(c.method, method); assert.equal(c.pos, 0); assert(c.steps.length);
}
assert.equal(R.read(good).method, 'basic'); assert.equal(R.read({ ...good, method: 'x' }).method, 'basic');
// 標準格式與生成公式
for (let i = 0; i < 50; i++) {
  const top = C.FACES[i % 6], front = [...C.FACES].find(f => f !== top && C.FACES[(C.FACES.indexOf(top) + 3) % 6] !== f), m = C.scramble(), s = C.apply(C.orient(C.SOLVED, top, front), m);
  assert.equal(R.facelets(s), C.apply(C.SOLVED, m).join('')); // 和拿法無關，只看怎麼轉
  const f = JSON.parse(JSON.stringify(R.make({ name: 'x', state: s, generate: m }))), b = R.read(f); assert.equal([4, 13, 22, 31, 40, 49].map(c => f.facelets[c]).join(''), 'RUFLDB');
  assert.equal(b.state, s.join('')); assert.deepEqual(b.generate, m); assert(!('state' in f)); assert.equal(f.hold, R.holdOf(s));
  // 第 1、2 版存檔照常可讀
  const { order, hold, facelets, ...rest } = f, generate = { hold, moves: f.generate };
  for (const old of [{ ...rest, generate, state: s.join('') }, { ...rest, generate, order, facelets, facelets_URFDLB: 'x', state: R.reorder(s).join('') }]) { const o = R.read(old); assert.equal(o.state, s.join('')); assert.equal(o.id, b.id); assert.deepEqual(o.generate, m); }
  assert.equal(R.read({ ...f, generate: 'R' }).generate, null);
}
assert.equal(R.read(good).generate, null);
// 四種解法一起存，每一種都真的能還原，步數正確
for (let i = 0; i < 20; i++) {
  const m = C.scramble(), s = C.apply(C.orient(C.SOLVED, 'U', 'B'), m), moves = [...m].reverse().map(C.invert), shortest = { layers: 'RUFLDB', moves, least: 3, proven: false };
  const f = JSON.parse(JSON.stringify(R.make({ name: 'x', state: s, method: ['basic', 'fast', 'full'][i % 3], shortest }))), b = R.read(f);
  assert.deepEqual(Object.keys(f.solutions), ['新手解法', '進階解法', '完整公式', '步數最少']); assert.deepEqual(b.shortest, shortest);
  Object.values(f.solutions).forEach((v, k) => { const all = C.parse(v.moves); if (v.stages) assert.equal(v.stages.map(x => x.moves).join(' '), v.moves); assert(C.isSolved(C.apply(s, all))); assert.equal(v.steps, all.filter(x => !'xyz'.includes(x[0])).length); assert.equal(v.steps + v.rotations, all.length); assert.equal(b.counts[k][1], v.steps); });
  assert.equal(R.read({ ...f, solutions: { ...f.solutions, 步數最少: { ...f.solutions.步數最少, moves: 'R' } } }).shortest, null); assert.deepEqual(R.read({ ...f, solutions: undefined }).counts, []);
}
assert(!('solutions' in R.make({ name: '圖樣', state: part, marks })));
// 原式：保留原文和開始時的拿法，被改過或不符合就不採用
{
  const text = "a = R U R' F # 註解\n(a)^5", s = C.apply(R.wholeOf('右上前=紅黃藍'), C.expand(text)), formula = { text, hold: '右上前=紅黃藍' };
  const f = JSON.parse(JSON.stringify(R.make({ name: 'x', state: s, formula }))); assert.equal(f.formula, text); assert(!('formula_hold' in f)); assert.deepEqual(R.read(f).formula, formula);
  assert.equal(R.read({ ...f, formula: 'R' }).formula, null); assert.equal(R.read({ ...f, formula: 5 }).formula, null); assert.equal(R.read({ ...f, formula: undefined }).formula, null);
  const turned = C.apply(s, ['y']), g = JSON.parse(JSON.stringify(R.make({ name: 'x', state: turned, formula }))); assert.equal(g.formula_hold, '右上前=紅黃藍'); assert.deepEqual(R.read(g).formula, formula); // 存檔時換了拿法
  assert.equal(R.read({ ...g, formula_hold: '右上前=紅黃綠' }).formula, null);
}
{ const old = JSON.parse(JSON.stringify(good)); old.solution[0].title = '頂層邊塊翻到底面，頂底互換、頂十字、頂3邊'; assert.equal(R.read(old).steps[0].title, '上層邊塊翻到下面，上下互換、上十字、上3邊'); } // 舊名稱換成現在的
// 看圖形的標記（aim）跟著解法一起存；被改壞的不採用
{ let n = 0; for (let i = 0; i < 20; i++) { const s = C.apply(C.SOLVED, C.scramble()), f = JSON.parse(JSON.stringify(R.make({ name: 'x', state: s }))), b = R.read(f); assert.deepEqual(b.steps.map(x => x.aim), R.plan(s, 'basic').steps.map(x => x.aim)); n += b.steps.filter(x => x.aim).length; f.solution.forEach(x => x.aim &&= [99]); assert(R.read(f).steps.every(x => !x.aim)); } assert(n > 20); }
console.log('存檔格式測試通過');
