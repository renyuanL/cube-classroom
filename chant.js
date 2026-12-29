// 把標準公式翻成中文口訣（呂仁園設計）。去、回繞 x，勾繞 y，壓繞 z；+ 是右手，- 是左手。
const Chant = (() => {
  const node = typeof module !== 'undefined', C = node ? require('./cube.js') : Cube, K = node ? require('./course.js') : Course;
  const WORD = { R: ['去', '+'], "R'": ['回', '+'], "L'": ['去', '-'], L: ['回', '-'], r: ['去r', '+'], "r'": ['回r', '+'], "l'": ['去r', '-'], l: ['回r', '-'], "M'": ['去M', '+'], M: ['回M', '+'],
    U: ['勾', '+'], "U'": ['勾', '-'], u: ['勾u', '+'], "u'": ['勾u', '-'], "D'": ['勾D', '+'], D: ['勾D', '-'], F: ['壓', '+'], "F'": ['壓', '-'], f: ['壓f', '+'], "f'": ['壓f', '-'], "B'": ['壓B', '+'], B: ['壓B', '-'], S: ['壓S', '+'], "S'": ['壓S', '-'] };
  const HALF = { U: '勾', u: '勾u', D: '勾D', F: '壓', f: '壓f', B: '壓B', S: '壓S' }; // 半圈兩手都一樣，跟著旁邊的手
  const token = (m, g) => {
    if ('xyz'.includes(m[0])) return { lit: m, g };
    if (m[1] !== '2') return WORD[m] ? { w: WORD[m][0], s: WORD[m][1], g } : { lit: m, g };
    if (HALF[m[0]]) return { w: HALF[m[0]].repeat(2), s: 0, g };
    const [w, s] = WORD[{ R: 'R', L: "L'", r: 'r', l: "l'", M: "M'" }[m[0]]]; return { w: w + w, s, g };
  };
  // 讀公式，記下每一步在第幾個括號，口訣照樣分組
  function read(alg) { let g = 0; return alg.split(/([()])/).flatMap(p => { if (p === '(' || p === ')') { g++; return []; } return p.trim() ? C.expand(p).map(m => [m, g]) : []; }); }
  // 換邊：F' … F 這種用前層做的一段，改成 y -( … y)，等於左手握前層
  function regrip(list) {
    const out = []; let i = 0; const F = m => m[0] === 'F', U = m => m[0] === 'U';
    while (i < list.length) {
      if (!F(list[i][0])) { out.push(token(...list[i++])); continue; }
      let end = i; for (let j = i; j < list.length && (F(list[j][0]) || U(list[j][0])); j++) if (F(list[j][0])) end = j;
      let from = i; if (list[i][0] === "F'" && i && list[i - 1][0] === "U'") { out.pop(); from--; }
      const seg = list.slice(from, end + 1).map(([m, g]) => token(F(m) ? { "F'": 'R', F: "R'", F2: 'R2' }[m] : C.mirror(m), g));
      out.push({ lit: `y -(${write(seg, false)} y)`, left: true }); i = end + 1;
    }
    return out;
  }
  function write(t, grouped) {
    t.forEach((x, i) => { if (x.s !== 0) return; const near = d => { for (let j = i + d; t[j] && !t[j].lit; j += d) if (t[j].s) return t[j].s; }; x.s = near(-1) === '+' || near(1) === '+' || !(near(-1) || near(1)) ? '+' : '-'; });
    const runs = []; for (const x of t) { const r = runs.at(-1); if (x.lit) runs.push(x); else if (r && r.s === x.s) r.t.push(x); else runs.push({ s: x.s, t: [x] }); }
    let last = '+'; const out = [];
    for (const r of runs) {
      if (r.lit) { out.push(r.lit); if (r.left) last = '-'; continue; }
      let text = r.t.map((x, k) => (k && grouped && x.g !== r.t[k - 1].g ? ' ' : '') + x.w).join(''); if (!grouped) text = text.replace(/(?<=去.*)回(勾+)(?=去|$)/g, '回 $1 ').trim();
      const one = r.t.length === 1 && text.length <= 2 && !/^(.)\1$/.test(text);
      out.push(r.s === '+' && last === '+' ? text : r.s + (one ? text : `(${text})`)); last = r.s;
    }
    return out.join(' ');
  }
  // 新手課程的公式有固定的口訣，記法和書上一致
  const OWN = new Map(K.LEVELS.find(l => l.kind === 'review').cases.map(c => [C.expand(c.alg).join(' '), c.chant])), memo = new Map();
  // turn：前層要不要換邊（F2L）。看不懂的公式回傳 ''
  function of(alg, turn = false) {
    const key = alg + turn; if (memo.has(key)) return memo.get(key);
    let out = ''; try {
      const flat = C.expand(alg), whole = /^\(([^()]*)\)\^(\d)$/.exec(alg.trim());
      out = OWN.get(flat.join(' ')) || (whole ? `(${of(whole[1], turn)})^${whole[2]}` : (l => write(turn ? regrip(l) : l.map(x => token(...x)), alg.includes('(')))(alg.includes('^') ? flat.map(m => [m, 0]) : read(alg)));
    } catch { if (/^[右左]插( U2? [右左]插)*$/.test(alg)) out = alg.replace(/U2/g, '勾勾').replace(/U/g, '勾'); }
    memo.set(key, out); return out;
  }
  // F2L 用到前層時有兩種寫法：y 換邊，或不轉整顆、用壓
  const both = alg => { const a = of(alg, true), b = of(alg); return a && b && a !== b ? [a, b] : [a].filter(Boolean); };
  // 文字裡的公式：兩步以上、用空白隔開
  const STEP = "\\(*[URFDLBMSErludfbxyz](?:2|')?\\)*(?:\\^(?:\\d|\\(-?\\d\\)))?", FIND = new RegExp(`(?<![\\w'])${STEP}(?:\\s+${STEP})+(?![\\w'])`, 'g');
  return { of, both, FIND };
})();
if (typeof module !== 'undefined') module.exports = Chant;
