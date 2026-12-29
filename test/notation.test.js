// 執行：node test/notation.test.js
const assert = require('assert'), C = require('../cube.js');
const is = (text, want) => assert.equal(C.expand(text).join(' '), want, text);
const S = "R U R' U'";
is(`(${S})^5`, Array(5).fill(S).join(' '));
is(`(${S})^(-1)`, "U R U' R'"); is(`(${S})'`, "R' U' R U"); is("R' U' R'' U''", "R' U' R U");
for (const inv of ['^-1', '-1', '-', '^{-1}', ' ^ ( -1 )', '^(−1)']) is(`(${S})${inv}`, "U R U' R'");
is('(R U)2', 'R U R U'); is("(R U)2'", "R' U' R' U'"); is("(R U)^2'", "R' U' R' U'"); is("(R U)'^2", "R' U' R' U'"); is('(R U)^-2', "U' R' U' R'");
is("((R U)')^(-1)", 'U R'); is('((R U)^2 F)^2', 'R U R U F R U R U F'); is("(R2 U x)'", "R2 U' x'"); is('(R2 U x)-1', "x' U' R2");
is("RUR'U'", S); is('R^2', 'R R'); is('R^-1', "R'"); is("R2'", 'R2'); is("R'^3", "R' R' R'"); is('（R U）＾2', 'R U R U'); is('x y2 z\'', "x y2 z'"); is('', '');
const bad = (text, re) => assert.throws(() => C.expand(text), re, text);
bad('(R U', /沒有關上/); bad('R U)', /右括號/); bad('()^2', /沒有轉法/); bad('(R U)^0', /不能是 0/); bad('(R U)^1000', /999/); bad('((R U)^99)^99', /10000/);
bad('(R U) 2', /空白/); bad('(R U)^', /次數/); bad("(R U)^(-1)'", /不能寫在一起/); bad('R3', /看不懂/); bad('Q', /看不懂/); bad('(R U)^x', /次數/);
// 性質：做完再取逆會回到原狀
for (let i = 0; i < 300; i++) { const a = C.scramble(8).join(' '); assert(C.isSolved(C.apply(C.SOLVED, C.expand(`(${a} x)^3 (${a} x)^(-3)`)))); }
// 命名與註解
is("A = R U R' U'\nA", S); is("A= \" R U R' \"\nB= \" A U2 A-\"\nB  # 執行這行", "R U R' U2 R U' R'"); is("A = R U # 註解\n# 整行註解\nA^2 (A)'", "R U R U R' U'");
is('A = R U\nA^(-1) A-2', "U' R' U' R' U' R'"); is('公式1 = R\n公式1 U', 'R U'); is('B = B U\nB', 'B U'); is('A = R\nA = A U\nA', 'R U'); is('A = R U', ''); is('(R U\nF)^2', 'R U F R U F'); is("Ａ＝R\nＡ", 'R'); is('R U # (', 'R U'); is('AB = R\nA = U\nAB A', 'R U');
bad("A = R U\nA'", /第 2 行.*\(A\)'/); bad('A = R\nA2', /A\^2/); bad('A = ', /沒有內容/); bad('R2 = U', /是轉法/); bad('1a = U', /不能當名稱/); bad('A', /先寫 A/); bad('foo', /還沒有定義/); bad('A\nA = R', /第 1 行/); bad('A = "R U', /引號/); bad('R = U F\nRU', /空白分開/); bad("B = U\nB'", /名稱/);
// 多行註解：和 Python 一樣用 ''' 或 """ 包起來；行號不變；R''' 仍是轉法
is("'''\nR U = ( 不執行\n# 也不執行\n'''\nF", 'F'); is("R ''' 說明 ''' U", 'R U'); is('"""\nR\n""" U', 'U'); is("A = R U ''' 名稱\n的說明 '''\nA", 'R U'); is("R'''", "R'"); is("(R U)'''", "R' U'"); is("# '''\nR", 'R'); is("'''用 U' 開頭''''\nR", 'R'); is("‘‘‘\nU\n’’’\nR", 'R'); is("''''''\nR", 'R');
bad("R\n'''\nU", /第 2 行.*沒有關上/); bad("'''\n\n'''\nR\nQ", /第 4 行/);
// 口訣
const L = require('../solver.js'), K = require('../course.js');
for (const c of K.LEVELS.find(l => l.kind === 'review').cases) { const same = (a, b) => assert.equal(C.apply(C.SOLVED, a).join(''), C.apply(C.SOLVED, b).join(''), c.id); same(C.expand(c.chant), C.expand(c.alg)); same(C.expand(c.left), C.expand(c.alg).map(C.mirror)); assert(!/§\)?(\^\d)?\s*\(?[去回勾壓]/.test(c.chant.replace(/-(\([^)]*\)|[去回勾壓])/g, '§')), `${c.id}：- 的後面要寫出 +`); }
is('去 勾 回 左勾', S); is('去勾回左勾', S); is('右(去 勾 回) 左勾', S); is('左(去勾回)勾', "L' U' L U"); is('右F(去 勾 回)', "F U F'"); is('左F(去 勾 回)', "F' U' F"); is('右r(去勾回)', "r U r'"); is('左F去 去', "F' R"); is('左 F (去 右(勾 去) 回)', "F' U' F' F"); is('左F(去 左勾)', "F' U"); is('勾 勾', 'U2'); is('左(回回)', 'L2'); is('勾勾勾', 'U2 U'); is('左勾勾', 'U2'); is('左勾 勾', "U' U"); is('勾2', 'U2'); is('去^3', 'R R R'); is('去 (去勾)²', 'R R U R U'); is("(去勾)^(-1)", "U' R'"); is('左(勾 去)^2', "U' L' U' L'"); is('壓 去勾回 左(勾壓)', L.ALG.cross.replace(/[()]/g, ''));
is("去勾回 = R U R'\n去勾回 去勾回-", "R U R' R U' R'"); is("去勾回 = R U R'\n左(去勾回)", "L' U' L"); is('右組 = 勾去勾回\n右組', "U R U R'"); is('去 R 左勾 y', "R R U' y");
// 左像負號：負負得正、分配進括號，等於整段左右鏡像
is('左(去 勾 回 左勾)', "L' U' L U"); is('左(左勾)', 'U'); is('左左勾', 'U'); is('左 左 左 去', "L'"); is('右(左勾)', "U'"); is('左(右勾)', "U'"); is('右(右勾)', 'U'); is("左(R U R')", "L' U' L"); is('左(左(R U2 F))', 'R U2 F'); is('左(左F(去 勾 回))', "F U F'"); is("左(r M E S x y z')", "l' M E' S' x y' z"); is("A = R U R'\n左(A) 左 A^2", "L' U' L L' U' L L' U' L"); is('左(勾勾 回)^2', 'U2 L U2 L');
{ const id = [...Array(54).keys()], flip = { R: 'L', L: 'R' }, at = new Map(C.STICKERS.map((s, i) => [s.pos.join() + s.face, i])), r = C.STICKERS.map(s => at.get([-s.pos[0] || 0, s.pos[1], s.pos[2]].join() + (flip[s.face] || s.face)));
  for (let k = 0; k < 200; k++) { const m = [...C.scramble(6), 'M', "E'", 'S', 'r', "l'", 'u', 'x', "y'", 'z'].sort(() => Math.random() - .5).join(' '), a = C.apply(id, C.expand(m)); assert.deepEqual(C.apply(id, C.expand(`左(${m})`)), id.map(i => r[a[r[i]]]), m); assert.deepEqual(C.expand(`左(左(${m}))`), C.expand(m)); } }
assert(C.isSolved(C.apply(C.SOLVED, C.expand(`左(${L.ALG.edges}) ${L.ALG.edges}`)))); // 左手版的上3邊抵消上3邊
bad('左F(R)', /只能用/); bad('A = R\n左F(A)', /只能用/);
bad('右', /後面要接/); bad('左 R', /後面要接/); bad('左(勾', /沒有關上/); bad('左()', /沒有轉法/); bad('去推回', /還沒有定義/);
// 正負號：+ 是右手，- 是左手；字決定軸，後面的層名換一層
is('+(去 勾 壓 回 勾D 壓B)', "R U F R' D' B'"); is('-(去 勾 壓 回 勾D 壓B)', "L' U' F' L D B"); is('-(-去)', 'R'); is('--去', 'R'); is("去' -勾 -壓", "R' U' F'"); is('-y -x -z', "y' x z'"); is("-(R U R')", "L' U' L"); is('去勾回 -勾', S); is('＋去 －勾', "R U'"); is("A = R U\n-A -(A)^2 A- -A", "L' U' L' U' L' U' U' R' L' U'"); is('去-1 勾', "R' U"); is('去^-1 勾', "R' U"); is('去- 勾', "R' U"); is('去勾回-', 'R U R'); is('(去 勾)- -勾', "U' R' U'"); is('-勾 -勾', "U' U'"); is('-(勾勾)', 'U2'); is('-R2', 'L2'); is('去+勾', 'R U'); is('左(+去 -勾)', "L' U");
is('去r 回r 去M 回M 去M去M 勾u 勾D 勾D勾D 勾E 壓f 壓B 壓B2 壓S', "r r' M' M M2 u D2 D' E' f B' B2 S"); is('-(去r 勾u 勾D 壓f 壓S)', "l' u' D f' S'"); is('勾勾D', "U D'"); is("勾D'", 'D'); is('左F(去 勾D)', "F' D"); is('去R 勾U', 'R R U U');
for (const [a, b] of [["R M' L'", 'x'], ["U E' D'", 'y'], ["F S B'", 'z'], ['勾去勾回 y -(勾去勾回 y)', L.ALG.right]]) assert.equal(C.apply(C.SOLVED, C.expand(a)).join(''), C.apply(C.SOLVED, C.expand(b)).join(''), a);
bad('去-勾', /看不出.*去- 勾、去-1 勾 或 去\^-1 勾.*去 -勾/); bad('去勾回-勾', /「回-勾」/); bad('(去勾)-(勾)', /看不出/); bad('A = R\nA-A', /「A-A」/); bad('去 - 勾', /緊接/); bad('去 -', /緊接/); bad('去 -1', /不能有空白/); bad('-(勾', /沒有關上/); bad('左F(去r)', /已經加註/);
// 寬轉和中層轉
for (const [a, b] of [['r', "L x"], ['l', "R x'"], ['u', 'D y'], ['d', "U y'"], ['f', 'B z'], ['b', "F z'"], ['M', "R L' x'"], ['E', "U D' y'"], ['S', "F' B z"], ['r2 M2', 'R2'], ["r M", 'R']]) assert.equal(C.apply(C.SOLVED, C.expand(`F2 L ${a}`)).join(''), C.apply(C.SOLVED, C.expand(`F2 L ${b}`)).join(''), a);
is("(r U R' U')'", "r' U' R U"); is('M2 U', 'M2 U');
// order：和實際重複轉的結果一致
const ord = t => C.order(C.expand(t)).order;
for (const [t, n] of [[S, 6], ['R U', 105], ["R U2 D' B D'", 1260], ['R', 4], ['x', 4], ["R R'", 1], ['x y', 3], ["R L' x'", 4]]) assert.equal(ord(t), n, t);
for (let i = 0; i < 400; i++) {
  const m = C.scramble(1 + i % 12); if (i % 3 === 0) m.push('xyz'[i % 9 / 3]);
  let s = C.SOLVED, n = 0; do { s = C.apply(s, m); n++; } while (s.join('') !== C.SOLVED.join('')); assert.equal(C.order(m).order, n, m.join(' '));
}
// 字後面的 ' 只管前一個字，不能隔空白
for (const [a, b] of [["去 -勾 +回 -壓", "去 勾' 去' 壓'"], ["去 -勾 +回 -壓", "去 勾- 去- 壓-"], ["-勾", "勾'"], ["-壓", "壓'"], ["去'", "回"], ["-去'", "-回"], ["去勾'回", "R U' R'"], ["-(去勾'回)", "L' U L"], ["勾D'", "D"]]) assert.deepEqual(C.expand(a), C.expand(b), a);
assert.notDeepEqual(C.expand("-去"), C.expand("去'"));
for (const bad of ["去勾 '回", "R '"]) assert.throws(() => C.expand(bad), /中間不能有空白/, bad);
console.log('公式語法測試通過');
