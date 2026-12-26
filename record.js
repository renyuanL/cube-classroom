// 存檔格式：方塊狀態＋完整解法＋做到第幾步。瀏覽器存檔和 .json 檔案用同一種格式。
const Records = (() => {
  const node = typeof module !== 'undefined', C = node ? require('./cube.js') : Cube, L = node ? require('./solver.js') : Lesson;
  const KIND = 'cube-classroom';
  // 同一顆方塊不管拿法都得到同一個代號，所以重複儲存會更新原本的存檔
  const id = state => C.orient([...state], 'U', 'F').join('');
  const total = steps => steps.reduce((n, s) => n + s.parts.reduce((k, p) => k + p.moves.length, 0), 0);

  function make({ name, state, steps, pos = 0, savedAt = Date.now() }) {
    const list = steps || L.solve([...state]).steps;
    return {
      kind: KIND, version: 1, name, savedAt, state: [...state].join(''), pos, total: total(list),
      solution: list.map(s => ({ stage: s.stage, title: s.title, see: s.see, focus: s.focus, parts: s.parts.map(p => ({ label: p.label, moves: p.moves.join(' ') })) })),
    };
  }

  // 讀回存檔並驗證。狀態不合法就丟出錯誤；解法不能真的還原時重新計算。
  function read(r) {
    if (r?.kind !== KIND || typeof r.state !== 'string' || !/^[URFDLB]{54}$/.test(r.state)) throw new Error('這不是魔術方塊教室的存檔。');
    const state = [...r.state];
    let ok = false; try { ok = C.check(state).ok; } catch { /* 中心顏色不對 */ }
    if (!ok) throw new Error('存檔裡的方塊狀態不能還原，檔案可能被改過。');
    let steps, kept = true;
    try {
      const text = v => String(v ?? '').slice(0, 300);
      steps = r.solution.map(s => ({
        stage: s.stage, title: text(s.title), see: text(s.see), focus: s.focus.map(String),
        parts: s.parts.map(p => ({ label: text(p.label), moves: C.parse(p.moves) })),
      }));
      const end = C.apply(state, steps.flatMap(s => s.parts.flatMap(p => p.moves)));
      const shaped = steps.every((s, i) => Number.isInteger(s.stage) && s.stage >= (steps[i - 1]?.stage ?? 0) && s.stage < L.STAGES.length && s.parts.length && s.parts.every(p => p.moves.length));
      if (!shaped || !C.isSolved(end)) throw 0;
    } catch { steps = L.solve(state).steps; kept = false; }
    const n = total(steps);
    return {
      id: id(state), name: String(r.name || '未命名').slice(0, 40), savedAt: Number.isFinite(r.savedAt) ? r.savedAt : 0,
      state: r.state, steps, total: n, pos: kept && Number.isInteger(r.pos) ? Math.max(0, Math.min(r.pos, n)) : 0,
    };
  }
  return { id, make, read };
})();
if (typeof module !== 'undefined') module.exports = Records;
