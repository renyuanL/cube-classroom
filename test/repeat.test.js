const assert = require('assert'), C = require('../cube.js'), P = require('../repeat.js');
const from = (text, top = 'U', front = 'B') => C.apply(C.orient(C.SOLVED, top, front), C.expand(text));
let slowest = 0;
function look(text, top, front) {
  const s = from(text, top, front), t = Date.now(), hits = P.find(s); slowest = Math.max(slowest, Date.now() - t);
  const start = C.orient(C.SOLVED, s[4], s[22]);
  for (const h of hits) { assert.equal(C.apply(start, C.expand(P.text(h))).join(''), s.join('')); assert.equal(h.total, h.times * h.moves.length); }
  return hits.map(P.text);
}
const first = look("(R U R' F)^5");
assert.equal(first[0], "(R U R' F)^5"); assert.deepEqual(first.slice(0, 4).sort(), ["(F R U R')^5", "(F' R U' R')^5", "(R U R' F)^5", "(R U' R' F')^5"].sort());
assert.deepEqual(look("(R U R' F)^5", 'D', 'F').slice(0, 4).sort(), first.slice(0, 4).sort()); // 換拿法結果一樣
assert(look("(R U R' U')^3").includes("(R U R' U')^3"));
assert(look("(M' U)^4").length);
assert.equal(look("R U R'")[0], "R U R'"); // 沒有重複的短公式也找得到
assert.deepEqual(look(''), []);
assert.deepEqual(look("R2 L B2 L U2 D2 L2 D2 R B2 F2 U2 B' U F' U2 L' B' F L D2"), []); // 隨機打亂找不到
look("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2"); // 每個邊塊都翻面：和所有公式都可交換，最慢的情形
console.log(`找重複公式測試通過，最慢 ${slowest} 毫秒`);
