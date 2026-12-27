// 存檔格式：方塊狀態＋完整解法＋做到第幾步。瀏覽器存檔和 .json 檔案用同一種格式。
const Records = (() => {
  const node = typeof module !== 'undefined', C = node ? require('./cube.js') : Cube, L = node ? require('./solver.js') : Lesson;
  const KIND = 'cube-classroom';
  // 同一顆方塊不管拿法都得到同一個代號，所以重複儲存會更新原本的存檔
  // 有標記時，標記不同就算不同的存檔。灰色格在代號裡寫成 _
  const id = (state, marks) => {
    const t = C.turnsTo([...state], 'U', 'F'), base = C.apply([...state], t).join('').replace(/\./g, '_');
    if (!marks?.some(Boolean)) return base;
    let h = 2166136261; for (const c of JSON.stringify(C.apply(marks, t))) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return `${base}-${h.toString(16)}`;
  };
  // 54 格的標記，每格最多 4 個字；格式不對就當作沒有
  const cleanMarks = m => Array.from({ length: 54 }, (_, i) => Array.isArray(m) && m.length === 54 ? [...String(m[i] ?? '').replace(/[\x00-\x1f\x7f]/g, '')].slice(0, 4).join('') : '');
  // 解法有四種：basic 新手、fast 進階、full 完整公式、short 步數最少。舊存檔沒有寫，就是新手解法
  // short 要搜尋好幾秒，這裡不計算，只讀寫已經找到的結果
  const METHODS = ['basic', 'fast', 'full', 'short'], LAYERS = 'RUFLDBMESxyz', S = () => node ? require('./speed.js') : Speed;
  const plan = (state, method) => method === 'basic' ? L.solve(state) : S().solve(state, method === 'full'), stages = method => method === 'short' ? [{ name: '步數最少', goal: '照著轉就會還原' }] : method === 'basic' ? L.STAGES : S().PLANS[method];
  const total = steps => steps.reduce((n, s) => n + s.parts.reduce((k, p) => k + p.moves.length, 0), 0);

  const flat = steps => steps.flatMap(s => s.parts.flatMap(p => p.moves));
  const turnsIn = moves => moves.filter(m => !'xyz'.includes(m[0])).length; // 步數：轉一層算一步，整顆轉動不算

  // 四種解法一起存。前三種照規則重算就有；步數最少要搜尋，找到了才有
  // shortest：{layers, moves, least, proven}
  const NAMES = { basic: '新手解法', fast: '進階解法', full: '完整公式', short: '步數最少' };
  function solutions(state, shortest) {
    const out = {}, count = moves => ({ steps: turnsIn(moves), rotations: moves.length - turnsIn(moves) });
    for (const m of ['basic', 'fast', 'full']) {
      const { steps } = plan([...state], m);
      out[NAMES[m]] = { ...count(flat(steps)), moves: flat(steps).join(' '), stages: stages(m).map((s, i) => ({ name: s.name, moves: flat(steps.filter(x => x.stage === i)).join(' ') })).filter(s => s.moves) };
    }
    if (shortest) out[NAMES.short] = { ...count(shortest.moves), layers: shortest.layers, least: shortest.least, proven: shortest.proven, moves: shortest.moves.join(' ') };
    return out;
  }
  // 確認步數最少的解真的能用；不能用就丟出錯誤
  function shortestOf(state, moves, { layers, least, proven }) {
    const allowed = [...LAYERS].filter(l => String(layers).includes(l)).join('');
    if (!moves.length || !moves.every(m => allowed.includes(m[0])) || !C.isSolved(C.apply([...state], moves))) throw 0;
    return { layers: allowed, moves, least: Number.isInteger(least) ? least : 0, proven: proven === true };
  }

  // 程式內部的面順序是 U R F D L B。存檔和畫面改用 R U F L D B：前三個字母是右手座標 x、y、z 的正方向
  // 兩種順序只差 U 和 R 對調、D 和 L 對調，所以同一個函式可以換過去，也可以換回來
  const ORDER = 'RUFLDB', reorder = a => [...ORDER].flatMap(f => { const k = 'URFDLB'.indexOf(f) * 9; return [...a].slice(k, k + 9); });
  // 程式內部的 state 用字母代表顏色；存檔的 facelets 用字母代表面，要搭配拿法才知道是什麼顏色
  const facelets = state => { const s = [...state], at = Object.fromEntries([...'URFDLB'].map((f, k) => [s[k * 9 + 4], f])); return s.map(c => at[c] || '.').join(''); };
  // 生成公式：從同樣拿法的完成方塊開始，照著轉就會變成這個狀態
  const done = state => C.orient(C.SOLVED, state[4], state[22]);
  const generates = (state, moves) => C.apply(done(state), moves).join('') === [...state].join('');
  const ZH = { U: '黃', R: '橘', F: '綠', D: '白', L: '紅', B: '藍' }, holdOf = s => `右上前=${ZH[s[13]]}${ZH[s[4]]}${ZH[s[22]]}`;
  // 完成的方塊，照「右上前=紅黃藍」這種寫法拿好；拿法不可能存在（例如左右相反）就丟出錯誤
  function wholeOf(hold) {
    const m = /^右上前=([黃橘綠白紅藍])([黃橘綠白紅藍])([黃橘綠白紅藍])$/.exec(String(hold).replace(/\s/g, '')); if (!m) throw 0;
    const [r, u, f] = m.slice(1).map(z => [...'URFDLB'].find(c => ZH[c] === z)), whole = C.orient(C.SOLVED, u, f); if (whole[13] !== r) throw 0;
    return whole;
  }
  // 從 facelets 和拿法找回每一格的顏色
  function colours(facelets, hold) {
    const whole = wholeOf(hold);
    const s = reorder(facelets); if ([...'URFDLB'].some((c, k) => s[k * 9 + 4] !== c)) throw 0;
    return s.map(c => c === '.' ? c : whole['URFDLB'.indexOf(c) * 9 + 4]);
  }

  // 原式：使用者實際執行過的公式，{text 原文, hold 開始時的拿法}。
  // 從完成的方塊執行一次，得到同一顆（不管最後怎麼拿）才算數
  const LONG = 5000;
  function tells(state, formula) {
    try { return typeof formula.text === 'string' && !!formula.text.trim() && formula.text.length <= LONG && id(C.apply(wholeOf(formula.hold), C.program(formula.text).moves)) === id(state); } catch { return false; }
  }

  function make({ name, state, marks, formula, steps, short, shortest, generate, method = 'basic', pos = 0, savedAt = Date.now() }) {
    const list = steps || ([...state].includes('.') ? [] : plan([...state], method).steps);
    if (method === 'short') shortest = { ...short, moves: flat(list) };
    const solvable = !state.includes('.') && !C.isSolved([...state]);
    return {
      kind: KIND, version: 4, name, savedAt, order: ORDER, hold: holdOf(state), facelets: reorder(facelets(state)).join(''), ...(formula ? { formula: formula.text, ...(formula.hold === holdOf(state) ? {} : { formula_hold: formula.hold }) } : {}), ...(generate?.length ? { generate: generate.join(' ') } : {}), ...(marks?.some(Boolean) ? { marks: reorder(marks) } : {}), pos, total: total(list), ...(method === 'basic' ? {} : { method }), ...(method === 'short' ? { short: { layers: short.layers, least: short.least, proven: short.proven } } : {}),
      ...(solvable ? { solutions: solutions(state, shortest) } : {}),
      solution: list.map(s => ({ stage: s.stage, title: s.title, see: s.see, focus: s.focus, ...(s.aim ? { aim: s.aim } : {}), parts: s.parts.map(p => ({ label: p.label, moves: p.moves.join(' '), ...(p.to ? { to: p.to } : {}) })) })),
    };
  }

  // 讀回存檔並驗證。狀態不合法就丟出錯誤；解法不能真的還原時重新計算。
  function read(r) {
    const old = typeof r?.state === 'string', cells = old ? r.state : r?.facelets; // 第 1、2 版存的是 state（顏色），第 3 版改存 facelets（面）和拿法
    if (r?.kind !== KIND || typeof cells !== 'string' || !/^[URFDLB.]{54}$/.test(cells)) throw new Error('這不是魔術方塊教室的存檔。');
    const turn = old && r.order !== ORDER ? a => [...a] : reorder; // 第 1 版沒有 order，順序是 U R F D L B
    let state; try { state = old ? turn(cells) : colours(cells, r.hold); } catch { throw new Error('存檔裡的拿法或中心不對，檔案可能被改過。'); }
    const marks = turn(cleanMarks(r.marks)), blank = state.includes('.');
    let ok = false; try { C.turnsTo(state, 'U', 'F'); ok = blank || C.check(state).ok; } catch { /* 中心顏色不對 */ }
    if (!ok) throw new Error('存檔裡的方塊狀態不能還原，檔案可能被改過。');
    let method = METHODS.includes(r.method) ? r.method : 'basic', short = null, shortest = null;
    let steps, kept = true;
    if (blank) steps = []; // 有灰色格就沒有解法
    else try {
      const text = v => String(v ?? '').slice(0, 300).replace(/頂底互換/g, '上下互換').replace(/頂(?=[層面]|十字|全面|邊角|3邊)/g, '上').replace(/底(?=[層面])/g, '下'); // 舊存檔的說明用舊名稱（頂層、底層、頂十字…），換成現在的
      steps = r.solution.map(s => ({
        stage: s.stage, title: text(s.title), see: text(s.see), focus: s.focus.map(String), ...(Array.isArray(s.aim) && s.aim.length < 4 && s.aim.every(i => Number.isInteger(i) && i >= 0 && i < 54 && i % 9 !== 4) ? { aim: s.aim } : {}),
        parts: s.parts.map(p => ({ label: text(p.label), moves: C.parse(p.moves), ...(Array.isArray(p.to) ? { to: p.to.filter(Number.isInteger) } : {}) })),
      }));
      const end = C.apply(state, steps.flatMap(s => s.parts.flatMap(p => p.moves)));
      const shaped = steps.every((s, i) => Number.isInteger(s.stage) && s.stage >= (steps[i - 1]?.stage ?? 0) && s.stage < stages(method).length && s.parts.length && s.parts.every(p => p.moves.length));
      if (!shaped || !C.isSolved(end)) throw 0;
      if (method === 'short') {
        shortest = shortestOf(state, flat(steps), r.short);
        short = { layers: shortest.layers, least: shortest.least, proven: shortest.proven };
      }
    } catch { if (method === 'short') method = 'basic'; steps = plan(state, method).steps; kept = false; }
    let generate = null; try { const g = C.parse(r.generate.moves ?? r.generate); if (generates(state, g)) generate = g; } catch { /* 舊存檔沒有，或被改過：需要時重新找 */ }
    const told = { text: r.formula, hold: r.formula_hold ?? holdOf(state) }, formula = !blank && tells(state, told) ? told : null;
    const listed = r.solutions?.[NAMES.short];
    if (!shortest && listed && !blank) try { shortest = shortestOf(state, C.parse(listed.moves), listed); } catch { /* 被改過：需要時重新找 */ }
    const counts = METHODS.flatMap(m => { const k = m === 'short' && shortest ? turnsIn(shortest.moves) : r.solutions?.[NAMES[m]]?.steps; return m === 'short' && !shortest || !Number.isInteger(k) ? [] : [[m, k]]; });
    const n = total(steps);
    return {
      id: id(state, marks), marks, name: String(r.name || '未命名').slice(0, 40), savedAt: Number.isFinite(r.savedAt) ? r.savedAt : 0,
      state: state.join(''), steps, method, short, shortest, counts, formula, generate, total: n, pos: kept && Number.isInteger(r.pos) ? Math.max(0, Math.min(r.pos, n)) : 0,
    };
  }
  return { reorder, facelets, generates, tells, wholeOf, done, holdOf, id, make, read, cleanMarks, plan, stages, turnsIn, METHODS, NAMES };
})();
if (typeof module !== 'undefined') module.exports = Records;
