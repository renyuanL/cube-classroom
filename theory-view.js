// 群論課程的畫面：課文、實驗、習題。內容和計算都在 theory.js，這裡只管顯示和操作。
// app.js 呼叫 theoryView(app) 建立畫面。app 裡的函式直接取用；會變的狀態（方塊、分頁、紀錄）寫成 app.state 這樣，才會讀到最新的值。
const theoryView = app => {
  const { $, esc, level, clean, animate, spin, paint, drawLoose, drawRuns, drawLevels, save } = app;
  const solved = new Set();   // 答對的題號
  const tries = new Map();    // 題號 → { text 填的內容, pick 選的, ok, note, moves, wrong 答錯幾次, shown 看過答案 }
  const labs = new Map();     // 「關卡/實驗」→ { values, out, bad }
  let last = null;            // 上一次在方塊上做的公式，連按就接著做
  let pinned = null;          // 手機上，操作方塊時才把 3D 畫面固定在上方
  const KINDS = { choice: '選擇', number: '計算', word: '寫公式', proof: '證明' };
  const graded = lv => lv.quiz.filter(q => q.kind !== 'proof');
  const keyOf = id => `${app.course.level}/${id}`, labsOf = lv => [lv.lab, lv.lab2].filter(Boolean);

  /* ── 實驗 ── */
  function compute(id, values) {
    const lab = Theory.LABS[id], box = { values }; last = null;
    try { box.out = lab.run(values); } catch (err) { box.bad = err.message; }
    labs.set(keyOf(id), box);
  }
  function labHTML(id) {
    const lab = Theory.LABS[id], lv = level(), first = { ...Object.fromEntries(lab.fields.map(f => [f[0], f[2]])), ...(id === lv.lab ? lv.labWith : {}) };
    if (id === 'assembly') return `<section class="lab" data-lab="${id}"><h3>${lab.title}</h3><p>下面的動作會把 3D 方塊拆開來改，不是用轉的。改完再用任何公式去轉，看三個不變量會不會變。</p>
      <div class="row">${Object.entries(Theory.ACTS).map(([k, [t]]) => `<button data-th="act" data-k="${k}">${t}</button>`).join('')}<button data-th="whole">恢復完成狀態</button></div>
      <div data-part="invariants" role="status"></div>
      <div class="row"><button data-th="trial">模擬隨機重裝 12,000 次</button></div><p data-part="trial" role="status"></p></section>`;
    if (!labs.has(keyOf(id)) && lab.fields.length) compute(id, first);
    const now = labs.get(keyOf(id))?.values || first;
    return `<section class="lab" data-lab="${id}"><h3>${lab.title}</h3>
      <div class="row">${lab.presets.map(([t], i) => `<button data-th="preset" data-k="${i}">${t}</button>`).join('')}</div>
      ${lab.fields.length ? `<form class="fields">${lab.fields.map(([k, t]) => `<label>${t}<input name="${k}" value="${esc(now[k] === 'random' ? '' : now[k] ?? '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}<button class="main">計算</button></form>` : ''}
      <div data-part="out" role="status">${outHTML(id)}</div></section>`;
  }
  function outHTML(id) {
    const r = labs.get(keyOf(id)); if (!r) return '';
    if (r.bad) return `<p class="bad">${esc(r.bad)}</p>`;
    return `${r.out.html}${r.out.play.length ? `<div class="row">${r.out.play.map(([t], i) => `<button data-th="play" data-k="${i}">${t}</button>`).join('')}</div><p data-part="say" role="status"></p>` : ''}`;
  }
  const boxOf = el => el.closest('.lab, .quiz>li'), partOf = (box, name) => box?.querySelector(`[data-part="${name}"]`);
  function redo(box) { partOf(box, 'out').innerHTML = outHTML(box.dataset.lab); }

  // 從完成的方塊做一次公式；同一條連按就接著做，可以看它重複幾次會回到原狀
  async function play(moves, box) {
    if (app.animating || app.running) return;
    pin(box); const again = last && last.moves === moves && last.log === app.playLog, log = again ? app.playLog : app.playLog = [], here = `${app.tab}${app.course.level}`;
    if (!again) { app.state = clean(); last = { moves, log, n: 0 }; }
    const same = () => app.playLog === log && here === `${app.tab}${app.course.level}`, tell = t => { const p = partOf(box, 'say'); if (p) p.textContent = t; };
    paint(); drawLoose(); app.running = true; drawRuns(); tell('');
    try {
      if (moves.length > 40) { spin(moves); log.push(...moves); paint(); }
      else for (const m of moves) { if (!same()) return; log.push(m); await animate(m, 260); }
      if (!same()) return;
      last.n++; const done = Cube.isSolved(app.state);
      tell(done ? `做了 ${last.n} 次，回到完成的樣子了。` : `做了 ${last.n} 次。再按一次會接著做。`); if (done) { log.length = 0; last = null; }
    } finally { app.running = false; drawRuns(); if (same()) drawLoose(); save(); }
  }

  /* ── 拆開重裝 ── 由貼紙顏色認出每一塊，算出相對於完成狀態的置換 */
  function permOf() {
    const base = clean(), s = Cube.orient(app.state, base[4], base[22]), home = new Map(), key = (t, c, i) => `${[...c].map(x => t[x]).sort().join('')}${t[i]}`;
    const all = [...Cube.CORNERS, ...Cube.EDGES].map(Cube.cells); for (const c of all) for (const i of c) home.set(key(base, c, i), i);
    const p = Group.ID.slice(); for (const c of all) for (const i of c) p[i] = home.get(key(s, c, i)); return p;
  }
  function invariants() {
    const box = document.querySelector('.lab[data-lab=assembly]'); if (!box || !$('level').dataset.theory) return;
    const t = Group.tuple(permOf()), v = Group.invariants(t), sum = a => a.reduce((x, y) => x + y, 0), ok = Group.legal(t), line = (a, b, good) => `<tr><th>${a}</th><td>${b}</td><td>${good ? '符合' : '不符合'}</td></tr>`, sg = x => Group.sign(x) > 0 ? '+1' : '−1';
    partOf(box, 'invariants').innerHTML = `<div class="scroll"><table class="facts"><tbody>${line('sgn ρ = sgn σ', `${sg(t.rho)} 和 ${sg(t.sigma)}`, !v.parity)}${line('Σv ≡ 0（mod 3）', `${sum(t.v)} ≡ ${v.twist}`, !v.twist)}${line('Σw ≡ 0（mod 2）', `${sum(t.w)} ≡ ${v.flip}`, !v.flip)}</tbody></table></div><p class="big">${Cube.isSolved(app.state) ? '這是完成的方塊' : ok ? '三個條件都符合，一定轉得回來' : '轉不回來，怎麼轉都不行'}</p><p class="goal">${v.parity || v.twist || v.flip ? '拖曳貼紙轉轉看：每個塊會移動，但上面不符合的條件不會變。' : '拖曳貼紙轉轉看，三個條件會一直符合。'}</p>`;
  }
  function act(k, box) {
    if (app.animating || app.running) return; pin(box);
    const p = Theory.rebuild(permOf(), k), base = clean(); app.playLog = []; last = null; app.state = p.map(i => base[i]); paint(); drawLoose(); drawRuns();
  }

  /* ── 習題 ── */
  function itemHTML(q, i) {
    const t = tries.get(q.id) || {}, ok = solved.has(q.id), head = `<h4><b>${i + 1}</b><small>${KINDS[q.kind]}${ok ? '，答對了' : ''}</small></h4><p>${Theory.inline(q.q)}</p>`;
    const peek = (name, text) => `<details><summary>${name}</summary><p>${Theory.inline(text)}</p></details>`;
    if (q.kind === 'proof') return `<li data-q="${q.id}">${head}<p class="goal">先自己寫在紙上，再打開對照。這一題不計入完成條件。</p>${peek('提示', q.hint)}${peek('參考證明', q.a)}</li>`;
    const field = q.kind === 'choice' ? `<div class="options" role="group" aria-label="選項">${q.options.map((o, k) => `<button data-th="pick" data-k="${k}" aria-pressed="${t.pick === k}">${Theory.inline(o)}</button>`).join('')}</div>`
      : `<form class="answer"><input name="a" value="${esc(t.text || '')}" aria-label="你的答案" autocomplete="off" autocapitalize="off" spellcheck="false"${q.kind === 'number' ? ' inputmode="numeric" placeholder="輸入整數"' : ' placeholder="例如 R U R\' U\'"'}><button class="main">檢查</button></form>`;
    const right = q.kind === 'choice' ? q.options[q.a] : q.kind === 'number' ? q.a.toLocaleString('en-US') : `\`${q.sample}\``;
    const note = t.ok ? `<p class="well">答對了。</p>` : t.wrong && !t.shown ? `<p class="bad">${t.note ? Theory.inline(t.note) : '不對，再想想看。'}</p>` : '';
    return `<li data-q="${q.id}"${ok ? ' class="ok"' : ''}>${head}${field}<div role="status">${note}${t.ok || t.shown ? `${t.shown && !t.ok || q.kind === 'word' ? `<p><b>${q.kind === 'word' ? '參考答案' : '答案'}</b>　${Theory.inline(right)}</p>` : ''}<p>${Theory.inline(q.why)}</p>` : ''}</div>
      ${t.moves || t.wrong && !t.ok && !t.shown ? `<div class="row">${t.moves ? '<button data-th="try">在方塊上做一次</button>' : ''}${t.wrong && !t.ok && !t.shown ? '<button data-th="show">看答案</button>' : ''}</div><p data-part="say" role="status"></p>` : ''}</li>`;
  }
  const quizOf = li => level().quiz.find(q => q.id === li.dataset.q);
  function redraw(li, focus) { // 只重畫這一題，其他題填到一半的內容不受影響
    const q = quizOf(li), i = level().quiz.indexOf(q), old = tries.get(q.id)?.moves; li.outerHTML = itemHTML(q, i);
    if (old && last?.moves !== old) last = null; if (focus) document.querySelector(`[data-q="${q.id}"] ${focus}`)?.focus({ preventScroll: true }); tally();
  }
  function check(li, value, focus) {
    const q = quizOf(li), r = Theory.grade(q, value), old = tries.get(q.id) || {};
    tries.set(q.id, { ...old, ...(q.kind === 'choice' ? { pick: +value } : { text: value }), ok: r.ok, note: r.note, moves: r.moves, wrong: (old.wrong || 0) + !r.ok });
    if (r.ok) { solved.add(q.id); if (graded(level()).every(x => solved.has(x.id)) && !app.course.done.includes(app.course.level)) { app.course.done.push(app.course.level); drawLevels(); } }
    redraw(li, focus); save();
  }
  function tally() {
    const lv = level(), all = graded(lv), n = all.filter(q => solved.has(q.id)).length, el = $('quizsum'); if (!el) return;
    const next = app.course.level + 1 < app.LEVELS.length; el.innerHTML = `<p><b>答對 ${n} 題，共 ${all.length} 題。</b>${n === all.length ? '這一關完成了。' : '不含證明題，全部答對就完成這一關。'}</p>${next ? `<div class="row"><button class="${n === all.length ? 'main' : ''}" data-l="${app.course.level + 1}">下一關：${app.LEVELS[app.course.level + 1].name}</button></div>` : ''}`;
  }

  /* ── 畫面 ── 同一關只畫一次，轉方塊時不會清掉填到一半的內容 */
  function draw() {
    const lv = level(), n = app.course.level, key = String(n), fresh = $('level').dataset.theory !== key; drawLevels();
    document.querySelector('[data-print]').hidden = false; for (const e of [document.querySelector('[data-chant]'), $('chantstyle'), $('chanthelp'), $('sheet')]) e.hidden = true;
    if (fresh) {
      $('lesson').innerHTML = ''; $('level').dataset.theory = key; unpin(); last = null;
      $('level').innerHTML = `<p class="goal">第 ${n + 1} 關，共 ${app.LEVELS.length} 關</p><h2>${lv.name}</h2><p class="see">${lv.goal}</p>${Theory.body(lv)}`;
      $('drill').innerHTML = labsOf(lv).map(labHTML).join('') + '<div id="loose"></div>';
      $('cards').innerHTML = `<section class="tasks"><h3>習題</h3><ol class="quiz">${lv.quiz.map(itemHTML).join('')}</ol><div id="quizsum"></div></section><section>${Theory.refs(lv)}</section>`;
      tally();
    }
    if ($('drill').nextElementSibling !== $('cards')) $('drill').after($('cards'));
    drawLoose(); drawRuns(); paint();
  }
  // 手機：看課文時 3D 方塊跟著捲走，按了實驗才固定在上方；捲離那個實驗就放開
  function pin(box) { pinned = box; $('stage').classList.add('pinned'); }
  function unpin() { pinned = null; $('stage').classList.remove('pinned'); }
  function scrolled() { if (!pinned) return; const live = pinned.isConnected ? pinned : pinned.dataset.q && document.querySelector(`[data-q="${pinned.dataset.q}"]`); if (!live) return unpin(); const r = live.getBoundingClientRect(); if (r.bottom < $('stage').offsetHeight || r.top > innerHeight) unpin(); }

  function setup() {
    const root = $('p-course'); addEventListener('scroll', scrolled, { passive: true });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-th]'); if (!b) return; const box = boxOf(b), { th, k } = b.dataset;
      if (th === 'preset') { const id = box.dataset.lab, v = Theory.LABS[id].presets[k][1]; compute(id, { ...v }); for (const i of box.querySelectorAll('input')) i.value = v[i.name] === 'random' ? '' : v[i.name] ?? ''; redo(box); }
      else if (th === 'play') play(labs.get(keyOf(box.dataset.lab)).out.play[k][1], box);
      else if (th === 'act') act(k, box);
      else if (th === 'whole') { if (app.animating || app.running) return; app.playLog = []; last = null; app.state = clean(); paint(); drawLoose(); drawRuns(); }
      else if (th === 'trial') { const n = 12000, ok = Theory.trial(n); partOf(box, 'trial').textContent = `${n.toLocaleString('en-US')} 次裡有 ${ok.toLocaleString('en-US')} 次轉得回來，比例 ${(ok / n).toFixed(4)}。理論值是 1/12 ≈ ${(1 / 12).toFixed(4)}。`; }
      else if (th === 'pick') check(box, k, `[data-k="${k}"]`);
      else if (th === 'show') { const id = box.dataset.q; tries.get(id).shown = true; redraw(box); }
      else if (th === 'try') play(tries.get(box.dataset.q).moves, box);
    });
    root.addEventListener('submit', e => {
      const box = e.target.closest('.lab, .quiz>li'); if (!box) return; e.preventDefault(); const data = Object.fromEntries(new FormData(e.target));
      if (box.dataset.lab) { compute(box.dataset.lab, data); redo(box); } else check(box, data.a, 'input');
    });
    root.addEventListener('input', e => { const li = e.target.closest('.quiz>li'); if (li) tries.set(li.dataset.q, { ...tries.get(li.dataset.q), text: e.target.value }); });
  }
  const ids = new Set(Theory.LEVELS.flatMap(lv => lv.quiz.map(q => q.id)));
  const read = list => { for (const id of Array.isArray(list) ? list : []) if (ids.has(id)) solved.add(id); };
  setup();
  return { draw, invariants, unpin, read, get solved() { return [...solved]; } };
};
