// 加速課程：關卡、出題與辨認。辨認的方法是直接試：轉 U 擺好後套用公式，看這一段有沒有完成。
const Speed = (() => {
  const node = typeof module !== 'undefined', C = node ? require('./cube.js') : Cube, L = node ? require('./solver.js') : Lesson, K = node ? require('./course.js') : Course, A = node ? require('./algs.js') : Algs;
  const byId = Object.fromEntries([...A.F2L, ...A.OLL, ...A.PLL].map(c => [c.id, c]));
  const pick = (id, name, see, alg) => ({ ...byId[id], name, see, ...(alg ? { alg } : {}) });
  const moves = new Map(), M = alg => { if (!moves.has(alg)) moves.set(alg, C.expand(alg)); return moves.get(alg); };
  const U = [[], ['U'], ['U2'], ["U'"]], Y = [[], ['y'], ["y'"], ['y2']];
  const std = s => C.orient(s, 'U', 'F');
  // 頂層轉一下就全部完成，也算完成
  const aligned = s => { const t = std(s); return U.find(u => C.isSolved(C.apply(t, u))); };
  const GOALS = { corner: s => K.reached(2, s), f2l: s => K.reached(3, s), cross: s => K.reached(4, s), oll: s => K.reached(5, s), corners: s => K.reached(6, s), pll: s => !!aligned(s) };
  const finished = (goal, s) => goal === 'pll' ? C.isSolved(s) : GOALS[goal](s);

  const F = 'R U2 R\' U\' R U R\'';
  const EO = [
    { id: 'eo 1', name: '橫線', see: '擺成左右方向，用原本的頂十字。', alg: L.ALG.cross },
    { id: 'eo 2', name: 'L 形', see: '擺在前面和右邊，把 F 換成 f，1 次就變成十字。', alg: "f (R U R' U') f'" },
    { id: 'eo 3', name: '只有一點', see: '把上面兩條接起來做。', alg: "F (R U R' U') F' f (R U R' U') f'" },
  ];
  const CO = [
    pick('OLL 27', '1 個黃角', '黃角擺在左前方時，前面右邊那格是黃色。就是學過的頂全面。'), pick('OLL 26', '1 個黃角，反方向', '黃角擺在右後方時，前面左邊那格是黃色。'),
    pick('OLL 21', '沒有黃角，前後兩面各有兩格黃', '左右對稱，前後兩面都是一對黃色。'), pick('OLL 22', '沒有黃角，只有一面有兩格黃', '有兩格黃的那一面擺在左邊。'),
    pick('OLL 23', '2 個相鄰黃角，另兩格黃在同一面', '兩格黃朝前。'), pick('OLL 24', '2 個相鄰黃角，另兩格黃在相對兩面', '兩個黃角擺在右邊。'), pick('OLL 25', '2 個斜對角黃角', '黃角擺在左前和右後，前面右邊那格是黃色。'),
  ];
  const CP = [
    pick('PLL Jb', '有一面的兩角同色', '同色的一面擺在左邊，用學過的頂邊角。'),
    pick('PLL Y', '4 面都沒有同色的兩角', '從哪一面開始都可以，1 次就排好 4 個角。'),
  ];
  const EP = [
    pick('PLL Ub', '三個邊塊輪換，頂3邊的方向', '完成的一面在後，用學過的頂3邊。', L.ALG.edges), pick('PLL Ua', '三個邊塊輪換，另一個方向', '完成的一面在後。以前要做 2 次頂3邊，這條 1 次就好。'),
    pick('PLL H', '相對的邊塊互換', '4 面都沒完成，而且每一面中間都是對面的顏色。'), pick('PLL Z', '相鄰的邊塊互換', '4 面都沒完成，中間是隔壁的顏色。'),
  ];
  const F2 = (id, name, see) => pick('F2L ' + id, name, see);
  const LEVELS = [
    { name: '新的代號', kind: 'moves', goal: '看懂小寫字母和 M。',
      text: ['速解公式會多用幾種轉法，目的是少換手。小寫字母表示連中間那層一起轉兩層，例如 r 是右邊兩層一起轉、f 是前面兩層一起轉。', '大寫 M 只轉左右之間的中間那層，方向跟著 L。小寫 u、大寫 D 和 x 也會在完整公式裡出現，到時候看示範就好。'],
      moves: ['r', "r'", 'f', "f'", 'M', "M'", 'M2', 'u', "u'", 'D', "D'", 'x', "x'"],
      rounds: [{ name: '兩層一起轉', path: "r U R' U'" }, { name: '中間那層', path: "M2 U M'" }] },
    { name: '角塊 7 步', goal: '白色朝上的底層角塊，從 12 步縮短成 7 步。', set: 'corner',
      text: ['新手課程裡，白色朝上時要做 3 次頂底互換，一共 12 步。改用這條公式只要 7 步。', '做法是先用 R U2 R\' 把角塊的白色轉到側面，再像平常一樣放進去。它同時也是 F2L 的第 17 號公式，下一關就會用到同樣的想法。'],
      cases: [{ id: 'corner', name: '白色朝上', see: '角塊停在家的正上方，再做公式。', alg: F }] },
    { name: 'F2L 觀念', goal: '把角塊和邊塊先配成一對，再一起放進去。', set: 'f2l',
      text: ['新手的做法是先放 4 個角塊，再放 4 個邊塊。F2L 把同一個位置的角塊和邊塊先在頂層配成一對，一次放好兩塊，前兩層就從 8 次變成 4 次。', '先練最簡單的 4 種，每種都只要 3 步。前兩種的角塊和邊塊已經黏在一起；後兩種還分開，但轉的時候會剛好配對。每一次都把空位放在右前方。'],
      cases: [F2(1, '黏好了，停在前面', '角塊在左前方，白色朝左，用 R 放進去。'), F2(2, '黏好了，停在右面', '上一種的鏡像，用 F 放進去。'), F2(4, '分開，白色朝右', '角塊在空位正上方，邊塊在後面。'), F2(3, '分開，白色朝前', '角塊在空位正上方，邊塊在左面。')] },
    { name: 'F2L 拆開再配', goal: '遇到還沒配好的兩塊，先拆開、再配對、再放進去。', set: 'f2l',
      text: ['其他情形的想法都一樣：先把角塊藏進空位，轉 U 讓邊塊到對的地方，再把角塊帶上來配對，最後變成上一關的 4 種之一。', '練的時候慢慢轉，看清楚兩塊在哪一步黏在一起。看懂之後，很多公式不用背也做得出來。'],
      cases: [F2(10, '角塊在左後方，邊塊在右面', '角塊的白色朝左。先讓出位置，再配對。'), F2(9, '角塊在左後方，邊塊在前面', '角塊的白色朝後，是上一種的鏡像。'), F2(17, '白色朝上，邊塊在右面', '先把白色轉到側面，就是角塊 7 步那條。'), F2(18, '白色朝上，邊塊在前面', '左右相反的同一招。'), F2(33, '邊塊已在槽內，但角塊在外面', '先把邊塊帶出來，再重新配對。'), F2(27, '角塊已在槽內，但邊塊在外面', '先把角塊帶出來，再重新配對。')] },
    { name: 'OLL 第一段：十字', goal: '最多 1 條公式就做出黃色十字。', set: 'cross', view: 'top',
      text: ['新手的頂十字最多要做 3 次。多學一條把 F 換成 f 的版本，L 形就只要 1 次，一點也能一口氣做完。'], cases: EO },
    { name: 'OLL 第二段：黃色頂面', goal: '十字完成後，7 種情形各用 1 條公式讓頂面全黃。', set: 'oll', view: 'top',
      text: ['新手用同一條頂全面重複做，最多 3 次。這裡改成先看圖形，再用對應的公式，做 1 次就好。', '先學前兩種，因為第一種你已經會了，第二種只是反方向。其他五種每天加一條就好。'], cases: CO },
    { name: 'PLL 第一段：角塊', goal: '1 條公式排好 4 個角塊。', set: 'corners', view: 'side',
      text: ['有同色的一對角時，用學過的頂邊角。4 面都沒有時，以前要做兩次，現在用 Y 這條 1 次完成。'], cases: CP },
    { name: 'PLL 第二段：邊塊', goal: '1 條公式排好最後 4 個邊塊，六面完成。', set: 'pll', view: 'side',
      text: ['角塊都排好之後，邊塊只剩 4 種情形。先找有沒有完成的一面，有的話擺到後面，再看另外三個邊塊往哪個方向換。', '4 面都沒完成時，看側面中間那格是對面的顏色還是隔壁的顏色。學完這一關，頂層最多只要 4 條公式。'], cases: EP },
    { name: '完整 F2L', kind: 'lib', goal: '41 種標準情形。', set: 'f2l', view: 'iso', text: ['看懂比背熟重要。先用自己的方法解，再對照公式，看它省了哪幾步。'], cases: A.F2L },
    { name: '完整 OLL', kind: 'lib', goal: '57 種情形，每種 1 條公式就讓頂面全黃。', set: 'oll', view: 'top', text: ['先把兩段式用熟，再從公式短的開始，例如 T 形、P 形和 C 形。'], cases: A.OLL },
    { name: '完整 PLL', kind: 'lib', goal: '21 種情形，每種 1 條公式就完成。', set: 'pll', view: 'side', text: ['PLL 只有 21 種，建議比 OLL 先學完。順序可以是 T、Jb、Ra、Rb，再學 A、F，最後學 G 和 N。'], cases: A.PLL },
    { name: '計時器', kind: 'timer', goal: '用手上的方塊計時，看平均有沒有進步。', text: [], cases: [] },
  ];
  for (const lv of LEVELS) { lv.speed = true; if (!lv.rounds) lv.rounds = lv.kind ? [] : [...lv.cases.map((c, i) => ({ name: c.name, only: i })), ...(lv.cases.length > 1 ? [{ name: '這是哪一種？自己辨認', any: true }] : [])]; }

  // 找出現在是哪一種情形：回傳 {c, y, u}
  function find(set, cases, s) {
    const goal = GOALS[set];
    for (const y of set === 'f2l' ? Y : [[]]) { const a = C.apply(s, y); for (const u of U) { const b = C.apply(a, u); for (const c of cases) if (goal(C.apply(b, M(c.alg)))) return { c, y, u }; } }
  }
  // 從目前狀態往下教。認得就教這一課的公式，認不得就退回新手的做法。
  function hint(lv, s) {
    if (finished(lv.set, s)) return [];
    const home = C.turnsTo(s, 'U', C.orient(s, 'U', 'F')[22]).filter(m => m[0] !== 'y');
    if (home.length) return [{ stage: 0, title: '先把黃色中心轉到上面', see: '公式都是黃色朝上做的。', focus: [], parts: [{ label: '整顆翻過來', moves: home }] }];
    if (lv.set === 'corner') {
      const st = L.solve(s).steps; if (st[0]?.stage !== 2) return st;
      const p = st[0].parts; if (!/第 3 次/.test(p.at(-1).label)) return st;
      return [{ ...st[0], see: '停在家的正上方後，白色朝上。用 7 步的公式放進去。', parts: [...p.slice(0, -3), { label: `角塊 7 步 ${F}`, moves: M(F) }] }];
    }
    if (lv.set === 'pll' && aligned(s)) return [{ stage: 7, title: '對齊頂層', see: '頂層已經排好，只差轉到和下面兩層對齊。', focus: [], parts: [{ label: '對齊', moves: aligned(s) }] }];
    const f = find(lv.set, lv.cases, s); if (!f) return L.solve(s).steps;
    const parts = [{ label: '把空位轉到右前方', moves: f.y }, { label: '轉 U 擺好', moves: f.u }, { label: f.c.name ? f.c.alg : `${f.c.id}：${f.c.alg}`, moves: M(f.c.alg) }].filter(p => p.moves.length);
    if (lv.set === 'pll') { const u = aligned(C.apply(s, parts.flatMap(p => p.moves))); if (u.length) parts.push({ label: '對齊頂層', moves: u }); }
    const t = C.apply(s, f.y), slot = lv.set === 'f2l' ? [C.sort('D' + t[22] + t[13]), C.sort(t[22] + t[13])] : []; // 要找的角塊和邊塊
    return [{ stage: 0, title: f.c.name || f.c.id, see: f.c.see || `屬於「${f.c.group}」。`, focus: slot, parts, id: f.c.id }];
  }

  const rand = a => a[Math.floor(Math.random() * a.length)];
  // 起點：這一段完成、後面還沒整理的方塊
  const MIX = { f2l: [L.ALG.cross, L.ALG.sune, L.ALG.corners, L.ALG.edges], cross: [L.ALG.sune, L.ALG.corners, L.ALG.edges], oll: [L.ALG.corners, L.ALG.edges], corners: [L.ALG.edges, 'M2 U M2 U2 M2 U M2'], pll: [] };
  function make(lv, c, front = 'B', shuffle = false) {
    if (lv.set === 'corner') { const { state } = K.make(2, st => st.length === 1 && /第 3 次/.test(st[0].parts.at(-1).label), front); return { state, steps: hint(lv, state).slice(0, 1) }; }
    // 有些公式做完會整顆轉向，所以先選好完成時的拿法，讓開始時剛好是 front 朝前
    const back = C.expand(`(${c.alg})^(-1)`); let s = [...'FRBL'].map(f => C.orient(C.SOLVED, 'U', f)).find(t => C.apply(t, back)[22] === front);
    if (MIX[lv.set].length) for (let i = 0; i < 8; i++) s = C.apply(s, [...M(rand(MIX[lv.set])), ...rand(U)]);
    else s = C.apply(s, shuffle ? rand(U) : []);
    s = C.apply(s, back);
    if (shuffle) s = C.apply(s, rand(U));
    return { state: s, steps: hint({ ...lv, cases: [c] }, s), id: c.id };
  }

  // ── 計時器成績 ── 每筆 {t 毫秒, pen: '' | '+2' | 'DNF'}
  const value = r => r.pen === 'DNF' ? Infinity : r.t + (r.pen === '+2' ? 2000 : 0);
  // 最近 n 次去掉最快和最慢各一次的平均；次數不夠回傳 null
  function average(list, n) {
    if (list.length < n) return null;
    const v = list.slice(-n).map(value).sort((a, b) => a - b).slice(1, -1); return v.reduce((a, b) => a + b, 0) / v.length;
  }
  const show = ms => ms === null || ms === undefined ? '－' : ms === Infinity ? 'DNF' : ms >= 60000 ? `${Math.floor(Math.floor(ms / 10) / 6000)}:${(Math.floor(ms / 10) % 6000 / 100).toFixed(2).padStart(5, '0')}` : (Math.floor(ms / 10) / 100).toFixed(2);
  return { LEVELS, GOALS, finished, hint, make, find, M, value, average, show };
})();
if (typeof module !== 'undefined') module.exports = Speed;
