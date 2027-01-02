// 加速課程：關卡、出題與辨認。辨認的方法是直接試：轉 U 擺好後套用公式，看這一段有沒有完成。
const Speed = (() => {
  const node = typeof module !== 'undefined', C = node ? require('./cube.js') : Cube, L = node ? require('./solver.js') : Lesson, K = node ? require('./course.js') : Course, A = node ? require('./algs.js') : Algs;
  const byId = Object.fromEntries([...A.F2L, ...A.OLL, ...A.PLL].map(c => [c.id, c]));
  const pick = (id, name, see, alg) => ({ ...byId[id], name, see, ...(alg ? { alg } : {}) });
  const moves = new Map(), M = alg => { if (!moves.has(alg)) moves.set(alg, C.expand(alg)); return moves.get(alg); };
  const U = [[], ['U'], ['U2'], ["U'"]], Y = [[], ['y'], ["y'"], ['y2']];
  const std = s => C.orient(s, 'U', 'F');
  // 上層轉一下就全部完成，也算完成
  const aligned = s => { const t = std(s); return U.find(u => C.isSolved(C.apply(t, u))); };
  const GOALS = { corner: s => K.reached(2, s), f2l: s => K.reached(3, s), cross: s => K.reached(4, s), oll: s => K.reached(5, s), corners: s => K.reached(6, s), pll: s => !!aligned(s) };
  const finished = (goal, s) => goal === 'pll' ? C.isSolved(s) : GOALS[goal](s);

  const F = 'R U2 R\' U\' R U R\'';
  const EO = [
    { id: 'eo 1', name: '橫線', see: '擺成左右方向，用原本的上十字。', alg: L.ALG.cross },
    { id: 'eo 2', name: 'L 形', see: '擺在前面和右邊，把 F 換成 f，1 次就變成十字。', alg: "f (R U R' U') f'" },
    { id: 'eo 3', name: '只有一點', see: '把上面兩條接起來做。', alg: "F (R U R' U') F' f (R U R' U') f'" },
  ];
  const CO = [
    pick('OLL 27', '1 個黃角', '黃角擺在左前方時，前面右邊那格是黃色。就是學過的上全面。'), pick('OLL 26', '1 個黃角，反方向', '黃角擺在右後方時，前面左邊那格是黃色。'),
    pick('OLL 21', '沒有黃角，前後兩面各有兩格黃', '左右對稱，前後兩面都是一對黃色。'), pick('OLL 22', '沒有黃角，只有一面有兩格黃', '有兩格黃的那一面擺在左邊。'),
    pick('OLL 23', '2 個相鄰黃角，另兩格黃在同一面', '兩格黃朝前。'), pick('OLL 24', '2 個相鄰黃角，另兩格黃在相對兩面', '兩個黃角擺在右邊。'), pick('OLL 25', '2 個斜對角黃角', '黃角擺在左前和右後，前面右邊那格是黃色。'),
  ];
  const CP = [
    pick('PLL Jb', '有一面的兩角同色', '同色的一面擺在左邊，用學過的上邊角。'),
    pick('PLL Y', '4 面都沒有同色的兩角', '從哪一面開始都可以，1 次就排好 4 個角。'),
  ];
  const EP = [
    pick('PLL Ub', '三個邊塊輪換，上3邊的方向', '完成的一面在後，用學過的上3邊。', L.ALG.edges), pick('PLL Ua', '三個邊塊輪換，另一個方向', '完成的一面在後。以前要做 2 次上3邊，這條 1 次就好。'),
    pick('PLL H', '相對的邊塊互換', '4 面都沒完成，而且每一面中間都是對面的顏色。'), pick('PLL Z', '相鄰的邊塊互換', '4 面都沒完成，中間是隔壁的顏色。'),
  ];
  /* F2L 九宮格：角塊叫 1、邊塊叫 2，由呂仁園整理的 a、c、e、g、h 系列歸納而來。
     位置 1、2 是右前方的槽，3 到 10 從右前角沿上層逆時針編號。第一組做完後都會接到 a1 或 a9。 */
  const flip = m => m[0] === 'U' ? (m[1] === '2' ? m : m === 'U' ? "U'" : 'U') : m[0] === 'R' ? (m[1] === '2' ? 'F2' : m === 'R' ? "F'" : 'F') : (m[1] === '2' ? 'R2' : m === 'F' ? "R'" : 'R');
  const mirror = a => a.split(' ').map(flip).join(' '), twin = id => id.endsWith('m') ? id.slice(0, -1) : id + 'm';
  const SPOT = ['DFR', 'FR', 'URF', 'UR', 'UBR', 'UB', 'ULB', 'UL', 'UFL', 'UF'];
  const ENDS = { a1: ["R U' R'", [9, 10]], a9: ["R U R'", [3, 6]] }; for (const [k, w] of [['a1', [5, 4]], ['a9', [3, 8]]]) ENDS[k + 'm'] = [mirror(ENDS[k][0]), w];
  const STEP = { a1: ['a1'], a6: ['a9', "R U' R'", 'U'], e1: ['a9', "R U2 R'", "U'"], a2: ['a1', "R U R'", 'U2'], a9: ['a9'], a8: ['a1', "R U2 R'", 'U'], a7: ['a1', "R U2 R'", 'U2'], a4: ['a9', "R U' R'", "U'"], a3: ['a1', "R U R'", 'U'],
    c1: ['a1', "R U' R'", 'U2'], e5: ['a9', "R U R'", 'U2'], c2: ['a1', "R U' R'", 'U'], e4: ['a9', "R U R'", "U'"] };
  // 其餘 17 種：[做完變成哪一種, 第一組, 中間怎麼轉]
  const STEP2 = { g1: ['a9', "F' U2 F", 'U2'], g4: ['a7', "F' U2 F", ''], g6: ['a9', "F' U F", 'U2'], g7: ['a9', "F' U2 F", "U'"], g2: ['e1', "R U R'", "U'"], g3: ['a6', "R U R'", 'U2'], g5: ['e4', "R U R'", "U'"],
    h1: ['a1', "F' U F", "U'"], h2: ['a9m', "R U R'", 'U'], h3: ['a9', "F' U' F", "U'"], h4: ['a7', "F' U F", "U'"], h5: ['a3', "F' U F", 'U2'], h6: ['a4', "F' U F", 'U2'] };
  const PARTS = {}, SPOTS = {}; // SPOTS：每一種擺好時 1、2 的位置
  const top = ps => ps.map((p, i) => p > 2 ? `${i + 1} 到 ${p}` : '').filter(Boolean).join('、');
  function pairCase(id, [to, first, turn], end) {
    const parts = first ? [{ label: end ? '第一組' : `第一組：變成 ${to}`, alg: first }] : [];
    if (turn) { const goal = end ? ENDS[to][1] : SPOTS[to]; parts.push({ label: end ? `對位：把 1、2 轉到 ${goal.join('、')}` : `轉 U：擺成 ${to} 的位置，${top(goal)}`, alg: turn, to: goal }); }
    parts.push(...end ? [{ label: '結尾：放進去', alg: ENDS[to][0] }] : PARTS[to].map(p => p.label === '第一組' ? { ...p, label: `接著照 ${to} 做` } : p));
    PARTS[id] = parts;
    const alg = parts.map(p => p.alg).join(' '), s = C.apply(C.orient(C.SOLVED, 'U', 'B'), C.expand(`(${alg})^(-1)`)), W = s[31], front = s[22], right = s[13];
    const at = p => SPOT.findIndex(q => C.pieceAt(s, q) === C.sort(p)) + 1, c = at(W + front + right), e = at(front + right), spot = n => n > 2 ? `在 ${n}` : `在槽裡的位置 ${n}`; SPOTS[id] = [c, e];
    const facing = (n, color) => C.STICKERS[C.cells(SPOT[n - 1]).find(i => s[i] === color)].face, up = (n, set) => set.find(x => facing(n, x) === 'U');
    const cu = c > 1 && up(c, [W, front, right]), eu = e > 2 && up(e, [front, right]), left = eu === right, off = e === 2 && facing(2, front) !== 'F';
    const diff = cu && eu && ((left ? c - e : e - c) + 8) % 8, tone = cu && (cu === W ? '白色' : eu ? (cu === eu ? '同色' : '異色') : cu === front ? '前面同色' : '右面同色');
    const white = c === 1 && { D: '下', F: '前', R: '右' }[facing(1, W)];
    const name = diff ? `${tone}，相差 ${diff}` : `${e === 2 ? (off ? '邊塊裝反' : '邊塊在槽裡') : '角塊在槽裡'}，${c === 1 ? `${e === 2 ? '角塊' : ''}白色朝${white}` : tone === '白色' ? '角塊白色朝上' : `角塊朝上的顏色和${tone.slice(0, 2)}相同`}`;
    return { id, name: `${name}（${id}）`, see: `1 ${spot(c)}，2 ${spot(e)}。${end || !first ? '' : `做完第一組就變成 ${to}。`}`, alg, parts, first: first || '', tone, diff, left };
  }
  const RIGHT = Object.entries(STEP).map(([id, v]) => pairCase(id, v, true));
  const LEFT = Object.keys(STEP).filter(id => id !== 'c1' && id !== 'e5').map(id => { const [to, a, u] = STEP[id]; return pairCase(twin(id), [twin(to), a && mirror(a), u && mirror(u)], true); }); // c1、e5 的鏡像就是彼此
  const other = id => { const [to, a, u] = STEP2[id]; return pairCase(twin(id), [twin(to), mirror(a), u && mirror(u)]); };
  const REST = [...['g1', 'g4', 'g6', 'g7'].flatMap(id => [pairCase(id, STEP2[id]), other(id)]), ...Object.keys(STEP2).slice(4).map(id => pairCase(id, STEP2[id]))];
  const PAIRS = [...RIGHT, ...LEFT, ...REST], col = tone => RIGHT.slice(0, 9).filter(c => c.tone === tone);
  /* 數格子讀 F2L：令 V = R U R'（呂仁園提出），V^n = R U^n R'。九宮格和一塊在槽裡的 13 種，都是 V^n U^b V^±1。
     1 在上層時一律擺到 3，也就是槽的正上方（呂仁園提出），所以 1 永遠在右前方那一直排。接著送一塊去躲：
     朝上是前面或右面的顏色，1 去躲（到 5）；白色朝上或 1 在槽裡，2 去躲（到 4）。做 R 時躲的那塊到後面，U^n 只移動另一塊，所以 n 就是另一塊要走幾格。
     每一列：[家族, 哪一塊在走, 目的地, 中間的 U, 結尾的 V, n 等於 0、1、2、3 各是哪一種]。簡寫 abc：1 = U、2 = U2、3 = U' */
  const sup = n => ['', '', '<sup>2</sup>', '<sup>−1</sup>'][n], TURNS = ['', 'U', 'U2', "U'"], COLUMNS = ['2', '4', '6', '8'];
  const FAMS = ['front', 'right', 'white', 'slot'], READ = [['front', 2, 6, 2, 3, ['a1', 'a2', 'a7', 'c1']], ['right', 2, 8, 1, 1, ['a9', 'a4', 'e5', 'a6']], ['', 1, 5, 1, 3, [, 'a3', 'a8', 'c2']], ['', 1, 9, 3, 1, [, 'e4', 'e1']]].flatMap(([group, who, goal, b, c, ids]) => ids.map((id, n) => {
    // s 是躲的那一塊已經到位的樣子，first 是一開始擺好的樣子
    const still = 3 - who, last = `R ${TURNS[c]} R'`, core = [n && `R ${TURNS[n]} R'`, TURNS[b], last].filter(Boolean).join(' '), s = C.apply(C.orient(C.SOLVED, 'U', 'B'), C.expand(`(${core})^(-1)`)), want = [C.sort(s[31] + s[22] + s[13]), C.sort(s[22] + s[13])];
    const at = (t, k) => SPOT.findIndex(q => C.pieceAt(t, q) === want[k - 1]) + 1, white = t => C.STICKERS[C.cells(SPOT[at(t, 1) - 1]).find(i => t[i] === s[31])].face;
    const from = at(s, who), home = at(s, still), slot = at(s, 1) === 1, fam = group || (slot ? 'slot' : 'white'), pre = slot ? 0 : [3, 9, 7, 5].indexOf(at(s, 1)), first = C.apply(s, TURNS[(4 - pre) % 4]), two = at(first, 2), up = C.apply(s, 'R');
    const path = Array.from({ length: n + 1 }, (_, k) => at(C.apply(up, Array(k).fill('U')), who)), rise = path[0], inside = from < 3, where = `${two}`, side = { U: '朝上', F: '朝前', R: '朝右' }[white(s)];
    const ends = ENDS[c === 3 ? 'a1' : 'a9'][1], turn = TURNS[n ? b : (pre + b) % 4]; // n = 0 時不用躲，兩次 U 合成一次
    const parts = [...n && pre ? [{ label: `送去躲：把 ${still} 轉到 ${home}`, alg: TURNS[pre], to: [home] }] : [],
      ...n ? [{ label: `${still} 躲到後面${rise === from ? '' : `，${who} 從${inside ? '槽裡升' : ` ${from} `}到 ${rise}`}`, alg: 'R' }, { label: `數格子：${who} 走 ${n} 格，${path.join(' → ')}`, alg: TURNS[n], to: [goal], hide: still }, { label: `${still} 回到 ${home}`, alg: "R'", hide: still }] : [],
      ...turn ? [{ label: `對位：把 1、2 轉到 ${ends.join('、')}`, alg: turn, to: ends }] : [], { label: '放進去', alg: last }];
    const color = { front: '前面的顏色', right: '右面的顏色', white: '白色' }[fam], walk = `${rise === from ? '' : `做 R 會${inside ? '升' : ''}到 ${rise}，再`}走 ${n} 格到 ${goal}`;
    const hide = !n ? '位置剛好，不用躲，直接放進去。' : !pre ? `2 去躲，它已經在 4。1 ${walk}。` : `${still} 去躲，轉到 ${home}，${who}${inside ? " 還在槽裡" : ` 跟著到 ${from}`}。接著 ${who} ${walk}。`;
    return { id, fam, n, goal, where, side, rise, home, still, up: who === 1 && white(up) === 'U', alg: parts.map(p => p.alg).join(' '), parts, diff: RIGHT.find(c => c.id === id).diff, code: n ? `${n}${b}${c}` : `${c}`, pre: n && pre ? `U${sup(pre)}` : '', v: [n ? `V${sup(n)}` : '', turn && `U${sup(TURNS.indexOf(turn))}`, `V${sup(c)}`].filter(Boolean).join(' '),
      spots: [at(first, 1), two], hold: slot ? '把 2 轉到 4' : '把 1 轉到 3', name: slot ? `1 在槽裡，白色${side}（${id}）` : `${color}，2 在 ${where}（${id}）`, see: `${slot ? `1 在槽裡，白色${side}。2 在 4。` : `1 在 3，朝上是${color}。2 在 ${where}${two === 2 ? '（槽裡）' : ''}。`}${hide}` };
  }).filter(Boolean)).sort((a, b) => FAMS.indexOf(a.fam) - FAMS.indexOf(b.fam) || (a.fam === 'slot' ? 0 : COLUMNS.indexOf(a.where) - COLUMNS.indexOf(b.where)));
  // ★ 要做 3 次 V 的 7 種，和上面的 13 種合起來，就是邊塊方向正確、只用 R 和 U 的全部 20 種。先做 V^a U^b，就變成 13 種裡的一種（to）
  const STAR = [['front', 'g6', 1, 2, 'c2'], ['right', 'g7', 2, 2, 'a7'], ['white', 'g5', 1, 3, 'e4'], ['white', 'g4', 1, 2, 'e4'], ['slot', 'g2', 1, 3, 'e1'], ['slot', 'g3', 1, 2, 'a6'], ['slot', 'g1', 1, 2, 'a2']].map(([fam, id, a, b, to]) => {
    const next = READ.find(c => c.id === to), times = a === 1 ? 'V' : 'V²', parts = [{ label: `先做 ${times}，換成另一種情形`, alg: `R ${TURNS[a]} R'` }, { label: `變成 ${to} 了：把 ${next.still} 轉到 ${next.home}，送去躲`, alg: TURNS[b], to: [next.home] }, ...next.parts.slice(next.pre ? 1 : 0)];
    const alg = parts.map(p => p.alg).join(' '), s = C.apply(C.orient(C.SOLVED, 'U', 'B'), C.expand(`(${alg})^(-1)`)), at = p => SPOT.findIndex(q => C.pieceAt(s, q) === C.sort(p)) + 1, spots = [at(s[31] + s[22] + s[13]), at(s[22] + s[13])];
    const side = { U: '朝上', F: '朝前', R: '朝右', D: '朝下' }[C.STICKERS[C.cells(SPOT[spots[0] - 1]).find(i => s[i] === s[31])].face], color = { front: '前面的顏色', right: '右面的顏色', white: '白色' }[fam], where = `${spots[1]}`;
    return { id, fam, star: true, to, where, side, alg, parts, diff: spots[0] > 2 && spots[1] > 2 && 7, code: `${a}${b}${next.code}`, pre: `V${sup(a)} U${sup(b)}`, v: next.v, spots, hold: fam === 'slot' ? '把 2 轉到 4' : '把 1 轉到 3',
      name: `★ ${color ? `${color}，2 在 ${where}` : `1 在槽裡，白色${side}，2 在 ${where}`}（${id}）`, see: `${color ? `1 在 3，朝上是${color}` : `1 在槽裡，白色${side}`}。2 在 ${where}${where === '2' ? '（槽裡）' : ''}。先做 ${times}，就變成「${next.name}」，接著照它做。` };
  });
  const F2 = (id, name, see) => pick('F2L ' + id, name, see);
  const LEVELS = [
    { name: '新的代號', kind: 'moves', goal: '看懂小寫字母和 M。',
      text: ['速解公式會多用幾種轉法，目的是少換手。小寫字母表示連中間那層一起轉兩層，例如 r 是右邊兩層一起轉、f 是前面兩層一起轉。', '大寫 M 只轉左右之間的中間那層，方向跟著 L。小寫 u、大寫 D 和 x 也會在完整公式裡出現，到時候看示範就好。'],
      moves: ['r', "r'", 'f', "f'", 'M', "M'", 'M2', 'u', "u'", 'D', "D'", 'x', "x'"],
      // 三軸對稱（呂仁園提出）：[先轉整顆、轉一層、再轉回來, 等於哪一步, 為什麼]
      axis: {
        same: [["x 勾 x'", '壓', 'x 把前面帶到上面'], ["y 壓 y'", '去', 'y 把右面帶到前面'], ["z 去 z'", '勾', 'z 把上面帶到右面']],
        far: [["x 壓 x'", "勾D'", 'x 把下面帶到前面'], ["y 去 y'", "壓B'", 'y 把後面帶到右面'], ["z 勾 z'", "-去'", 'z 把左面帶到上面']] },
      rounds: [{ name: '兩層一起轉', path: "r U R' U'" }, { name: '中間那層', path: "M2 U M'" }] },
    { name: '角塊 7 步', goal: '白色朝上的下層角塊，從 12 步縮短成 7 步。', set: 'corner',
      text: ['新手課程裡，白色朝上時要做 3 次上下互換，一共 12 步。改用這條公式只要 7 步。', '做法是先用 R U2 R\' 把角塊的白色轉到側面，再像平常一樣放進去。它同時也是 F2L 的第 17 號公式，後面的九宮格會再用到。'],
      cases: [{ id: 'corner', name: '白色朝上', see: '角塊停在家的正上方，再做公式。', alg: F }] },
    { name: 'F2L 觀念', goal: '把角塊和邊塊先配成一對，再一起放進去。', set: 'f2l',
      text: ['新手的做法是先放 4 個角塊，再放 4 個邊塊。F2L 把同一個位置的角塊和邊塊先在上層配成一對，一次放好兩塊，前兩層就從 8 次變成 4 次。', '先練最簡單的 4 種，每種都只要 3 步。前兩種的角塊和邊塊已經黏在一起；後兩種還分開，但轉的時候會剛好配對。每一次都把空位放在右前方。'],
      cases: [F2(1, '黏好了，停在前面', '角塊在左前方，白色朝左，用 R 放進去。'), F2(2, '黏好了，停在右面', '上一種的鏡像，用 F 放進去。'), F2(4, '分開，白色朝右', '角塊在空位正上方，邊塊在後面。'), F2(3, '分開，白色朝前', '角塊在空位正上方，邊塊在左面。')] },
    { name: 'F2L 九宮格', goal: '問兩個問題，就知道先做哪一組。', set: 'f2l', pair: true, grid: 'right',
      text: ['先把空位放在右前方，只看要放的兩塊：角塊叫 1，邊塊叫 2。這一關的兩塊都在上層，而且 2 朝上的顏色和前面中心相同。', '第一問，1 朝上的是什麼顏色？和 2 朝上的一樣叫「同色」，不一樣叫「異色」，白色就叫「白色」。第二問，從 1 逆時針數到 2，相差幾格？', '結尾只有兩種：同色相差 1 做 R U\' R\'，異色相差 3 做 R U R\'。其他 7 種都先做格子裡的那一組，就會變成這兩種之一，再轉 U 對好位置放進去。', '做第一組之前要先擺好：同色把 1 擺在 5，白色把 2 擺在 4，異色照小圖擺。'],
      cases: RIGHT.slice(0, 9), rounds: [{ name: '同色的 3 種', from: col('同色') }, { name: '異色的 3 種', from: col('異色') }, { name: '白色朝上的 3 種', from: col('白色') }, { name: '9 種混合，自己辨認', from: RIGHT.slice(0, 9), bare: true }] },
    { name: 'F2L 一塊在槽裡', goal: '同一組做兩次，中間轉 U 對位。', set: 'f2l', pair: true,
      text: ['有時候 1 或 2 已經在右前方的空位裡，只是還沒放對。這 4 種的第一組和結尾完全相同，所以只要決定做哪一組。', '邊塊在槽裡時，看 1 朝上的顏色：和前面同色做 R U\' R\'，和右面同色做 R U R\'。角塊在槽裡時，看白色朝哪裡：朝前做 R U\' R\'，朝右做 R U R\'。'], cases: RIGHT.slice(9) },
    { name: 'F2L 數格子', goal: '前兩關的 13 種情形，數 1 或 2 要走幾格，就能讀出公式。', set: 'f2l', pair: true, triple: true,
      text: ["把 R U R' 叫做 V，做 n 次就是 V<sup>n</sup>。中間的 R' 和 R 會抵消，所以只要轉一次 R，再轉 n 次 U，最後轉回 R'。做 3 次等於反過來做 1 次，也就是 V<sup>−1</sup>。", '<b>1. 擺好。</b>1 在上層，就轉 U 把 1 擺到 3，也就是槽的正上方。1 在槽裡，就把 2 擺到 4。', '<b>2. 送去躲。</b>1 朝上是前面或右面的顏色，1 去躲，轉到 5。1 是白色朝上，或在槽裡，2 去躲，轉到 4。白色的 1 不能躲，因為躲起來的塊，回來時朝上的顏色不會變，但白色要先翻到側面才放得進去。', '<b>3. 數格子。</b>做 R 時，躲的那一塊會到後面，接著轉 U 只會移動另一塊。另一塊要走幾格，n 就是幾，最後轉回 R\'。', '<b>4. 放進去。</b>轉 U 對位，再做一次 V 或 V<sup>−1</sup>。熟了以後，擺好的 U 和送去躲的 U 可以合成一次轉完。', '表裡標 ★ 的 7 格，兩塊會一起躲起來，或擺的方向不對，數不了格子。先做一次 V 或 V<sup>2</sup>，就會變成沒有 ★ 的情形，再照上面的步驟做。', '這一關的 2 在上層時，朝上都是前面的顏色。朝上是右面的顏色時，用下一關的鏡像。'],
      cases: [...READ, ...STAR], rounds: [{ name: '朝上是前面的顏色', from: READ.slice(0, 4) }, { name: '朝上是右面的顏色', from: READ.slice(4, 8) }, { name: '朝上是白色', from: READ.slice(8, 11) }, { name: '1 在槽裡', from: READ.slice(11) }, { name: '13 種混合，自己數格子', from: READ, bare: true }] },
    { name: 'F2L 左右鏡像', goal: '2 朝上的顏色和右面相同時，改用 F\'。', set: 'f2l', pair: true, grid: 'left',
      text: ['這 11 種不用重新背。先看 2 朝上的顏色：和前面中心相同就用 R，和右面中心相同就用 F\'。', '用 F\' 時，把學過的公式左右對調：R 換成 F\'，R\' 換成 F，U 和 U\' 互換，U2 不變。相差的格數改成順時針數。'],
      cases: LEFT, rounds: [{ name: '九宮格的鏡像', from: LEFT.slice(0, 9) }, { name: '角塊在槽裡的鏡像', from: LEFT.slice(9) }, { name: '先決定用 R 還是 F\'', from: [...RIGHT, ...LEFT], bare: true }] },
    { name: 'F2L 其餘 17 種', goal: '先做一組，變成已經學過的情形。', set: 'f2l', pair: true,
      text: ['剩下的情形是兩塊相差 7、卡在槽裡，或邊塊裝反。做完第一組之後，都會變成前面學過的其中一種，接著照學過的做就好。', '忘記第一組也沒關係。有一塊卡在槽裡時，先做一組 R U R\' 把它帶到上層，再重新判斷，只是可能多幾步。學完這一關，41 種 F2L 就全部會了。'],
      cases: REST, rounds: [{ name: '邊塊方向正確的 11 種', from: REST.slice(0, 11) }, { name: '邊塊裝反的 6 種', from: REST.slice(11) }, { name: '41 種全部混合', from: PAIRS, bare: true }] },
    { name: 'OLL 第一段：十字', goal: '最多 1 條公式就做出黃色十字。', set: 'cross', view: 'top',
      text: ['新手的上十字最多要做 3 次。多學一條把 F 換成 f 的版本，L 形就只要 1 次，一點也能一口氣做完。'], cases: EO },
    { name: 'OLL 第二段：黃色上面', goal: '十字完成後，7 種情形各用 1 條公式讓上面全黃。', set: 'oll', view: 'top',
      text: ['新手用同一條上全面重複做，最多 3 次。這裡改成先看圖形，再用對應的公式，做 1 次就好。', '先學前兩種，因為第一種你已經會了，第二種只是反方向。其他五種每天加一條就好。'], cases: CO },
    { name: 'PLL 第一段：角塊', goal: '1 條公式排好 4 個角塊。', set: 'corners', view: 'side',
      text: ['有同色的一對角時，用學過的上邊角。4 面都沒有時，以前要做兩次，現在用 Y 這條 1 次完成。'], cases: CP },
    { name: 'PLL 第二段：邊塊', goal: '1 條公式排好最後 4 個邊塊，六面完成。', set: 'pll', view: 'side',
      text: ['角塊都排好之後，邊塊只剩 4 種情形。先找有沒有完成的一面，有的話擺到後面，再看另外三個邊塊往哪個方向換。', '4 面都沒完成時，看側面中間那格是對面的顏色還是隔壁的顏色。學完這一關，上層最多只要 4 條公式。'], cases: EP },
    { name: '完整 F2L', kind: 'lib', goal: '41 種標準情形。', set: 'f2l', view: 'iso', text: ['看懂比背熟重要。先用自己的方法解，再對照公式，看它省了哪幾步。'], cases: A.F2L },
    { name: '完整 OLL', kind: 'lib', goal: '57 種情形，每種 1 條公式就讓上面全黃。', set: 'oll', view: 'top', text: ['先把兩段式用熟，再從公式短的開始，例如 T 形、P 形和 C 形。'], cases: A.OLL },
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
    if (lv.set === 'pll' && aligned(s)) return [{ stage: 7, title: '對齊上層', see: '上層已經排好，只差轉到和下面兩層對齊。', focus: [C.sort('U' + s[22])], parts: [{ label: '對齊', moves: aligned(s) }] }];
    const f = lv.triple && find(lv.set, lv.cases, s) || find(lv.set, lv.pair ? [...lv.cases, ...PAIRS] : lv.cases, s); if (!f) return L.solve(s).steps;
    const parts = [{ label: '把空位轉到右前方', moves: f.y }, { label: f.c.hold ? `轉 U 擺好：${f.c.hold}` : f.c.parts ? `轉 U 擺好：${top(SPOTS[f.c.id])}` : '轉 U 擺好', moves: f.u, to: f.c.spots || SPOTS[f.c.id] }, ...f.c.parts ? f.c.parts.map(p => ({ label: p.label, moves: M(p.alg), to: p.to, hide: p.hide })) : [{ label: f.c.name ? f.c.alg : `${f.c.id}：${f.c.alg}`, moves: M(f.c.alg) }]].filter(p => p.moves.length);
    if (lv.set === 'pll') { const u = aligned(C.apply(s, parts.flatMap(p => p.moves))); if (u.length) parts.push({ label: '對齊上層', moves: u }); }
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

  /* ── 完整解法 ── 「跟著還原」用。下層十字和新手解法相同，之後改用這門課的方法。
     full 為 false：OLL、PLL 各分兩段；true：直接用公式庫，各做 1 條。 */
  const CROSS = L.STAGES.slice(0, 2), FL = { name: 'F2L', goal: '把角塊和邊塊配成一對，一次放好兩塊，前兩層一起完成。' };
  const PLANS = {
    fast: [...CROSS, FL, { name: 'OLL 十字', goal: '讓上面出現黃色十字。' }, { name: 'OLL 上面', goal: '讓上面 9 格全部變成黃色。' }, { name: 'PLL 角塊', goal: '排好上層的 4 個角塊。' }, { name: 'PLL 邊塊', goal: '排好最後 4 個邊塊，完成！' }],
    full: [...CROSS, FL, { name: 'OLL', goal: '用 1 條公式讓上面全黃。' }, { name: 'PLL', goal: '用 1 條公式排好上層，完成！' }],
  };
  // 要放進右前方的角塊和邊塊現在在哪裡、朝哪裡。用位置當鑰匙，直接查出是 41 種的哪一種、先轉幾下 U
  const pairKey = s => {
    const f = s[22], r = s[13], corner = C.sort(s[31] + f + r), edge = C.sort(f + r), out = [];
    for (const [list, want, colors] of [[C.CORNERS, corner, [s[31], f]], [C.EDGES, edge, [f]]]) { const cells = C.cells(list.find(p => C.pieceAt(s, p) === want)); out.push(...colors.map(c => cells.find(i => s[i] === c))); }
    return out.join();
  };
  const LOOKUP = new Map();
  for (const u of U) for (const c of PAIRS) { const k = pairKey(C.apply(C.apply(C.orient(C.SOLVED, 'U', 'B'), C.expand(`(${c.alg})^(-1)`)), u.map(C.invert))); if (!LOOKUP.has(k)) LOOKUP.set(k, { c, u }); }
  // 27 種組合各造成、解開哪一種情形；'' 表示前兩層沒有變
  const TRIPLES = [1, 2, 3].flatMap(a => [1, 2, 3].flatMap(b => [1, 2, 3].map(c => {
    const alg = `R ${U[a]} R' ${U[b]} R ${U[c]} R'`, start = C.orient(C.SOLVED, 'U', 'B'), of = t => LOOKUP.get(pairKey(C.apply(start, C.expand(t))))?.c.id || '';
    return { code: `${a}${b}${c}`, alg, makes: of(alg), solves: of(`(${alg})^(-1)`), back: `${4 - c}${4 - b}${4 - a}`, same: a === 1 && b > 1 ? `2${b - 1}${c}` : a === 2 && b < 3 ? `1${b + 1}${c}` : '' };
  })));
  const slotDone = s => s[29] === s[31] && ['DFR', 'FR'].every(p => [...p].every(f => s[C.POS[p][f]] === s[C.FACES.indexOf(f) * 9 + 4]));
  const GROUPS = ["R U R'", "R U' R'", "R U2 R'", "F' U' F", "F' U F", "F' U2 F"];
  const TURN = [[], ['y'], ["y'"], ['y2']], cost = (...lists) => lists.reduce((n, l) => n + l.length, 0);
  // 四個槽裡挑步數最少的一組來做；都做不了，表示有塊卡在別的槽，先取出來
  function nextPair(s, deep = true) {
    let best = null; const open = TURN.map(y => ({ y, t: C.apply(s, y) })).filter(o => !slotDone(o.t));
    const look = (t, pre, out) => { for (const o of out ? TURN.map(y => ({ y, t: C.apply(t, y) })) : open) { if (slotDone(o.t)) continue; const hit = LOOKUP.get(pairKey(o.t)); if (!hit) continue; const n = pre + cost(o.y, hit.u, M(hit.c.alg)); if (!best || n < best.n) best = { n, ...hit, y: o.y, t: o.t, out }; } };
    look(s, 0, null);
    if (!best) for (const o of open) for (const u of U) for (const g of GROUPS) look(C.apply(C.apply(o.t, u), M(g)), cost(o.y, u) + 3, { y: o.y, u, g });
    // 很少見：兩塊分別卡在兩個槽裡，取出一次還不夠。先取出一塊，再重新找
    if (!best && deep) for (const o of open) for (const u of U) for (const g of GROUPS) { const b = nextPair(C.apply(C.apply(o.t, u), M(g)), false); if (b && (!best || b.n < best.n)) best = { ...b, first: { y: o.y, u, g } }; }
    return best;
  }
  function solve(start, full = false) {
    let s = start.slice(); const steps = [], plan = full ? PLANS.full : PLANS.fast;
    const add = (stage, title, see, focus, parts) => { parts = parts.filter(p => p.moves.length); for (const p of parts) s = C.apply(s, p.moves); if (parts.length) steps.push({ stage, title, see, focus, parts }); };
    const upright = stage => { const m = C.turnsTo(s, 'U', C.orient(s, 'U', 'F')[22]).filter(x => x[0] !== 'y'); if (m.length) add(stage, '把黃色中心轉回上面', '剛才的公式會讓整顆方塊換方向，先轉回黃色朝上。', [], [{ label: '整顆翻過來', moves: m }]); };
    if (C.isSolved(s)) return { steps, end: s };
    for (const st of L.solve(s).steps) { if (st.stage > 1) break; steps.push(st); for (const p of st.parts) s = C.apply(s, p.moves); }
    while (!K.reached(3, s)) {
      const b = nextPair(s), f = b.t[22], r = b.t[13], corner = C.sort(b.t[31] + f + r), edge = C.sort(f + r), who = `1 是${C.zh(b.t[31] + f + r)}角塊，2 是${C.zh(f + r)}邊塊。`;
      const takeOut = o => add(2, `先取出${C.zh(f + r)}這一組`, `${who}有一塊卡在別的槽裡，先做一組把它帶到上層。`, [corner, edge], [{ label: '把卡住的槽轉到右前方', moves: o.y }, { label: '先轉 U', moves: o.u }, { label: '帶到上層', moves: M(o.g) }]);
      if (b.first) { takeOut(b.first); continue; }
      if (b.out) takeOut(b.out);
      add(2, `${C.zh(f + r)}這一組：${b.c.name}`, `${who}${b.u.length ? '擺好後 ' : ''}${b.c.see}`, [corner, edge], [{ label: '把空位轉到右前方', moves: b.y }, { label: `轉 U 擺好：${top(SPOTS[b.c.id])}`, moves: b.u, to: SPOTS[b.c.id] }, ...b.c.parts.map(p => ({ label: p.label, moves: M(p.alg), to: p.to }))]);
    }
    const look = (stage, set, cases) => {
      if (GOALS[set](s)) return; const f = find(set, cases, s), c = f.c;
      add(stage, c.name || c.id, c.see || `在公式庫的「${c.group}」。`, [], [{ label: '轉 U 擺好', moves: f.u }, { label: c.alg, moves: M(c.alg) }]); upright(stage);
    };
    if (full) { look(3, 'oll', A.OLL); look(4, 'pll', A.PLL); } else { look(3, 'cross', EO); look(4, 'oll', CO); look(5, 'corners', CP); look(6, 'pll', EP); }
    add(plan.length - 1, '對齊上層', '上層已經排好，只差轉到和下面兩層對齊。', [C.sort('U' + s[22])], [{ label: '對齊', moves: C.isSolved(s) ? [] : aligned(s) }]);
    return { steps, end: s };
  }

  // ── 計時器成績 ── 每筆 {t 毫秒, pen: '' | '+2' | 'DNF'}
  const value = r => r.pen === 'DNF' ? Infinity : r.t + (r.pen === '+2' ? 2000 : 0);
  // 最近 n 次去掉最快和最慢各一次的平均；次數不夠回傳 null
  function average(list, n) {
    if (list.length < n) return null;
    const v = list.slice(-n).map(value).sort((a, b) => a - b).slice(1, -1); return v.reduce((a, b) => a + b, 0) / v.length;
  }
  const show = ms => ms === null || ms === undefined ? '－' : ms === Infinity ? 'DNF' : ms >= 60000 ? `${Math.floor(Math.floor(ms / 10) / 6000)}:${(Math.floor(ms / 10) % 6000 / 100).toFixed(2).padStart(5, '0')}` : (Math.floor(ms / 10) / 100).toFixed(2);
  return { LEVELS, PAIRS, TRIPLES, PLANS, solve, GOALS, finished, hint, make, find, M, value, average, show };
})();
if (typeof module !== 'undefined') module.exports = Speed;
