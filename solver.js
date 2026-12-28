// 層先法「教學」解法：每一步都照初學者學得會的規則走，不追求最短。
// 為了讓初學者好轉，全程只轉 R、U、F、L 四層，不轉 B 和 D；其餘只有整顆轉動。
// 段落順序與 cube-solver 的 lbl.yaml 相同，只把下層十字拆成「小花」和「白色十字」。
const Lesson = (() => {
  const C = typeof module !== 'undefined' ? require('./cube.js') : Cube;
  const ALG = {
    corner: "R U R' U'",
    cornerBack: "U R U' R'", // corner 倒著做；corner 的 order 是 6，所以等於連做 5 次
    // 中層兩個公式前後兩半對調，都是放進「右前方」：right 的邊塊在前面，left 的邊塊在右面
    right: "(U R U R') (U' F' U' F)",
    left: "(U' F' U' F) (U R U R')",
    cross: "F (R U R' U') F'",
    sune: "R U R' U R U2 R'",
    corners: "L' U R U' L U2 R' U R U2 R'", // J perm：互換右側兩個角塊，和前、右兩個邊塊
    edges: "R (R U)^2 (R' U')^2 R' U R'", // U perm：後面不動，其他三個邊塊輪換
  };
  // 呂仁園替公式取的名字，「照公式轉」也能直接用
  const NAME = { cross: '上十字', sune: '上全面', corners: '上邊角', edges: '上3邊' };
  const named = k => `${NAME[k]} = ${ALG[k]}`;
  const STAGES = [
    { name: '小花', goal: '讓 4 個白色邊塊圍在黃色中心旁邊，白色朝上。' },
    { name: '白色十字', goal: '把花瓣一片片翻到下層，下面出現白色十字，側面顏色也對上。' },
    { name: '下層角塊', goal: '放好 4 個白色角塊，完成第一層。' },
    { name: '中層邊塊', goal: '放好 4 個沒有黃色的邊塊，完成第二層。' },
    { name: '黃色十字', goal: '讓上面出現黃色十字，側面先不管。' },
    { name: '黃色上面', goal: '讓上面 9 格全部變成黃色。' },
    { name: '上層角邊(J-Perm)', goal: '用 J-Perm 讓上層 4 個角塊回到正確位置，邊塊也會跟著換，下一段再整理。' },
    { name: '上層邊塊', goal: '讓最後 4 個邊塊回到正確位置，完成！' },
  ];
  const SIDES = ['F', 'R', 'B', 'L'];
  const suffix = ['', '', '2', "'"];
  const power = (m, n) => (n %= 4) ? [m + suffix[n]] : [];

  // flower：一定要先做出完整的小花（小花這一關的提示用）
  function solve(start, flower = false) {
    let s = start.slice();
    const steps = [];
    const at = (pos, f) => s[C.POS[pos][f]];
    const mid = f => s[C.FACES.indexOf(f) * 9 + 4];
    const where = colors => [...C.CORNERS, ...C.EDGES].find(p => C.pieceAt(s, p) === C.sort(colors));
    const white = 'D', yellow = 'U'; // 顏色代號；開頭把黃色轉到上面，之後只會做 y 轉動
    // 先轉幾次 m 才會符合條件（0～3），找不到回傳 -1
    const until = (m, ok) => {
      const keep = s; let n = 0;
      for (; n < 4; n++) { if (ok()) break; s = C.apply(s, [m]); }
      s = keep; return n < 4 ? n : -1;
    };
    // 一個教學步驟：依序執行幾組轉法
    function step(stage, title, see, focus, build) {
      const parts = [];
      const go = (label, moves) => {
        const list = typeof moves === 'string' ? C.expand(moves) : moves;
        if (!list.length) return;
        s = C.apply(s, list); parts.push({ label, moves: list });
      };
      const st = { stage, title, see, focus, parts };
      build(go, st);
      if (parts.length) steps.push(st);
    }
    const bring = (go, m, ok, label) => { const n = until(m, ok); if (n < 0) throw new Error('找不到位置'); go(label, power(m, n)); };
    const TOP_E = ['UF', 'UR', 'UB', 'UL'], BOT_E = ['DF', 'DR', 'DB', 'DL'], MID_E = ['FR', 'BR', 'BL', 'FL'];
    const sideOf = p => [...p].find(f => f !== 'U' && f !== 'D');
    const petal = p => at(p, 'U') === white;
    const crossDone = () => BOT_E.every(p => at(p, 'D') === white && at(p, sideOf(p)) === mid(sideOf(p)));

    // ── 拿法：黃色中心要朝上 ──
    if (!C.isSolved(s) && mid('U') !== yellow) step(0, '先把黃色中心轉到上面', '接下來的教學都是黃色朝上、白色朝下。整顆方塊一起翻，不轉動任何一層。', [], go =>
      go('整顆翻過來', ['x', "x'", 'z', "z'", 'z2'].filter(m => C.apply(s, [m])[4] === yellow).slice(0, 1)));

    // ── 小花、白色十字 ──
    // 十字做到一半：每個白色邊塊不是花瓣就是已經翻好，直接接著翻，不必重做小花
    const flipped = () => [...TOP_E.filter(petal), ...BOT_E.filter(p => at(p, 'D') === white && at(p, sideOf(p)) === mid(sideOf(p)))].length === 4;
    if (!crossDone() || flower) {
      if (flower || !flipped()) while (!TOP_E.every(petal)) {
        const hasWhite = p => C.pieceAt(s, p).includes(white);
        let p;
        if ((p = MID_E.find(hasWhite))) {
          const c = C.pieceAt(s, p), other = C.zh(c.replace(white, ''));
          step(0, `白${other}邊塊在中層`, '花瓣已經在中層，只差轉一下就能升到上面。', [c], (go, st) => {
            bring(go, 'y', () => where(c) === 'FR', '把它轉到右前方');
            if (at('FR', 'F') === white) {
              bring(go, 'U', () => !petal('UR'), '讓右邊空出來'); go('升上去', 'R');
              st.see = '把它轉到右前方以後，白色會朝前。這時轉右面，白色就會朝上。';
            } else {
              bring(go, 'U', () => !petal('UF'), '讓前面空出來'); go('升上去', "F'");
              st.see = '把它轉到右前方以後，白色會朝右。這時轉前面，白色就會朝上。';
            }
          });
        } else if ((p = BOT_E.find(q => at(q, 'D') === white))) {
          const c = C.pieceAt(s, p);
          step(0, `白${C.zh(c.replace(white, ''))}邊塊在下層`, '白色朝下，前面轉半圈就會翻到上面、白色朝上。', [c], go => {
            bring(go, 'y', () => where(c) === 'DF', '把它轉到正前方');
            bring(go, 'U', () => !petal('UF'), '讓前面空出來'); go('翻上去', 'F2');
          });
        } else {
          p = [...TOP_E, ...BOT_E].find(q => hasWhite(q) && !(q[0] === 'U' && petal(q)));
          const c = C.pieceAt(s, p), top = p[0] === 'U';
          step(0, `白${C.zh(c.replace(white, ''))}邊塊方向相反`, '白色朝側面，不能直接翻。先把它轉到中層，再升上去。', [c], go => {
            bring(go, 'y', () => where(c) === (top ? 'UF' : 'DF'), '把它轉到正前方');
            if (!top) bring(go, 'U', () => !petal('UF'), '讓前面空出來');
            go('轉到中層', top ? 'F' : "F'");
            bring(go, 'U', () => !petal('UR'), '讓右邊空出來'); go('升上去', 'R');
          });
        }
      }
      while (!crossDone()) {
        const match = () => TOP_E.find(p => petal(p) && at(p, sideOf(p)) === mid(sideOf(p)));
        const n = until('U', match), keep = s;
        s = C.apply(s, power('U', n)); const c = C.pieceAt(s, match()); s = keep;
        const color = C.zh(c.replace(white, ''));
        step(1, `翻下白${color}花瓣`, `花瓣側面是${color}色。先對準${color}色中心，再轉半圈翻到下面。`, [c], go => {
          go(`對準${color}色中心`, power('U', n));
          bring(go, 'y', () => where(c) === 'UF', '轉到正前方'); go('翻到下面', 'F2');
        });
      }
    }

    // ── 下層角塊 ──
    const solvedAt = p => [...p].every(f => at(p, f) === mid(f));
    const BOT_C = C.CORNERS.slice(4), TOP_C = C.CORNERS.slice(0, 4);
    while (!BOT_C.every(solvedAt)) {
      const p = TOP_C.find(q => C.pieceAt(s, q).includes(white));
      if (p) {
        const c = C.pieceAt(s, p), pair = c.replace(white, '');
        step(2, `放進白${C.zh(pair)}角塊`, `它的家在${C.zh(pair[0])}色和${C.zh(pair[1])}色中心之間的下層。先停在家的正上方，再看白色朝哪一面。`, [c], (go, st) => {
          bring(go, 'y', () => C.sort(mid('F') + mid('R')) === pair, '把它的家轉到右前方');
          bring(go, 'U', () => where(c) === 'URF', '停在家的正上方');
          if (at('URF', 'R') === white) { st.see += '停好後白色朝右，做一次「上下互換」就會放好。'; go(`上下互換 ${ALG.corner}`, ALG.corner); }
          else if (at('URF', 'F') === white) {
            st.see += `停好後白色朝前，把「上下互換」倒著做一次。${ALG.corner} 做 6 次會恢復原狀，所以倒著做 1 次就等於做 5 次。`;
            go("上下互換倒著做 (R U R' U')^(-1)", ALG.cornerBack);
          } else { st.see += '停好後白色朝上，「上下互換」要做 3 次。'; for (let i = 1; i <= 3; i++) go(`上下互換，第 ${i} 次（共 3 次）`, ALG.corner); }
        });
      } else {
        const c = C.pieceAt(s, BOT_C.find(q => !solvedAt(q)));
        step(2, `先取出白${C.zh(c.replace(white, ''))}角塊`, '上層已經沒有白色角塊，但這一塊在下層放錯了。做一次「上下互換」把它換到上層。', [c], go => {
          bring(go, 'y', () => where(c) === 'DFR', '把它轉到右前方'); go(`上下互換 ${ALG.corner}`, ALG.corner);
        });
      }
    }

    // ── 中層邊塊 ──
    while (!MID_E.every(solvedAt)) {
      const p = TOP_E.find(q => !C.pieceAt(s, q).includes(yellow));
      if (p) {
        const c = C.pieceAt(s, p), side = at(p, sideOf(p)), up = at(p, 'U');
        step(3, `放進${C.zh(side + up)}邊塊`, '', [c], (go, st) => {
          bring(go, 'y', () => C.sort(mid('F') + mid('R')) === c, '把它的家轉到右前方');
          const right = mid('R') === up; // 朝上的顏色屬於右面就右插（擺到 10），屬於前面就左插（擺到 4）
          const before = st.parts.length;
          bring(go, 'U', () => where(c) === (right ? 'UF' : 'UR'), `${right ? '擺到前面' : '擺到右面'}，側面對準${C.zh(side)}色中心`);
          if (st.parts.length > before) st.parts[before].to = [right ? 10 : 4];
          st.see = `它的家在${C.zh(side)}色和${C.zh(up)}色中心之間，先把家轉到右前方。這時看邊塊朝上的顏色：${C.zh(up)}色和${right ? '右面' : '前面'}的中心相同，所以用${right ? '右插，先擺到前面' : '左插，先擺到右面'}。`;
          go(right ? `右插 ${ALG.right}` : `左插 ${ALG.left}`, right ? ALG.right : ALG.left);
        });
      } else {
        const c = C.pieceAt(s, MID_E.find(q => !solvedAt(q)));
        const home = [...where(c)].every(f => c.includes(mid(f))); // 位置對，只是兩個顏色裝反
        step(3, `先取出${C.zh(c)}邊塊`, home ? '它已經在家，但兩個顏色裝反了。先做一次「右插」帶到上層，轉 U2，再做一次「右插」就會翻正。' : '上層的邊塊都有黃色，表示要找的邊塊卡在中層。做一次「右插」把它換出來。', [c], go => {
          bring(go, 'y', () => where(c) === 'FR', '把它轉到右前方'); go(`右插 ${ALG.right}`, ALG.right);
        });
      }
    }

    // ── 黃色十字 ──
    const yUp = p => at(p, 'U') === yellow;
    while (!TOP_E.every(yUp)) {
      const n = TOP_E.filter(yUp).length, line = n === 2 && yUp('UF') === yUp('UB');
      const [title, see] = n === 0 ? ['上面只有一個黃點', '十字的 4 格都不是黃色。從哪一面開始都可以，直接做公式。']
        : line ? ['上面是一條橫線', '把黃色的線擺成左右方向，再做一次公式就會變成十字。']
          : ['上面是 L 形', '把 L 形擺在後面和左邊，像時鐘的 9 點，再做公式。'];
      step(4, title, see, [], (go, st) => { // aim：擺好以後，要看的格子在哪裡
        if (n) st.aim = (line ? ['UL', 'UR'] : ['UB', 'UL']).map(p => C.POS[p].U);
        if (n) bring(go, 'U', line ? () => yUp('UL') && yUp('UR') : () => yUp('UB') && yUp('UL'), line ? '把線擺成橫的' : '把 L 形擺到左後方');
        go(named('cross'), ALG.cross);
      });
    }

    // ── 黃色上面 ──
    while (!TOP_C.every(yUp)) {
      const n = TOP_C.filter(yUp).length;
      const [title, see, ok] = n === 1
        ? ['上面像一條魚', '只有 1 個黃角朝上，像魚頭。把魚頭擺在左前方，再做公式。', () => yUp('UFL')]
        : n === 0
          ? ['4 個角都還沒朝上', '轉動上層，讓左前方角塊的黃色朝左，再做公式。', () => at('UFL', 'L') === yellow]
          : ['有 2 個角朝上', '轉動上層，讓左前方角塊的黃色朝前，再做公式。', () => at('UFL', 'F') === yellow];
      step(5, title, see, [], (go, st) => { st.aim = [C.POS.UFL[n === 1 ? 'U' : n === 0 ? 'L' : 'F']]; bring(go, 'U', ok, '擺好左前方的角塊'); go(named('sune'), ALG.sune); });
    }

    // ── 上層角塊位置 ──
    const CORNER_ON = { F: ['UFL', 'URF'], R: ['URF', 'UBR'], B: ['UBR', 'ULB'], L: ['ULB', 'UFL'] };
    const pair = f => at(CORNER_ON[f][0], f) === at(CORNER_ON[f][1], f);
    while (!SIDES.every(pair)) {
      const has = SIDES.some(pair);
      step(6, has ? '找到同色的一對角' : '4 面都沒有同色的一對角',
        has ? '有一個側面，左右兩個角的顏色相同。把這一面擺到左邊，再做公式。' : '從哪一面開始都可以。先做一次公式，就會出現同色的一對角。', [], (go, st) => {
          if (has) st.aim = [C.POS.ULB.L, C.POS.UFL.L];
          if (has) bring(go, 'U', () => pair('L'), '把同色的一對角擺到左邊');
          go(named('corners'), ALG.corners);
        });
    }

    // ── 上層邊塊位置 ──
    const bar = f => pair(f) && at('U' + f, f) === at(CORNER_ON[f][0], f);
    while (!SIDES.every(bar)) {
      const has = SIDES.some(bar);
      step(7, has ? '有一面已經完成' : '4 面都還沒完成',
        has ? '有一面的上層 3 格同色。把這一面擺到後面，再做公式，最多做兩次。' : '從哪一面開始都可以。先做一次公式，就會有一面完成。', [], (go, st) => {
          if (has) st.aim = [C.POS.ULB.B, C.POS.UB.B, C.POS.UBR.B];
          if (has) bring(go, 'U', () => bar('B'), '把完成的那一面擺到後面');
          go(`${named('edges')}，開頭兩個 R 可以連著轉半圈`, ALG.edges);
        });
    }
    step(7, '對齊上層', '上層已經排好，只差轉到和下面兩層對齊。', [C.sort(yellow + mid('F'))], go => bring(go, 'U', () => at('UF', 'F') === mid('F'), '對齊'));
    return { steps, end: s };
  }
  return { STAGES, ALG, NAME, solve };
})();
if (typeof module !== 'undefined') module.exports = Lesson;
