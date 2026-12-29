// 新手課程的關卡資料與出題。每一題都由程式隨機產生，並用教學解法確認題型正確。
const Course = (() => {
  const node = typeof module !== 'undefined', C = node ? require('./cube.js') : Cube, L = node ? require('./solver.js') : Lesson, A = L.ALG;
  const std = s => C.orient(s, 'U', 'F'); // 換成固定拿法再判斷，使用者整顆轉過也不影響
  const own = (s, list) => list.every(i => s[i] === s[Math.floor(i / 9) * 9 + 4]);
  const TESTS = [ // 每段完成時必須成立的條件
    s => [1, 3, 5, 7].every(i => s[i] === 'D'),
    s => own(s, [28, 30, 32, 34, 16, 25, 43, 52]),
    s => own(s, [27, 28, 29, 30, 32, 33, 34, 35, 15, 16, 17, 24, 25, 26, 42, 43, 44, 51, 52, 53]),
    s => TESTS[2](s) && own(s, [12, 14, 21, 23, 39, 41, 48, 50]),
    s => TESTS[3](s) && own(s, [1, 3, 5, 7]),
    s => TESTS[3](s) && own(s, [0, 1, 2, 3, 5, 6, 7, 8]),
    s => TESTS[5](s) && [1, 2, 4, 5].every(f => s[f * 9] === s[f * 9 + 2]),
    C.isSolved,
  ];
  const reached = (stage, s) => TESTS[stage](std(s));

  // 題型：steps 是這一段的教學步驟，回傳是否符合
  const last = st => st[st.length - 1];
  const one = re => st => st.length === 1 && re.test(st[0].title);        // 只差一小步，且標題符合
  const end = re => st => st.length === 1 && re.test(last(st[0].parts).label); // 只差一小步，且公式符合
  const first = re => st => re.test(st[0].title);
  const reversed = st => /先取出/.test(st[0].title) && /裝反/.test(st[0].see); // 中層邊塊：位置對，顏色反了
  const LEVELS = [
    { name: '認識方塊', kind: 'parts', goal: '分得出中心塊、邊塊和角塊。',
      text: ['方塊看起來有 54 格，其實是 26 個小塊。轉動時，小塊會整塊移動，所以還原是把「塊」送回家，不是一格一格湊顏色。', '中心塊不會換位置，它決定那一面是什麼顏色。黃色對面永遠是白色，紅色對面是橘色，藍色對面是綠色。'],
      parts: [['中心塊', '1 個顏色，共 6 個。它們的相對位置永遠不變。'], ['邊塊', '2 個顏色，共 12 個。夾在兩個中心塊之間。'], ['角塊', '3 個顏色，共 8 個。在方塊的 8 個角上。']],
      rounds: [{ name: '找中心塊', find: 1 }, { name: '找邊塊', find: 2 }, { name: '找角塊', find: 3 }] },
    { name: '轉法代號', kind: 'moves', goal: '看到代號就知道怎麼轉。',
      text: ['每個字母代表一層：R 是右面，L 是左面，U 是上層，F 是前面。這門課只會轉這四層。', "只有字母，表示面對那一面順時針轉 90 度；加一撇（像 R'）是逆時針；加 2（像 F2）是轉半圈。y 是整顆方塊一起水平轉，不改變打亂的狀態。"],
      moves: ['R', "R'", 'L', "L'", 'U', "U'", 'F', "F'", 'F2', 'y', "y'"],
      rounds: [{ name: '轉三下', path: "R U F'" }, { name: '加上左面和半圈', path: "L' U2 L F2" }, { name: '最常用的四步', path: A.corner }] },
    { name: '小花', stage: 0, picture: '中間是黃色中心，四周是 4 片白色花瓣。灰色的格子先不用管。', goal: L.STAGES[0].goal,
      text: ['先不管側面顏色，只要讓 4 個白色邊塊圍著黃色中心，看起來像一朵花。這一關沒有公式，可以自己試著轉。', '升上去之前，先看上方是不是已經有花瓣。有的話先轉 U，把空位轉過來，才不會把它擠掉。'],
      cases: [{ name: '在中層', see: '轉 R 或 F\'，一下就升到上面。', test: one(/中層/) }, { name: '在下層，白色朝下', see: '轉到正前方，F2 翻上去。', test: one(/在下層/) }, { name: '方向相反，白色朝側面', see: '先轉 F 讓它到中層，再用 R 升上去。', test: one(/方向相反/) }],
      rounds: [{ name: '只差一片花瓣', test: st => st.length === 1 }, { name: '從打亂的方塊做出小花', test: st => st.length > 2 }] },
    { name: '白色十字', stage: 1, picture: '下面有白色十字，每一臂的側面也接上同色的中心。', goal: L.STAGES[1].goal,
      text: ['每片花瓣的側面還有一個顏色。先轉 U，讓這個顏色和同色的中心對齊，再把那一面轉半圈，花瓣就會翻到下面。', '一定要先對準再翻。只看到下面有白色十字還不夠，側面的顏色也要接上中心。'],
      cases: [{ name: '對準，再翻下去', see: '轉 U 對準中心，轉 y 讓它朝向自己，再轉 F2。', test: st => st.length === 1 && st[0].parts.length > 1 }],
      rounds: [{ name: '只差一片花瓣', test: st => st.length === 1 }, { name: '翻下 4 片花瓣', test: st => st.length === 4 }] },
    { name: '下層角塊', stage: 2, picture: '下面全白，側面最下面一排的顏色也和中心相同。', goal: L.STAGES[2].goal,
      text: ['在上層找一個有白色的角塊，看它另外兩個顏色，它的家就在這兩個顏色的中心之間。把家轉到右前方，再把角塊停在家的正上方。', `接著做「上下互換」${A.corner}，它會讓右前方上下兩個角塊交換。停好時白色朝哪一面，決定要做幾次。`],
      cases: [{ name: '白色朝右', see: '做 1 次。', alg: A.corner, test: end(/換 R/) }, { name: '白色朝前', see: `倒著做 1 次，也就是 ${A.cornerBack}。`, alg: "(R U R' U')^(-1)", test: end(/倒著/) }, { name: '白色朝上', see: '做 3 次。', alg: "(R U R' U')^3", test: end(/第 3 次/) }, { name: '卡在下層', see: '上層沒有白色角塊時，先做 1 次把它換上來。', alg: A.corner, test: first(/先取出/) }],
      rounds: [{ name: '白色朝右', test: end(/換 R/) }, { name: '白色朝前', test: end(/倒著/) }, { name: '白色朝上', test: end(/第 3 次/) }, { name: '完成整個第一層', test: st => st.length > 3 }] },
    { name: '中層邊塊', stage: 3, picture: '下面兩層都完成了，只剩上層。', goal: L.STAGES[3].goal,
      text: ['在上層找一個沒有黃色的邊塊。它有兩個顏色，家就在這兩個顏色的中心之間。先用 y 把家轉到右前方。', '接著看邊塊「朝上的顏色」：和右面中心同色就右插，和前面中心同色就左插。轉 U 把它擺到前面(10)或右面(4)，側面的顏色也會剛好對準同色中心，再做公式。'],
      insert: true,
      cases: [{ name: '上面是右面的顏色：右插', see: '擺到前面(10)，從前面往右放進去。', alg: A.right, test: end(/^右插/) }, { name: '上面是前面的顏色：左插', see: '擺到右面(4)，從右面往左放進去。', alg: A.left, test: end(/^左插/) }, { name: '卡在中層', see: '上層的邊塊都有黃色時，先做一次右插把它換出來。', alg: A.right, test: st => first(/先取出/)(st) && !reversed(st) }, { name: '已經在家，但裝反了', see: '先帶到上層，轉半圈再放回去，就會翻正。', alg: '右插 U2 右插', test: st => st.length === 2 && reversed(st) }],
      rounds: [{ name: '右插', test: end(/^右插/) }, { name: '左插', test: end(/^左插/) }, { name: '完成整個第二層', test: st => st.length > 2 }] },
    { name: '黃色十字', stage: 4, picture: '上面出現黃色十字，角塊還沒排好沒關係。', key: 'cross', goal: L.STAGES[4].goal, view: 'top',
      text: ['只看上面的 4 個邊塊，角塊先不管。黃色會排成一點、L 形、橫線或十字，其中只有前三種需要做公式。', '一條公式就夠：橫線做 1 次，L 形做 2 次，一點做 3 次。每次做完都重新看一次圖形再擺好。'],
      cases: [{ name: '橫線', see: '擺成左右方向。', test: first(/橫線/) }, { name: 'L 形', see: '擺在後面和左邊，像時鐘的 9 點。', test: first(/L 形/) }, { name: '只有一點', see: '從哪一面開始都可以。', test: first(/一個黃點/) }],
      rounds: [{ name: '橫線', test: first(/橫線/) }, { name: 'L 形', test: first(/L 形/) }, { name: '只有一點', test: first(/一個黃點/) }] },
    { name: '黃色上面', stage: 5, picture: '上面 9 格全黃，上層的側面先不用管。', key: 'sune', goal: L.STAGES[5].goal, view: 'top',
      text: ['數一數上面有幾個黃色的角。1 個像一條魚，把魚頭擺在左前方；其他情形看左前方角塊的側面，黃色要朝左或朝前。', '做完再數一次、重新擺好，最多做 3 次，上面就會全黃。'],
      cases: [{ name: '1 個黃角，像魚', see: '魚頭擺左前方。', test: first(/一條魚/) }, { name: '沒有黃角', see: '轉 U，讓左前方角塊的黃色朝左。', test: first(/都還沒朝上/) }, { name: '2 個黃角', see: '轉 U，讓左前方角塊的黃色朝前。', test: first(/2 個角/) }],
      rounds: [{ name: '像一條魚', test: first(/一條魚/) }, { name: '沒有黃角', test: first(/都還沒朝上/) }, { name: '2 個黃角', test: first(/2 個角/) }] },
    { name: '上層角邊(J-Perm)', stage: 6, picture: '每一面左右兩個角同色，中間的邊塊先不用管。上層也可能要再轉一下，才會和下面對齊。', key: 'corners', goal: L.STAGES[6].goal, view: 'side',
      text: ['上面全黃以後改看側面。找左右兩個角同色的那一面，把它擺到左邊，再做公式。', '4 面都沒有同色的一對角時，從哪一面開始都可以，先做 1 次就會出現。做完後，每一面的兩個角都會同色。'],
      cases: [{ name: '有同色的一對角', see: '擺到左邊，做 1 次。', test: st => st.length === 1 }, { name: '4 面都沒有', see: '先做 1 次，再找同色的一對角。', test: first(/都沒有/) }],
      rounds: [{ name: '有同色的一對角', test: st => st.length === 1 }, { name: '4 面都沒有', test: first(/都沒有/) }] },
    { name: '上層邊塊', stage: 7, picture: '六面都完成。', key: 'edges', goal: L.STAGES[7].goal, view: 'side',
      text: ['找上層 3 格已經同色的那一面，把它擺到後面，再做公式。後面不動，其他三個邊塊會輪流換位置，最多做 2 次。', '上層排好以後，記得轉 U 和下面兩層對齊，六面就完成了。'],
      cases: [{ name: '有一面完成', see: '擺到後面，做 1 次或 2 次。', test: first(/已經完成/) }, { name: '4 面都還沒完成', see: '先做 1 次，就會有一面完成。', test: first(/都還沒完成/) }],
      rounds: [{ name: '有一面完成', test: first(/已經完成/) }, { name: '4 面都還沒完成', test: first(/都還沒完成/) }] },
    // 總複習：test 是示範用的單純情形；練習用 quiz，各種情形都會出。show 只是分段的寫法，和 alg 是同一條
    { name: '總複習', kind: 'review', goal: '把 7 條公式背起來，看到情形就知道該做哪一條。', rounds: [],
      text: ['小花和白色十字靠觀察，沒有公式。從下層角塊開始，全部只用這 7 條。', '真正要背的只有 5 條：左插是右插的兩組對調，上十字是「上下互換」前後各加一步，都不必另外背。', '每條都附左手版，寫成 -(名稱)，就是整條公式照鏡子。情形和擺法也左右對調，不必另外背，看哪一手順就用哪一手。'],
      cases: [
        { id: '上下互換', left: '-(去勾回 -勾)', chant: '去勾回 -勾', stage: 2, alg: A.corner, see: '白色角塊停在右前方空位的正上方。', use: [['白色朝右', '做 1 次'], ['白色朝前', `倒著做：${A.cornerBack}`], ['白色朝上', '做 3 次']], tip: "先 R U，再 R' U'：後兩步就是前兩步各加一撇。", test: end(/換 R/), quiz: st => st.length === 1 },
        { id: '右插', left: '-(勾去勾回 y -(勾去勾回 y))', chant: '勾去勾回 y -(勾去勾回 y)', stage: 3, alg: A.right, see: '沒有黃色的邊塊，朝上的顏色和右面相同。', use: [['擺到前面(10)', '做 1 次']], tip: "分成右組 U R U R' 和左組 U' F' U' F。左組就是把右組的 R 換成 F，每一步方向都相反。", test: end(/^右插/) },
        { id: '左插', left: '-(y -(勾去勾回 y) +(勾去勾回))', chant: 'y -(勾去勾回 y) +(勾去勾回)', stage: 3, alg: A.left, see: '沒有黃色的邊塊，朝上的顏色和前面相同。', use: [['擺到右面(4)', '做 1 次']], tip: '右插的兩組對調：先左組，再右組。', test: end(/^左插/) },
        { id: '上十字', left: '-(壓 去勾回 -(勾壓))', chant: '壓 去勾回 -(勾壓)', stage: 4, alg: A.cross, see: '下面兩層完成，上面還沒有黃色十字。', use: [['橫線擺左右', '做 1 次'], ['L 形擺在後面和左面', '做 2 次'], ['只有一點', '做 3 次']], tip: "中間就是「上下互換」，前面加 F，最後用 F' 轉回來。", test: st => st.length === 1, quiz: () => true, view: 'top' },
        { id: '上全面', left: '-(去勾回 勾 去勾勾回)', chant: '去勾回 勾 去勾勾回', stage: 5, alg: A.sune, show: "(R U) (R' U R U2 R')", see: '黃色十字完成，角塊的黃色還沒全部朝上。', use: [['1 個黃角', '魚頭擺左前方'], ['沒有黃角', '左前角的黃色朝左'], ['2 個黃角', '左前角的黃色朝前']], tip: "R 和 R' 輪流，中間都是 U，只有最後一個是 U2。", test: st => st.length === 1, quiz: () => true, view: 'top' },
        { id: '上邊角', left: '-(-去 +(勾去) -(勾回) +(勾勾回勾去勾勾回))', chant: '-去 +(勾去) -(勾回) +(勾勾回勾去勾勾回)', stage: 6, alg: A.corners, show: "(L' U R U' L U2) (R' U R U2 R')", see: '上面全黃，角塊還沒回到正確位置。', use: [['有同色的一對角', '擺到左面，做 1 次'], ['4 面都沒有', '先做 1 次再找']], tip: "後五步 R' U R U2 R' 和「上全面」的後五步完全相同，只要另外背前六步。", test: st => st.length === 1, quiz: () => true, view: 'side' },
        { id: '上3邊', left: '-(去 (去勾)^2 (+回 -勾)^2 +(回勾回))', chant: '去 (去勾)^2 (+回 -勾)^2 +(回勾回)', stage: 7, alg: A.edges, see: '角塊都對了，只剩上層的邊塊。', use: [['有一面完成', '擺到後面，做 1 或 2 次'], ['4 面都沒完成', '先做 1 次再找']], tip: "只轉 R 和 U：先 R，接著 R U 兩次、R' U' 兩次，最後 R' U R'。", pick: '有一面完成時，選對手就只要做 1 次。看前面中間那一格：和左面兩個角同色，用原本的；和右面兩個角同色，用左手版。', test: st => st.filter(x => /已經完成/.test(x.title)).length === 1 && first(/已經完成/)(st), quiz: st => st[0].title !== '對齊上層', view: 'side' },
      ] },
    { name: '自己還原', kind: 'final', stage: 7, goal: '從打亂的方塊開始，不看提示，自己還原一次。',
      text: ['把前面 8 個步驟接起來做一次：小花、白色十字、下層角塊、中層邊塊、黃色十字、黃色上面、上層角邊、上層邊塊。', '忘記時可以看提示。做完後再挑戰一次不看提示的，就算真正學會了。最後拿你手上的方塊，照同樣的順序做一次。'],
      rounds: [{ name: '完整還原', full: true }] },
  ];

  // 從任何狀態往下教；小花這一關要做出完整的花
  const hint = (stage, state) => L.solve(state, stage === 0).steps;

  // 產生一題：打亂 → 走到這一段 → 換回固定拿法 → 確認題型
  function make(stage, test, front = 'B') {
    for (let n = 0; n < 5000; n++) {
      const start = C.apply(C.orient(C.SOLVED, 'U', front), C.scramble()); let s = start;
      for (const st of L.solve(start).steps) {
        if (st.stage > stage) break;
        if (st.stage === stage) {
          const state = C.orient(s, 'U', front), all = hint(stage, state), steps = all.filter(x => x.stage === stage);
          if (steps.length && all[0].stage === stage && test(steps)) return { state, steps };
        }
        for (const p of st.parts) s = C.apply(s, p.moves);
      }
    }
    throw new Error('出題失敗');
  }
  const scrambled = front => C.apply(C.orient(C.SOLVED, 'U', front), C.scramble());

  // 目前狀態在一串轉法的哪裡：回傳已完成的步數；半圈可以分兩下轉；不在路上回傳 -1
  function along(start, moves, now) {
    const key = now.join(''); let s = start;
    for (let i = 0; i <= moves.length; i++) {
      if (s.join('') === key) return { at: i };
      const m = moves[i]; if (!m) break;
      if (m[1] === '2') for (const q of [m[0], m[0] + "'"]) if (C.apply(s, [q]).join('') === key) return { at: i, half: q };
      s = C.apply(s, [m]);
    }
    return { at: -1 };
  }
  /* ── 左手版 ── 左右鏡像：貼紙左右對調，左右兩面的顏色也互換，所以仍是一顆正常的方塊 */
  const SIDE = { R: 'L', L: 'R' }, AT = new Map(C.STICKERS.map((s, i) => [s.pos.join() + s.face, i])), OPP = C.STICKERS.map(s => AT.get([-s.pos[0] || 0, s.pos[1], s.pos[2]].join() + (SIDE[s.face] || s.face)));
  const swapper = s => c => c === s[13] ? s[40] : c === s[40] ? s[13] : c;
  const reflect = s => OPP.map(i => swapper(s)(s[i]));
  // 說明文字跟著鏡像：公式、左右、顏色、位置號碼都換；公式名稱寫成 -(名稱)
  const NAMES = /上下互換|右插|左插|上十字|上全面|上邊角|上3邊/;
  const reword = (text, s) => { const [a, b] = s ? [C.ZH[s[13]], C.ZH[s[40]]] : [];
    return text.split(new RegExp(`(${NAMES.source}|左右|L 形)`)).map((part, i) => i % 2 ? (NAMES.test(part) ? `-(${part})` : part)
      : part.replace(/\b([URFLy])(['2]?)(?!\w)/g, m => C.mirror(m)).replace(/[左右]/g, c => c === '左' ? '右' : '左').replace(/\(4\)/g, '(8)').replace('9 點', '3 點').replace(/[黃橘綠白紅藍]/g, c => c === a ? b : c === b ? a : c)).join(''); };
  const lefty = ({ state, steps }) => { const swap = swapper(state);
    return { state: reflect(state), steps: steps.map(st => ({ ...st, title: reword(st.title, state), see: reword(st.see, state), focus: st.focus.map(p => C.sort([...p].map(swap).join(''))), ...(st.aim ? { aim: st.aim.map(i => OPP[i]) } : {}), parts: st.parts.map(p => ({ ...p, label: reword(p.label, state), moves: p.moves.map(C.mirror), ...(p.to ? { to: p.to.map(n => ({ 4: 8, 8: 4 })[n] || n) } : {}) })) })) }; };
  const same = (a, b) => std(a).join('') === std(b).join('');
  return { LEVELS, make, hint, scrambled, reached, along, same, reflect, lefty, reword };
})();
if (typeof module !== 'undefined') module.exports = Course;
