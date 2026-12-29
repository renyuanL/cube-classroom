// 方塊模型：54 格貼紙的字串／陣列，順序與 cube-solver 相同（URFDLB，每面由左上到右下）。
// 顏色用「家」的面名表示：U 黃、R 橘、F 綠、D 白、L 紅、B 藍。這只是代號，實際拿法由 orient() 決定。
const Cube = (() => {
  const FACES = 'URFDLB';
  const NORMAL = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
  // 每面的 (列, 行) 對應到空間座標；x 向右、y 向上、z 朝自己
  const PLACE = {
    U: (r, c) => [c, 1, r], R: (r, c) => [1, -r, -c], F: (r, c) => [c, -r, 1],
    D: (r, c) => [c, -1, -r], L: (r, c) => [-1, -r, c], B: (r, c) => [-c, -r, -1],
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // 從外面看順時針 90°
  const turn = (v, n) => { const k = dot(v, n), c = cross(n, v); return v.map((_, i) => k * n[i] - c[i] + 0); };

  const STICKERS = [];
  for (const f of FACES) for (let i = 0; i < 9; i++)
    STICKERS.push({ face: f, pos: PLACE[f](Math.floor(i / 3) - 1, i % 3 - 1), normal: NORMAL[f] });
  const key = (p, n) => p.join() + '|' + n.join();
  const INDEX = new Map(STICKERS.map((s, i) => [key(s.pos, s.normal), i]));

  // PERM[轉法][j] = 轉完後第 j 格的顏色來自原本哪一格
  const PERM = {};
  // 每個代號轉哪幾層：axis 轉軸、layers 沿轉軸的層（1 是外層、0 是中間、-1 是對面）
  // 小寫是連中間一起轉兩層；M 跟著 L、E 跟著 D、S 跟著 F 的方向，只轉中間那層
  const LAYERS = {};
  const addPerm = (name, axis, layers) => {
    const p = [...Array(54).keys()], n = NORMAL[axis]; LAYERS[name] = { n, has: q => layers.includes(dot(q, n) + 0) };
    STICKERS.forEach((s, i) => {
      if (LAYERS[name].has(s.pos)) p[INDEX.get(key(turn(s.pos, n), turn(s.normal, n)))] = i;
    });
    PERM[name] = p;
  };
  for (const f of FACES) { addPerm(f, f, [1]); addPerm(f.toLowerCase(), f, [0, 1]); }
  for (const [name, f] of [['M', 'L'], ['E', 'D'], ['S', 'F']]) addPerm(name, f, [0]);
  for (const [name, f] of [['x', 'R'], ['y', 'U'], ['z', 'F']]) addPerm(name, f, [-1, 0, 1]);

  const SOLVED = [...FACES].flatMap(f => Array(9).fill(f));
  const times = m => m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1;
  const invert = m => m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m + "'";
  function apply(state, moves) {
    let s = state;
    for (const m of typeof moves === 'string' ? parse(moves) : moves)
      for (let k = times(m); k--;) { const o = s; s = PERM[m[0]].map(i => o[i]); }
    return s === state ? state.slice() : s;
  }
  function parse(text) {
    const out = [], t = text.replace(/[’‘′`]/g, "'").replace(/2'/g, '2');
    const bad = t.replace(/[URFDLBMSErludfbxyz][2']?|[\s()]/g, '');
    if (bad) throw new Error(`看不懂「${[...bad][0]}」。可用的代號是 U R F D L B、M S E、小寫的 r l u d f b 和 x y z，後面可加 ' 或 2。`);
    for (const m of t.matchAll(/[URFDLBMSErludfbxyz][2']?/g)) out.push(m[0]);
    return out;
  }

  // 公式語法（與 cube-solver 的群組記號相同，另外接受 ^）：
  //   (A)^5、(A)5 重複；(A)^(-1)、(A)^-1、(A)-1 整段取逆（倒序且每步反向）；(A)' 保持順序、每步反向。
  //   單步也可以寫 R''、R^2、R^-1。只改寫符號，不化簡。回傳標準轉法的陣列。
  const MAX_POWER = 999, MAX_LENGTH = 10000;
  const flip = m => invert(m);
  // vars：目前已定義的名稱 → 轉法陣列。名稱優先於轉法。
  // 口訣（呂仁園設計）：右、左是手。右手的去、勾、壓都是順時針，左手的都是逆時針；「回」把「去」轉回來。
  // 平常右手握 R、左手握 L；握別層時在手的後面加註，例如 左F(勾 去 勾 回)。手只管緊接的一個字、名稱或括號，沒寫就是右手。
  // 「左」等於整段左右鏡像，像負號一樣負負得正：左(左勾) = 勾，左(R U R') = L' U' L；「右」不改變內容。
  // 也可以寫成正負號：+ 是右手，- 是左手，要緊接在後面的字或括號前，例如 去勾回 -勾、-(R U R')、-y。
  // 字決定繞哪一軸轉，後面緊接層名就換一層，方向仍跟著同一軸：去、回是 x（去r、去M），勾是 y（勾D 是 D'），壓是 z（壓B 是 B'）。
  const EXTRA = { 去: { r: 'r', l: "l'", M: "M'" }, 勾: { u: 'u', D: "D'", d: "d'", E: "E'" }, 壓: { f: 'f', B: "B'", b: "b'", S: 'S' } };
  const CHANT = '去回勾壓', RIGHT = { left: false, grip: 'R' }, SWAP = { R: 'L', L: 'R', r: 'l', l: 'r' };
  const mirror = m => { const f = SWAP[m[0]] || m[0]; return m[1] === '2' || f === 'x' || f === 'M' ? f + m.slice(1) : m[1] ? f : f + "'"; }; // x 和 M 照鏡子方向不變
  const spoken = (c, hand) => (c === '勾' ? 'U' : c === '壓' ? 'F' : hand.grip) + ((c === '回') !== hand.left ? "'" : '');
  function sequence(t, vars) {
    let i = 0;
    const space = () => { while (/\s/.test(t[i] || '')) i++; };
    // 讀後綴，回傳 {n 次數, back 取逆, dash 逐步反向}
    function power() {
      const from = i; let n = 1, back = false, primes = 0, m;
      const eat = re => { re.lastIndex = i; m = re.exec(t); if (m) i = re.lastIndex; return m; };
      const early = eat(/'+/y); if (early) primes += early[0].length; // R'^2、(A)'
      if (eat(/\s*\^\s*/y)) {
        if (!eat(/\(\s*(-?)\s*(\d+)\s*\)|\{\s*(-?)\s*(\d+)\s*\}|(-?)(\d+)/y)) throw new Error('^ 後面要寫次數，例如 ^5 或 ^(-1)。');
        back = !!(m[1] || m[3] || m[5]); n = +(m[2] || m[4] || m[6]);
      } else if (t[i] === '-' && /[\p{L}_(+-]/u.test(t[i + 1] || '')) { // 去-勾：是倒著做，還是左手的勾？不猜，請使用者寫清楚
        const a = /[\p{L}\p{N}_]+$/u.exec(t.slice(0, i))?.[0].replace(/^[去回勾壓]+(?=[去回勾壓])/, '') || '(…)', b = t[i + 1] === '(' ? '(…)' : t[i + 1];
        throw new Error(`「${a}-${b}」看不出「-」屬於哪一邊。要把前面倒著做，請寫 ${a}- ${b}、${a}-1 ${b} 或 ${a}^-1 ${b}；要讓後面換左手，請寫 ${a} -${b}。`);
      } else if (!early && eat(/(-?)(\d+)|-/y)) { back = m[0][0] === '-'; n = m[2] ? +m[2] : 1; }
      if (!early && eat(/'+/y)) primes += m[0].length; // (A)2'
      const raw = t.slice(from, i);
      if (!n) throw new Error(`次數不能是 0：${raw}`);
      if (n > MAX_POWER) throw new Error(`次數不能超過 ${MAX_POWER}：${raw}`);
      if (back && primes) throw new Error(`取逆和 ' 不能寫在一起：${raw}。請多包一層括號。`);
      return { n, back, dash: primes % 2 === 1, raw };
    }
    function repeat(body, p, out) {
      if (out.length + body.length * p.n > MAX_LENGTH) throw new Error(`展開後超過 ${MAX_LENGTH} 步，請減少次數：${p.raw}`);
      const once = p.back ? body.map(flip).reverse() : p.dash ? body.map(flip) : body;
      for (let k = 0; k < p.n; k++) for (const m of once) out.push(m);
    }
    // 讀一個口訣字。連說兩次（勾勾）就是轉半圈
    function chant(hand, out, one) { // one：前面直接寫了手，只管緊接的一個字，所以隔著空白的不算連說
      const c = t[i++], layer = EXTRA[c === '回' ? '去' : c][t[i]]; let m = spoken(c, hand);
      if (layer) { if (hand.held && '去回'.includes(c)) throw new Error(`已經加註層名，${c} 後面不能再寫 ${t[i]}。`); i++; m = (c === '回') !== hand.left ? invert(layer) : layer; }
      const from = i, word = c + (layer ? layer[0] : ''); if (!one) space();
      if (t.startsWith(word, i) && (layer || !EXTRA[c === '回' ? '去' : c][t[i + 1]]) && !/^\s*['^\d]|^-/.test(t.slice(i + word.length))) { i += word.length; m = m[0] + '2'; } else { i = from; if (t[i] === '2' && !/\d/.test(t[i + 1] || '')) { m = m[0] + '2'; i++; } }
      repeat([m], power(), out);
    }
    // 手後面的那一段：一個字、一個名稱、一個括號，或再接一隻手（左左勾）
    function one(c, hand, depth) {
      const out = []; space();
      if (t[i] === '(') { i++; const body = list(depth + 1, hand); if (t[i] !== ')') throw new Error('有一個左括號「(」沒有關上。'); if (!body.length) throw new Error('括號裡面沒有轉法。'); i++; repeat(body, power(), out); return out; }
      const word = /[\p{L}_][\p{L}\p{N}_]*/uy; word.lastIndex = i; const name = word.exec(t)?.[0];
      if (name && !hand.held && vars.has(name)) { i += name.length; repeat(vars.get(name), power(), out); return out; }
      if (t[i] && '右左+-'.includes(t[i])) { const from = t[i++], left = '左-'.includes(from), now = hand.held ? { ...hand, left: hand.left !== left } : hand, body = one(from, now, depth); return left && !hand.held ? body.map(mirror) : body; }
      if (t[i] && CHANT.includes(t[i])) { chant(hand, out, true); return out; }
      if ('+-'.includes(c) && !hand.held && /[URFDLBMSErludfbxyz]/.test(t[i] || '')) { let m = t[i++]; if (t[i] === '2' && !/\d/.test(t[i + 1] || '')) { m += '2'; i++; } repeat([m], power(), out); return out; } // -y、+R
      if ('+-'.includes(c)) throw new Error(/\d/.test(t[i] || '') ? `「${c}${t[i]}」前面不能有空白，次數要緊接在前面的字或括號後面。` : `「${c}」要緊接在字或括號前面，例如 ${c}勾、${c}(勾 去 勾 回)。`);
      throw new Error(`「${c}」後面要接 去、回、勾、壓，或一個括號，例如 ${c}勾、${c}(勾 去 勾 回)、${c}F(去 勾 回)。`);
    }
    function list(depth, hand = RIGHT) {
      const out = [];
      for (space(); i < t.length; space()) {
        const c = t[i];
        if (c === ')') { if (!depth) throw new Error('多了一個右括號「)」。'); return out; }
        i++;
        if (c === '(') {
          if (depth > 100) throw new Error('括號包太多層了。');
          const body = list(depth + 1, hand);
          if (t[i] !== ')') throw new Error('有一個左括號「(」沒有關上。');
          if (!body.length) throw new Error('括號裡面沒有轉法。');
          i++; repeat(body, power(), out); continue;
        }
        // 名稱：盡量往後讀完整個字；不是已定義的名稱，才一個字母一個字母當轉法
        const word = /[\p{L}_][\p{L}\p{N}_]*/uy; word.lastIndex = i - 1;
        const name = word.exec(t)?.[0];
        if (name && vars.has(name) && !(hand.held && /^[去回勾壓]+$/.test(name))) { // 加註了層，就照口訣唸
          if (hand.held) throw new Error(`加註層名的括號裡只能用 去、回、勾、壓，不能放 ${name}。`);
          i += name.length - 1;
          if (t[i] === "'") throw new Error(`${name} 是你取的名稱，不能直接寫 ${name}'。每步反向請寫 (${name})'，整段倒著做請寫 ${name}^(-1)。`);
          repeat(vars.get(name), power(), out); continue;
        }
        const base = name && [...vars.keys()].find(v => name.startsWith(v) && /^\d+$/.test(name.slice(v.length)));
        if (base) throw new Error(`${base} 是你取的名稱，不能寫成 ${name}。重複請寫 ${base}^${name.slice(base.length)}。`);
        if (name && !/^[URFDLBMSErludfbxyz\d右左去回勾壓]+$/.test(name)) throw new Error(name.length > 1 || !/[A-Za-z]/.test(name) ? `「${name}」還沒有定義。請在前面加一行，例如 ${name} = R U R' U'。` : `看不懂「${name}」。可用的代號是 U R F D L B、M S E、小寫的 r l u d f b 和 x y z，或先寫 ${name} = … 來定義它。`);
        if (CHANT.includes(c)) { if (vars.has(c)) throw new Error(`${c} 是你取的名稱，和其他字之間請用空白分開：${name}。`); i--; chant(hand, out); continue; }
        if ('右左+-'.includes(c)) {
          if ('+-'.includes(c) && /\s/.test(t[i] || '')) throw new Error(`「${c}」要緊接在字或括號前面，例如 ${c}勾、${c}(勾 去 勾 回)。`);
          const left = '左-'.includes(c), grip = '右左'.includes(c) && /^\s*([URFDLBMSErludfb])(?=\s*[右左去回勾壓(])/.exec(t.slice(i)); if (grip) i += grip[0].length;
          // 加註了層（或已經在加註的括號裡）：直接換方向。沒加註：照右手讀，再整段左右鏡像
          const held = grip || hand.held, now = held ? { left: hand.left !== left, grip: grip ? grip[1] : hand.grip, held: true } : RIGHT, body = one(c, now, depth);
          for (const m of left && !held ? body.map(mirror) : body) out.push(m);
          continue;
        }
        if (/[URFDLBMSErludfbxyz]/.test(c)) {
          if (hand.held) throw new Error(`加註層名的括號裡只能用 去、回、勾、壓，不能放 ${c}。`);
          if (vars.has(c)) throw new Error(`${c} 是你取的名稱，和其他代號之間請用空白分開：${name}。`);
          let base = c; if (t[i] === '2' && !/\d/.test(t[i + 1] || '')) { base += '2'; i++; } // R2 是一步，不是做兩次 R
          else if (/[\d-]/.test(t[i] || '')) throw new Error(`看不懂「${c}${t[i]}」。單步要重複或取逆，請寫 ${c}^3 或 ${c}'。`);
          repeat([base], power(), out);
        } else throw new Error(c === "'" ? "「'」要緊接在字或代號後面，中間不能有空白，例如 勾'、R'。" : /\d/.test(c) ? `「${c}」前面不能有空白，次數要緊接在括號後面。` : `看不懂「${c}」。可用的代號是 U R F D L B、M S E、小寫的 r l u d f b 和 x y z。`);
      }
      return out;
    }
    return list(0);
  }

  // 整段文字，像一段小程式（規則與 cube-solver 相同）：
  //   # 之後是註解，'''…''' 或 """…""" 之間也是註解，可以換行；「名稱 = 序列」是定義，從下一行開始生效；其他行由上往下接起來執行，括號可以跨行。
  // 回傳 {moves 要執行的轉法, vars 名稱→轉法}。
  function uncomment(text) { // 拿掉註解，保留換行，錯誤訊息的行號才會對
    let out = '', i = 0;
    while (i < text.length) {
      const rest = text.slice(i, i + 3);
      if (text[i] === '#') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if ((rest === "'''" || rest === '"""') && (!i || /\s/.test(text[i - 1]))) { // 前面要有空白，才不會和 R''' 混淆
        const end = text.indexOf(rest, i + 3), n = text.slice(0, i).split('\n').length;
        if (end < 0) throw new Error(`第 ${n} 行：註解 ${rest} 沒有關上，請在最後再加一個 ${rest}。`);
        out += ' ' + text.slice(i, end).replace(/[^\n]/g, ''); i = end + 3; while (text[i] === rest[0]) i++; continue;
      }
      out += text[i++];
    }
    return out;
  }
  function program(text) {
    const lines = uncomment(text.replace(/[’‘′`＇]/g, "'").replace(/[“”＂]/g, '"').replace(/（/g, '(').replace(/）/g, ')').replace(/[＾ˆ]/g, '^').replace(/[−–—－]/g, '-').replace(/＋/g, '+').replace(/＃/g, '#').replace(/＝/g, '=').replace(/\r\n?/g, '\n').replace(/²/g, '^2').replace(/³/g, '^3')).split('\n');
    const vars = new Map(), moves = []; let wait = [], first = 0;
    const at = (n, job) => { try { return job(); } catch (e) { throw new Error(lines.length > 1 ? `第 ${n + 1} 行：${e.message}` : e.message); } };
    const run = () => { const code = wait.join('\n'); wait = []; if (code.trim()) at(first, () => { for (const m of sequence(code, vars)) moves.push(m); if (moves.length > MAX_LENGTH) throw new Error(`展開後超過 ${MAX_LENGTH} 步，請縮短公式。`); }); };
    lines.forEach((raw, n) => {
      const line = raw, eq = line.indexOf('=');
      if (eq < 0) { if (line.trim()) { if (!wait.length) first = n; wait.push(line); } return; }
      run();
      at(n, () => {
        const name = line.slice(0, eq).trim(); let body = line.slice(eq + 1).trim();
        if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(name)) throw new Error(`「${name || '（空白）'}」不能當名稱。名稱要用文字或底線開頭，中間不能有空白或符號。`);
        if (/^([URFDLBurfdlbMESxyz]|[URFDLB]w)2$/.test(name)) throw new Error(`「${name}」是轉法，不能當名稱。`);
        const q = body[0]; if (q === '"' || q === "'") { if (body.length < 2 || body.at(-1) !== q) throw new Error('引號沒有關上。'); body = body.slice(1, -1); }
        const value = sequence(body, vars); if (!value.length) throw new Error(`${name} 沒有內容，請在 = 後面寫公式。`);
        vars.set(name, value);
      });
    });
    run();
    return { moves, vars };
  }
  const expand = text => program(text).moves;

  // 階（order）：這串轉法重複幾次會恢復原狀。
  // 每一塊的移動可以拆成循環；繞一圈後方向不對的，角塊要再乘 3、邊塊再乘 2；全部取最小公倍數。
  function order(moves) {
    const from = apply([...Array(54).keys()], moves), to = []; from.forEach((s, j) => to[s] = j);
    const gcd = (a, b) => b ? gcd(b, a % b) : a, cycles = [];
    for (const [type, names, k] of [['角塊', CORNERS, 3], ['邊塊', EDGES, 2], ['中心', [...FACES], 1]]) {
      const ids = n => type === '中心' ? [FACES.indexOf(n) * 9 + 4] : cells(n), home = new Map(names.flatMap(n => ids(n).map(i => [i, n]))), seen = new Set();
      for (const n of names) {
        if (seen.has(n)) continue;
        const places = []; let i = ids(n)[0];
        do { places.push(home.get(i)); seen.add(home.get(i)); i = to[i]; } while (home.get(i) !== n);
        const turned = i !== ids(n)[0];
        if (places.length > 1 || turned) cycles.push({ type, places, turned, need: places.length * (turned ? k : 1) });
      }
    }
    return { order: cycles.reduce((a, c) => a / gcd(a, c.need) * c.need, 1), cycles };
  }

  // 位置表：POS.UF.U = 位置 UF 上、朝 U 面那格的編號。角塊的面依順時針排列，U/D 在最前。
  const CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
  const EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
  const POS = {};
  for (const name of [...CORNERS, ...EDGES]) {
    const p = [0, 1, 2].map(i => [...name].reduce((a, f) => a + NORMAL[f][i], 0));
    POS[name] = Object.fromEntries([...name].map(f => [f, INDEX.get(key(p, NORMAL[f]))]));
  }
  const cells = name => [...name].map(f => POS[name][f]);
  const sort = s => [...s].sort().join('');
  const pieceAt = (state, name) => sort(cells(name).map(i => state[i]));

  const ZH = { U: '黃', R: '橘', F: '綠', D: '白', L: '紅', B: '藍' };
  const zh = s => [...s].map(c => ZH[c]).join('');

  // 整顆轉動，讓 top 色中心朝上、front 色中心朝前。回傳需要的轉動。
  function turnsTo(state, top, front) {
    for (const a of ['', 'x', "x'", 'z', "z'", 'z2']) for (const b of ['', 'y', "y'", 'y2']) {
      const m = [a, b].filter(Boolean), s = apply(state, m);
      if (s[4] === top && s[22] === front) return m;
    }
    throw new Error('沒有這種拿法');
  }
  const orient = (state, top, front) => apply(state, turnsTo(state, top, front));

  // 合法性檢查，任何拿法都可以。回傳 {ok, message, cells}；cells 是要標出來的格子。
  function check(state) {
    const map = apply([...Array(54).keys()], turnsTo(state, 'U', 'F')); // 先換回代號的標準方向再檢查
    const r = checkHome(map.map(i => state[i]));
    return { ...r, cells: r.cells.map(i => map[i]) };
  }
  function checkHome(state) {
    const blank = state.filter(c => c === '.').length;
    const count = Object.fromEntries([...FACES].map(f => [f, state.filter(c => c === f).length]));
    const over = [...FACES].filter(f => count[f] > 9);
    if (over.length) return { message: `${over.map(f => `${ZH[f]}色有 ${count[f]} 格`).join('、')}，每種顏色只能有 9 格。`, cells: [] };
    const seen = {}, cp = [], co = [], ep = [], eo = [];
    for (const name of [...CORNERS, ...EDGES]) {
      const ids = cells(name), col = ids.map(i => state[i]);
      if (col.includes('.')) continue;
      const isC = name.length === 3, list = isC ? CORNERS : EDGES;
      let piece = -1, ori = 0;
      for (let k = 0; k < name.length && piece < 0; k++) {
        piece = list.indexOf(col.map((_, i) => col[(i + k) % col.length]).join('')); ori = k;
      }
      if (piece < 0) return { message: `標出來的${isC ? '角塊' : '邊塊'}（${zh(col.join(''))}）不存在，請對照手上的方塊再看一次。`, cells: ids };
      if (seen[list[piece]]) return { message: `${zh(col.join(''))}這${isC ? '個角塊' : '個邊塊'}出現了兩次，其中一個填錯了。`, cells: [...ids, ...seen[list[piece]]] };
      seen[list[piece]] = ids;
      (isC ? cp : ep).push(piece); (isC ? co : eo).push(ori);
    }
    if (blank) return { message: `還有 ${blank} 格沒填。`, cells: [], blank };
    const sum = a => a.reduce((x, y) => x + y, 0);
    const odd = a => { let n = 0; a.forEach((x, i) => { for (let j = i + 1; j < a.length; j++) if (a[j] < x) n++; }); return n % 2; };
    const physical = '如果確定沒填錯，就是實體方塊曾被拆開或扭過，要把那一塊裝回正確方向。';
    if (sum(co) % 3) return { message: `有一個角塊的方向不對，這個狀態轉不出來。請重看 8 個角。${physical}`, cells: [] };
    if (sum(eo) % 2) return { message: `有一個邊塊的兩個顏色填反了，這個狀態轉不出來。請重看 12 個邊。${physical}`, cells: [] };
    if (odd(cp) !== odd(ep)) return { message: `有兩塊的位置互換了，這個狀態轉不出來。請檢查顏色相近的塊。${physical}`, cells: [] };
    return { ok: true, message: '填好了，這是可以還原的方塊。', cells: [] };
  }

  // 把空格（.）補滿成可以還原的方塊。
  // 逐一位置決定放哪一塊、什麼方向，記住「用過哪些塊、方向總和、排列奇偶」就能數出所有補法（動態規劃），
  // 再照數量比例抽選，所以每一種能還原的補法機會都相同。
  // 回傳 {count 補法總數 BigInt, pick() 抽一種}；沒有補法時 count 為 0，cells 是矛盾的格子。
  function completions(state) {
    const map = apply([...Array(54).keys()], turnsTo(state, 'U', 'F')), home = map.map(i => state[i]), bad = [];
    const build = list => {
      const k = list[0].length, n = list.length; // k 個方向
      const options = list.map(name => {
        const now = cells(name).map(i => home[i]), out = [];
        list.forEach((piece, id) => { for (let o = 0; o < k; o++) if (now.every((c, j) => c === '.' || c === piece[(j - o + k) % k])) out.push([id, o]); });
        if (!out.length) bad.push(...cells(name));
        return out;
      });
      const memo = new Map();
      // 從第 p 個位置起、已用掉 used、還需要的方向總和 turn 與奇偶 odd，有幾種補法
      const ways = (p, used, turn, odd) => {
        if (p === n) return turn === 0 && odd === 0 ? 1 : 0;
        const key = (used * k + turn) * 2 + odd; let w = memo.get(key);
        if (w === undefined) { w = 0; for (const s of next(p, used, turn, odd)) w += ways(...s.to); memo.set(key, w); }
        return w;
      };
      const next = (p, used, turn, odd) => options[p].filter(([id]) => !(used >> id & 1)).map(([id, o]) => {
        let above = used >> (id + 1), inv = 0; while (above) { inv ^= above & 1; above >>= 1; }
        return { id, o, to: [p + 1, used | 1 << id, (turn - o + k) % k, odd ^ inv] };
      });
      const pick = (odd, out) => {
        let at = [0, 0, 0, odd];
        for (let p = 0; p < n; p++) {
          const list2 = next(...at), w = list2.map(s => ways(...s.to)); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
          while (i < w.length - 1 && (r >= w[i] || !w[i])) r -= w[i++];
          while (!w[i]) i--; // 浮點誤差的保險
          const s = list2[i]; cells(list[p]).forEach((c, j) => out[c] = list[s.id][(j - s.o + k) % k]); at = s.to;
        }
      };
      return { total: [ways(0, 0, 0, 0), ways(0, 0, 0, 1)], pick };
    };
    const c = build(CORNERS), e = build(EDGES), both = [0, 1].map(o => BigInt(c.total[o]) * BigInt(e.total[o])); // 角與邊的奇偶必須相同
    return {
      count: both[0] + both[1], cells: bad.map(i => map[i]),
      pick() {
        const odd = Math.random() * Number(both[0] + both[1]) < Number(both[0]) ? 0 : 1, out = home.slice(), back = [];
        c.pick(odd, out); e.pick(odd, out); map.forEach((i, j) => back[i] = out[j]); return back;
      },
    };
  }

  function scramble(n = 20) {
    const out = [];
    while (out.length < n) {
      const f = FACES[Math.floor(Math.random() * 6)], a = out.at(-1)?.[0], b = out.at(-2)?.[0];
      const opp = x => FACES[(FACES.indexOf(x) + 3) % 6];
      if (f === a || (a === opp(f) && b === f)) continue;
      out.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)]);
    }
    return out;
  }
  const isSolved = s => s.every((c, i) => c === s[Math.floor(i / 9) * 9 + 4]);
  return { FACES, NORMAL, LAYERS, STICKERS, SOLVED, CORNERS, EDGES, POS, ZH, zh, dot, cross, turn, times, invert, apply, parse, program, expand, mirror, order, turnsTo, cells, sort, pieceAt, orient, check, completions, scramble, isSolved };
})();
if (typeof module !== 'undefined') module.exports = Cube;
