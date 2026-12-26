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
is('A = R U\nA^(-1) A-2', "U' R' U' R' U' R'"); is('公式1 = R\n公式1 U', 'R U'); is('B = B U\nB', 'B U'); is('A = R\nA = A U\nA', 'R U'); is('A = R U', ''); is('(R U\nF)^2', 'R U F R U F'); is("Ａ＝R\nＡ", 'R'); is("'''\nR\n'''", 'R'); is('R U # (', 'R U'); is('AB = R\nA = U\nAB A', 'R U');
bad("A = R U\nA'", /第 2 行.*\(A\)'/); bad('A = R\nA2', /A\^2/); bad('A = ', /沒有內容/); bad('R2 = U', /是轉法/); bad('1a = U', /不能當名稱/); bad('A', /先寫 A/); bad('foo', /還沒有定義/); bad('A\nA = R', /第 1 行/); bad('A = "R U', /引號/); bad('R = U F\nRU', /空白分開/); bad("B = U\nB'", /名稱/);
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
console.log('公式語法測試通過');
