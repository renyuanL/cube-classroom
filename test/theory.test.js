// 群論課程：核對群的計算、課文裡的數字、每一題的答案和每一個實驗範例。node test/theory.test.js
const assert = require('assert'), C = require('../cube.js'), G = require('../group.js'), T = require('../theory.js');
const P = m => G.perm(m), e = C.expand, rnd = n => Math.floor(Math.random() * n), all = a => a.reduce((x, y) => x + y, 0);
const S = T.LEVELS.flatMap(l => l.quiz), quiz = id => S.find(q => q.id === id), order = gens => G.generate(gens.split(' ').map(P)).order;

// 置換乘法和真的轉方塊一致；四元組可以來回轉換，並符合合成公式和守恆律
for (let i = 0; i < 200; i++) {
  const a = C.scramble(1 + rnd(20)), b = C.scramble(1 + rnd(20)), p = P(a), q = P(b), pq = G.mul(p, q), t = G.tuple(p), u = G.tuple(q), w = G.tuple(pq);
  assert(G.same(pq, P([...a, ...b]))); assert(G.isOne(G.mul(p, G.inverse(p)))); assert(G.same(G.inverse(p), P(G.back(a))));
  assert(G.same(G.assemble(t), p)); assert(G.legal(t));
  for (const [v, r, k] of [['v', 'rho', 3], ['w', 'sigma', 2]]) w[v].forEach((x, j) => { const from = u[r].indexOf(j); assert.strictEqual(x, (t[v][from] + u[v][j]) % k); });
  assert.strictEqual(G.order(p), C.order(a).order ?? C.order(a));
  const x = T.randomTuple(), s = C.apply(C.SOLVED, []), colours = G.assemble(x).map(i => s[i]); assert.strictEqual(!!C.check(colours).ok, G.legal(x)); // 和「填入我的方塊」的判斷相同
}
const rate = T.trial(24000) / 24000; assert(Math.abs(rate - 1 / 12) < .012, `重裝比例 ${rate}`);

// 群的大小
const f = n => n < 2n ? 1n : n * f(n - 1n), H = f(8n) * 3n ** 8n * f(12n) * 2n ** 12n;
assert.strictEqual(H, 519024039293878272000n); assert.strictEqual(G.ORDER, H / 12n); assert.strictEqual(order('U D L R F B'), G.ORDER);
assert.strictEqual(G.ORDER, 2n ** 27n * 3n ** 14n * 5n ** 3n * 7n ** 2n * 11n); assert.strictEqual(order('R U'), 73483200n); assert.strictEqual(order('F2 R2'), 12n);
const sizes = T.CHAIN.map(c => c.group().order), index = sizes.slice(1).map((n, i) => sizes[i] / n); assert.deepStrictEqual(index, [2048n, 1082565n, 29400n, 663552n]);

// 課文提到的性質
const s = P(T.SUPERFLIP), st = G.tuple(s); assert(all(st.w) === 12 && !all(st.v) && G.order(s) === 2); for (const m of 'UDLRFB') assert(G.same(G.mul(s, P(m)), G.mul(P(m), s)));
{ // 8c：R 和 U 在方塊群裡共軛。把循環對齊，再用不受影響的塊修正三個不變量
  const [a, b] = ['R', 'U'].map(m => G.tuple(P(m))), cyc = to => G.cyclesOf(to)[0], z = { v: Array(8).fill(0), w: Array(12).fill(0) };
  for (const k of ['rho', 'sigma']) { const x = cyc(a[k]), y = cyc(b[k]), n = a[k].length, rest = c => [...Array(n).keys()].filter(i => !c.includes(i)), from = [...y, ...rest(y)], to = [...x, ...rest(x)]; z[k] = []; from.forEach((i, j) => { z[k][i] = to[j]; }); }
  const free = i => [cyc(a.rho), cyc(a.sigma)][i], Z = () => G.assemble(z), good = () => G.same(G.mul(G.mul(Z(), P('R')), G.inverse(Z())), P('U'));
  let found = false; // 循環內每一塊的扭轉、翻面也可以調
  const c = free(0), d = free(1), spareC = [...Array(8).keys()].find(i => !c.includes(i)), spareE = [...Array(12).keys()].find(i => !d.includes(i));
  for (let i = 0; i < 81 && !found; i++) for (let j = 0; j < 16 && !found; j++) { c.forEach((x, k) => { z.v[x] = Math.floor(i / 3 ** k) % 3; }); d.forEach((x, k) => { z.w[x] = j >> k & 1; }); found = good(); }
  assert(found); z.v[spareC] = (3 - all(z.v) % 3) % 3; z.w[spareE] = all(z.w) % 2;
  if (G.sign(z.rho) !== G.sign(z.sigma)) { const o = [...Array(8).keys()].filter(i => !cyc(b.rho).includes(i)); [z.rho[o[0]], z.rho[o[1]]] = [z.rho[o[1]], z.rho[o[0]]]; }
  assert(G.legal(z) && good(), 'R 和 U 應該共軛');
}
const SHARE = (a, b) => G.support(P(a)).filter(x => G.support(P(b)).includes(x));
assert.deepStrictEqual(SHARE("F' D F L D L'", 'U').length, 1); assert.strictEqual(G.typeOf(P("[".length && G.commutator(e("F' D F L D L'"), ['U']))), '角塊 1₊ 1₋');
assert(G.same(P("F R U R' U' F'"), P(G.conjugate(['F'], e("R U R' U'"))))); assert(G.same(P("R U R' U R U2 R'"), P(G.conjugate(e('R U'), G.commutator(["R'"], ['U'])))));
const J = e("L' U R U' L U2 R' U R U2 R'"); assert.strictEqual(J.reduce((n, m) => n + (m[1] === '2' ? 2 : 1), 0), 13); assert.strictEqual(G.typeOf(P(J)), '角塊 2，邊塊 2');
assert.strictEqual(G.order(P('(D2 R2 D2 (F2 R2)^2 U)^2')), 15); assert.strictEqual(G.order(P("R U'")), 63); assert.strictEqual(G.order(P("R U2 D' B D'")), 1260);
assert(G.generate('UDLRFB'.split('').flatMap((a, i, l) => l.slice(i + 1).map(b => P(G.commutator([a], [b]))))).order <= G.ORDER / 2n);
// 10b、計數下界
const reach = (first, more, n) => { let t = 1n, k = first; for (let i = 0; i < n; i++) { t += k; k *= more; } return t; }; assert(reach(12n, 11n, 18) < G.ORDER && reach(12n, 11n, 19) > G.ORDER);
assert(18n * 15n ** 15n < G.ORDER && 18n * 15n ** 16n > G.ORDER);

// 習題：填數字的答案另外算一次
const want = {
  '2a': G.cycles(P("R U R' U'")).filter(c => c.type === '邊塊').reduce((n, c) => n + c.places.length, 0), '3a': G.order(P("R U R' U'")), '5b': 3 ** 7, '6a': H / G.ORDER, '6b': 4, '6d': f(8n) * 3n ** 7n, '7a': SHARE('R', 'U').length,
  '8a': 12, '9a': order('F2 R2'), '10a': G.ball([{ name: 'a', perm: P('F2') }, { name: 'b', perm: P('R2') }]).counts.length - 1, '10b': 17, '11a': all(index.map(Number)), '12a': G.order(s),
};
for (const q of S.filter(q => q.kind === 'number')) { assert(q.id in want, q.id); assert.strictEqual(q.a, BigInt(want[q.id]), q.id); assert(T.grade(q, q.a.toLocaleString('en-US')).ok); assert(!T.grade(q, String(q.a + 1n)).ok); assert(!T.grade(q, 'abc').ok); }
for (const q of S.filter(q => q.kind === 'word')) { assert(T.grade(q, q.sample).ok, `${q.id} ${T.grade(q, q.sample).note}`); for (const bad of ['', "R R'", '???']) { const r = T.grade(q, bad); assert(!r.ok && r.note, `${q.id} ${bad}`); } }
for (const q of S.filter(q => q.kind === 'choice')) { assert(q.options[q.a]); assert.strictEqual(q.options.filter((_, i) => T.grade(q, i).ok).length, 1); }
assert.strictEqual(new Set(S.map(q => q.id)).size, S.length);
// 選擇題中能算的
{ const opts = ["U' F' L'", "U' L' F'", "F' L' U'"]; assert.deepStrictEqual(opts.map(o => G.same(P(o), P('(F L U)^-1'))), [false, true, false]); assert.strictEqual(quiz('1a').a, 1);
  const cyc = (...cs) => { const m = [0, 1, 2, 3, 4, 5, 6]; for (const c of cs) c.forEach((x, i) => { m[x] = c[(i + 1) % c.length]; }); return m; }, a = cyc([1, 2, 4], [3, 5]), b = cyc([6, 1, 2], [3, 4]);
  assert.deepStrictEqual(a.map(x => b[x]), cyc([1, 6], [2, 3, 5, 4])); assert.strictEqual(quiz('2b').a, 0);
  assert.strictEqual(G.sign(G.tuple(P('R2')).rho), 1); assert.strictEqual(G.sign(G.tuple(P(J)).rho), -1); }

// 實驗：每個範例都能算，播放的公式要把中心轉回原位
for (const [id, lab] of Object.entries(T.LABS)) for (const [name, v] of lab.presets) { const r = lab.run(v); assert(r.html && !/undefined|NaN|\[object/.test(r.html), `${id} ${name}`); for (const [, m] of r.play) assert(G.centred(P(m)), `${id} ${name}`); }
assert.deepStrictEqual(T.LABS.ball.run({ metric: 'h' }).counts, [1, 18, 243, 3240, 43239]); assert.deepStrictEqual(T.LABS.ball.run({ metric: 'q' }).counts, [1, 12, 114, 1068, 10011, 93840]); // 和 cube20.org 相同
assert(T.LABS.equal.run(T.LEVELS[11].labWith).ok); assert.throws(() => T.LABS.subgroup.run({ g: '' })); assert(!/<script/.test(T.LABS.cayley.run({ g: 'F' }).html));
// 拆開重裝：單獨扭角、翻邊、對調都轉不回來
for (const k of ['twist', 'flip', 'corners', 'edges']) assert(!G.legal(G.tuple(T.rebuild(G.ID, k))), k);

// 課文：沒有漏轉的標記，轉法都讀得懂
for (const lv of T.LEVELS) for (const open of [false, true]) { const html = T.body(lv, open) + T.refs(lv); assert(!/[$`]|\*\*|\\[a-z]|undefined/.test(html), lv.name); }
for (const q of S) for (const t of [q.q, q.why, q.hint, q.a, ...(q.options || [])].filter(x => typeof x === 'string')) assert(!/[$`]|\*\*|\\[a-z]/.test(T.inline(t)), q.id);
console.log(`群論課程：${T.LEVELS.length} 關、${S.length} 題，全部核對完成`);
