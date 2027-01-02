{
const $ = id => document.getElementById(id), { FACES, ZH, STICKERS, NORMAL } = Cube;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let state, tab = 'learn', color = 'U', speed = 500, sample = true;
let freeLog = [], fillLog = [], lesson = null, pos = 0, playing = false, animating = false, badCells = [];
// lesson = {start, steps, flat:[{move, step, part}], bounds:[每步第一個轉法的位置]}

/* ── 3D 方塊 ── */
let marks = Array(54).fill(''); // 使用者寫在貼紙上的數字或文字，跟著貼紙一起移動；課程的方塊沒有標記
const spin = moves => { state = Cube.apply(state, moves); if (!inCourse()) marks = Cube.apply(marks, moves); };
const regrip = () => spin(Cube.turnsTo(state, hold.top, hold.front)); // 整顆轉回目前的拿法
const custom = () => state.includes('.') || marks.some(Boolean); // 有灰色格或標記的方塊
// 字的大小：全形字算 1，其他算 0.62，讓整段字剛好放進一格
const markSize = t => Math.min(.62, .84 / ([...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 1 : .62), 0) || 1));
const darkCell = c => c === 'L' || c === 'B'; // 紅、藍底用白字
let mirrors = true; // 三面鏡子
const HOLD = { top: 'U', front: 'B' }; // 預設拿法：黃上、藍前（右面就是紅）
let hold = { ...HOLD }, angle = {}; // angle：使用者記住的觀看角度，有鏡子、沒鏡子各一組
const home = () => angle[mirrors ? 'on' : 'off'] || (mirrors ? [-33, -45] : [-28, -34]);
const held = s => Cube.orient(s, hold.top, hold.front), solved = () => held(Cube.SOLVED);
const holdText = (s = solved()) => Records.holdOf(s);
let [rx, ry] = home();
const cubeEl = $('cube'), cubies = [], stickerEl = [];
const FACE_CSS = { U: 'rotateX(90deg)', D: 'rotateX(-90deg)', F: '', B: 'rotateY(180deg)', R: 'rotateY(90deg)', L: 'rotateY(-90deg)' };
const at3 = p => `translate3d(calc(var(--u)*${p[0]}),calc(var(--u)*${-p[1]}),calc(var(--u)*${p[2]}))`;
for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
  if (!x && !y && !z) continue;
  const el = document.createElement('div'), faces = []; el.className = 'q';
  for (const f of FACES) {
    const face = document.createElement('i'); face.style.transform = `${FACE_CSS[f]} translateZ(calc(var(--u)/2))`;
    const i = STICKERS.findIndex(s => s.face === f && s.pos.join() === [x, y, z].join());
    if (i >= 0) { const b = document.createElement('b'); b.dataset.i = i; face.append(b); stickerEl[i] = b; }
    const o = FACES.indexOf(f) * 9 + 4; // 該面兩個邊的方向，給鏡子用
    faces.push({ i, n: NORMAL[f], a: STICKERS[o + 1].pos.map((v, k) => v - STICKERS[o].pos[k]), b: STICKERS[o + 3].pos.map((v, k) => v - STICKERS[o].pos[k]) });
    el.append(face);
  }
  cubeEl.append(el); cubies.push({ el, faces, p: [x, y, z] });
}
const rest = () => cubies.forEach(c => c.el.style.transform = at3(c.p));

/* ── 鏡子：左、後、下各一面，做法參考 cube-solver ──
   每面鏡子是一張平貼在鏡面上的畫布，畫出方塊沿鏡面方向看過去的樣子，所以每格都是完整的正方形。
   視角轉到能直接看見某一面時，對應的鏡子換到對面，讓六面隨時都看得到。 */
const DIST = 5.2, HALF = 2.3, PX = 100; // 鏡面到方塊中心的距離、鏡面半邊長（單位：一小塊）；畫布每單位像素
const OPP = f => FACES[(FACES.indexOf(f) + 3) % 6], SIDE_NAME = { U: '上', L: '左', F: '前', R: '右', B: '後', D: '下' }, sideText = f => `${SIDE_NAME[f]}(${f})`;
const minus = (a, b) => a.map((v, i) => v - b[i]);
const glass = ['L', 'B', 'D'].map(face => { const el = document.createElement('canvas'); el.className = 'mirror'; el.width = el.height = HALF * 2 * PX; cubeEl.append(el); return { el, face }; });
// face = 鏡子照的那一面；鏡面本身朝向方塊，所以橫、直方向取自對面那一面的格子排列
function place(m) {
  const n = NORMAL[m.face], base = Cube.FACES.indexOf(OPP(m.face)) * 9;
  m.right = minus(STICKERS[base + 5].pos, STICKERS[base + 4].pos); m.down = minus(STICKERS[base + 7].pos, STICKERS[base + 4].pos);
  m.el.style.transform = `${at3(n.map(v => v * DIST))} ${FACE_CSS[OPP(m.face)]}`;
}
glass.forEach(place);
// 直接看得到的三面（鏡子的對面）各罩一片透明外框，寫上那一面的名稱。名稱放在遠離視線的角落，不擋貼紙
const PANE = 2; // 外框到中心的距離，也是外框的半邊長（單位：一小塊），和 style.css 的 .pane 一致
const panes = glass.map(() => { const el = document.createElement('div'), name = document.createElement('span'); el.className = 'pane'; el.setAttribute('aria-hidden', 'true'); el.append(name); cubeEl.append(el); return { el, name }; });
// F2L 的位置號碼 1 到 10，寫在外框的邊上，固定在空間裡：1 是右前方的角塊槽，2 是邊塊槽，3 到 10 是上層一圈
const COORD = ['DFR', 'FR', 'URF', 'UR', 'UBR', 'UB', 'ULB', 'UL', 'UFL', 'UF'];
const coords = COORD.map((_, i) => { const el = document.createElement('span'); el.className = 'coord'; el.hidden = true; el.textContent = i + 1; el.setAttribute('aria-hidden', 'true'); cubeEl.append(el); return el; });
// 目標位置的虛線方框：現在要找的塊做完這一小步會到的格子。它固定在空間裡，轉層的時候不動，整顆轉動時才跟著轉
const spots = [0, 1, 2].map(() => { const el = document.createElement('span'); el.className = 'spot'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); cubeEl.append(el); return el; });
let spotCells = [];
const cellFace = Object.fromEntries(cubies.flatMap(c => c.faces.filter(f => f.i >= 0).map(f => [f.i, { ...f, p: c.p }])));
const placeSpots = (turn = '') => spots.forEach((el, k) => { const i = spotCells[k]; el.hidden = i === undefined; if (!el.hidden) el.style.transform = `${turn} ${at3(STICKERS[i].pos)} ${FACE_CSS[STICKERS[i].face]} translateZ(calc(var(--u)*.52))`; });
function placeCoords(eye) {
  const seen = f => Cube.dot(eye, NORMAL[f]) > 0, up = seen('U'), k = [0, 1, 2];
  COORD.forEach((name, i) => {
    const sides = [...name].filter(f => f !== 'U' && f !== 'D'), away = sides.filter(f => !seen(f)), slot = i < 2;
    // 先在方塊邊緣找到要標的點：看得到的邊就在邊上，背對視線的邊往外挪到方塊旁邊
    const out = !away.length ? '' : away.find(f => f === 'L' || f === 'R') || away[0], p = [0, slot ? (i ? 0 : out ? -1 : -1.75) : up ? 1.5 : 1.4, 0];
    for (const f of sides) k.forEach(a => p[a] += NORMAL[f][a] * (f === out ? 1.9 : out && !slot && up ? 1 : 1.5));
    const hide = slot ? away.length === 2 : !up && away.length === sides.length;
    // 再沿著視線推到外框前面，所以看起來會對準那一格，又不會被外框的線切到；字永遠正對著人
    coords[i].classList.toggle('off', hide); coords[i].style.transform = `${at3(p.map((v, a) => v + eye[a] * 1.2))} rotateY(${-ry}deg) rotateX(${-rx}deg)`;
  });
}
function frame(eye) {
  placeCoords(eye);

  glass.forEach((m, i) => {
    const { el, name } = panes[i], f = OPP(m.face);
    if (el.dataset.f !== f) { el.dataset.f = f; name.textContent = sideText(f); el.style.transform = `${at3(NORMAL[f].map(v => v * PANE))} ${FACE_CSS[f]}`; }
    el.classList.toggle('right', Cube.dot(eye, m.right) < 0); el.classList.toggle('low', Cube.dot(eye, m.down) < 0);
  });
}
let twist = null; // 動畫中：{n 軸, deg 角度, has(位置)}
function reflect() {
  if (!mirrors) return;
  const t = twist && -twist.deg * Math.PI / 180;
  const rot = v => { const k = Cube.dot(v, twist.n), c = Cube.cross(twist.n, v); return v.map((x, i) => x * Math.cos(t) + c[i] * Math.sin(t) + twist.n[i] * k * (1 - Math.cos(t))); };
  // 每顆小方塊的六個面：中心、法線、兩個邊的方向
  const faces = cubies.flatMap(c => { const r = twist?.has(c.p) ? rot : v => v; const p = r(c.p); return c.faces.map(f => ({ p, i: f.i, n: r(f.n), a: r(f.a), b: r(f.b) })); });
  for (const m of glass) {
    const g = m.el.getContext('2d'), n = NORMAL[m.face], size = HALF * 2 * PX;
    g.clearRect(0, 0, size, size);
    const quad = (f, h) => { // 半邊長 h 的方格投影到鏡面
      g.beginPath();
      for (const [s, u] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = f.p.map((v, k) => v + f.n[k] / 2 + (f.a[k] * s + f.b[k] * u) * h); g.lineTo((Cube.dot(q, m.right) + HALF) * PX, (Cube.dot(q, m.down) + HALF) * PX); }
      g.closePath();
    };
    const seen = faces.filter(f => Cube.dot(f.n, n) > .01).sort((a, b) => Cube.dot(a.p, n) - Cube.dot(b.p, n));
    for (const f of seen) {
      quad(f, .505); g.fillStyle = '#15090f'; g.fill();
      if (f.i < 0) continue;
      const b = stickerEl[f.i]; quad(f, .43); g.fillStyle = g.strokeStyle = COLOR[b.dataset.c]; g.fill();
      const X = (Cube.dot(f.p, m.right) + HALF) * PX, Y = (Cube.dot(f.p, m.down) + HALF) * PX, text = b.textContent;
      if (text && Cube.dot(f.n, n) > .7) { g.save(); g.fillStyle = darkCell(b.dataset.c) ? '#fff' : '#15090f'; g.font = `700 ${markSize(text) * PX}px Rubik,"Noto Sans TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, X, Y + 4); g.restore(); }
      if (b.classList.contains('on') && text) { for (const [w, color] of [[12, '#15090f'], [6, '#fff']]) { quad(f, .37); g.lineWidth = w; g.strokeStyle = color; g.stroke(); } }
      else if (b.classList.contains('on')) { for (const [r, color] of [[.27, '#15090f'], [.24, '#fff'], [.17, '#15090f']]) { g.beginPath(); g.arc(X, Y, r * PX, 0, 7); g.fillStyle = color; g.fill(); } }
    }
    for (const i of spotCells) { // 目標位置
      const c = cellFace[i], r = twist?.whole ? rot : v => v, f = { p: r(c.p), n: r(c.n), a: r(c.a), b: r(c.b) }; if (Cube.dot(f.n, n) <= .7) continue;
      quad(f, .4); g.lineWidth = 15; g.strokeStyle = '#15090f'; g.stroke(); g.setLineDash([16, 10]); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([]);
    }
    g.fillStyle = getComputedStyle(m.el).color; g.font = '700 46px "Noto Sans TC",sans-serif'; g.textBaseline = 'top'; g.fillText(sideText(m.face), 14, 'UD'.includes(m.face) ? size - 58 : 12); // 下面的左上角會被方塊擋住
  }
}
const COLOR = { U: '#ffd500', R: '#ff7a00', F: '#00a651', D: '#fff', L: '#d3122a', B: '#0a4fd0', '.': '#8d7f86' };
// 點到鏡子裡的哪一格
function mirrorCell(e) {
  const m = glass.find(x => x.el === e.target); if (!m) return;
  const k = m.el.offsetWidth / (HALF * 2), c = Math.round(e.offsetX / k - HALF), r = Math.round(e.offsetY / k - HALF);
  if (Math.abs(c) > 1 || Math.abs(r) > 1) return;
  const p = NORMAL[m.face].map((v, i) => v + m.right[i] * c + m.down[i] * r + 0);
  return STICKERS.findIndex(s => s.face === m.face && s.pos.every((v, i) => v === p[i]));
}
function look() {
  cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  const a = ry * Math.PI / 180, b = rx * Math.PI / 180, eye = [-Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)];
  let moved = false;
  for (const m of glass) if (Cube.dot(eye, NORMAL[m.face]) > .08) { m.face = OPP(m.face); place(m); moved = true; }
  if (moved) reflect();
  frame(eye);
}
// 依舞台大小決定方塊大小，並把方塊（連同鏡子）擺在正中央
function fit() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight, u = mirrors ? Math.min(w / 11.4, h / 11.8) : Math.min(w / 5.9, h / 6.1, 104);
  cubeEl.style.setProperty('--u', u + 'px'); cubeEl.style.left = w / 2 + 'px'; cubeEl.style.top = h / 2 - (mirrors ? u * .55 : 0) + 'px';
}
function setMirrors(on) {
  mirrors = on; $('stage').classList.toggle('mirrors', on); [...glass, ...panes].forEach(m => m.el.hidden = !on);
  $('mirror').textContent = on ? '收起鏡子' : '顯示鏡子'; $('mirror').setAttribute('aria-pressed', on);
  [rx, ry] = home(); fit(); look(); reflect();
}
const stageSize = new ResizeObserver(fit); stageSize.observe($('stage'));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reflect);
const themeWatch = new MutationObserver(reflect); themeWatch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
rest();

// F2L 九宮格那幾關：要放的角塊寫 1、邊塊寫 2，上層其他塊變灰。混合辨認的題目和真的方塊一樣，看過提示才標
const pairOf = s => ({ [Cube.sort('D' + s[22] + s[13])]: '1', [Cube.sort(s[22] + s[13])]: '2' });
const digits = (s, names) => { const at = {}; for (const n of [...Cube.CORNERS, ...Cube.EDGES]) { const d = names[Cube.pieceAt(s, n)]; if (d) Cube.cells(n).forEach(i => at[i] = d); } return at; };
function pairView() {
  if (tab === 'learn' && lesson) { // 進階解法的 F2L：標 1、2 和位置號碼，其他塊保留原色，好和手上的方塊對照
    const st = lesson.steps[currentStep()]; if (method === 'basic' || st?.stage !== 2 || st.focus.length !== 2) return null;
    return { at: digits(state, { [st.focus[0]]: '1', [st.focus[1]]: '2' }), dim: new Set() };
  }
  if (!inCourse() || !level().pair || (course.mode === 'drill' && level().rounds[drill.round]?.bare && !drill.seen)) return null;
  const at = digits(state, pairOf(course.mode === 'demo' ? lesson.start : course.mode === 'drill' ? drill.start : examples[0].state)), dim = new Set();
  for (const n of [...Cube.CORNERS, ...Cube.EDGES]) if (Cube.pieceAt(state, n).includes('U')) Cube.cells(n).forEach(i => dim.add(i));
  const hide = nowPart()?.hide; if (hide) for (const i in at) if (at[i] === `${hide}`) at[i] = '藏'; // 數格子那一關：躲到後面的那一塊
  return { at, dim };
}
// 現在這一步要把 1、2 轉到的位置
const goalSpots = () => nowPart()?.to || [];
function nowPart() {
  const demo = tab === 'learn' || course.mode === 'demo', h = !demo && course.mode === 'drill' && drill.hint, parts = demo ? lesson.steps[currentStep()]?.parts : h?.open ? h.step.parts : null; if (!parts) return null;
  let at = demo ? pos - lesson.bounds[currentStep()] : Course.along(h.start, h.moves, state).at; if (at < 0) return null;
  for (const p of parts) { if (at < p.moves.length) return p; at -= p.moves.length; } return null;
}
// 現在畫面上講的是哪一小步：{from 開始時的方塊, step}
function stepNow() {
  if (tab === 'learn' || (inCourse() && course.mode === 'demo')) { const k = currentStep(), step = lesson?.steps[k]; return step && { from: Cube.apply(lesson.start, lesson.flat.slice(0, lesson.bounds[k]).map(x => x.move)), step }; }
  if (!inCourse()) return null;
  return course.mode === 'drill' ? drill.hint && { from: drill.hint.start, step: drill.hint.step } : course.look;
}
// 這一小步的標記：on 是要看的格子（圓點），to 是它們要去的位置（虛線框）。
// 用中心的方向對照，所以途中整顆轉過，或沒照著做，位置都正確
const spotOf = Object.fromEntries([...Cube.CORNERS, ...Cube.EDGES].flatMap(n => Cube.cells(n).map(i => [i, n])));
function targets() {
  const now = stepNow(), none = { on: [], to: [] }; if (!now) return none;
  const { from, step } = now, moves = parts => parts.flatMap(q => q.moves), places = Object.keys(Cube.POS);
  if (step.focus.length === 1) { // 找一塊：整塊標圓點（paint 會畫），框是做完這一小步的位置
    const end = Cube.apply(from, moves(step.parts)), there = Cube.apply(end, Cube.turnsTo(end, state[4], state[22])), at = places.find(n => Cube.pieceAt(there, n) === step.focus[0]);
    return at ? { on: [], to: Cube.cells(at) } : none;
  }
  if (!step.aim) return none;
  // 看圖形：框是擺好的位置。只在擺的時候標，開始做公式就收起來
  const ready = Cube.apply(from, moves(step.parts.slice(0, -1))), upright = Cube.apply(state, Cube.turnsTo(state, ready[4], ready[22]));
  if (!['', 'U', 'U2', "U'"].some(u => Cube.apply(upright, u).join('') === ready.join(''))) return none;
  const turned = Cube.apply([...Array(54).keys()], Cube.turnsTo(ready, state[4], state[22]));
  return { to: step.aim.map(a => turned.indexOf(a)), on: step.aim.map(a => { const piece = Cube.pieceAt(ready, spotOf[a]); return Cube.cells(places.find(n => Cube.pieceAt(state, n) === piece)).find(i => state[i] === ready[a]); }) };
}
const legend = st => st?.focus.length === 1 ? '圓點是要找的塊，虛線框是它要去的位置。' : st?.aim ? '圓點是要看的格子，虛線框是要擺到的位置。擺好、開始做公式後，標記就會收起來。' : '';
// 中層邊塊只看邊塊，所以只標 2、4、6、8、10
const edgeCoords = () => tab === 'learn' ? !!lesson && method === 'basic' && lesson.steps[currentStep()]?.stage === 3 : inCourse() && (!!level().insert || (level().kind === 'review' && course.mode !== 'read' && stageNow() === 3));
function drawCoords(pair) {
  const edges = !pair && edgeCoords(), goal = pair || edges ? goalSpots() : [];
  coords.forEach((el, i) => { el.hidden = !(pair || (edges && i % 2 && !(i === 1 && onLeft()))); // 左手版放進左前方，那裡沒有編號
    el.classList.toggle('goal', i > 1 && goal.includes(i + 1)); });
}
function paint() {
  const pair = pairView(); drawCoords(pair); const mark = pair ? { on: [], to: [] } : targets(); spotCells = mark.to; placeSpots();
  const look = tab === 'learn' && lesson ? lesson.steps[currentStep()]?.focus || [] : inCourse() ? courseFocus() : [], focus = new Set(mark.on);
  if (look.length) for (const n of [...Cube.CORNERS, ...Cube.EDGES, ...FACES]) { const ids = n.length > 1 ? Cube.cells(n) : [FACES.indexOf(n) * 9 + 4]; if (look.includes(Cube.sort(ids.map(i => state[i])))) ids.forEach(i => focus.add(i)); }
  state.forEach((c, i) => { const el = stickerEl[i], text = pair ? pair.at[i] || '' : inCourse() ? '' : marks[i]; el.dataset.c = pair?.dim.has(i) ? '.' : c; el.textContent = text; el.style.setProperty('--k', markSize(text)); el.classList.toggle('on', focus.has(i) || (tab === 'fill' && badCells.includes(i))); });
  reflect();
}
// 播放一個轉法的動畫，結束後才更新狀態
function animate(move, ms) {
  const { n, has } = Cube.LAYERS[move[0]];
  const t = Cube.times(move), deg = t === 3 ? -90 : 90 * t, whole = 'xyz'.includes(move[0]), moving = cubies.filter(c => has(c.p));
  const finish = () => { twist = null; spin([move]); rest(); paint(); };
  if (calm.matches || document.hidden) { finish(); return Promise.resolve(); }
  animating = true;
  return new Promise(ok => {
    const t0 = performance.now(), dur = ms * (t === 2 ? 1.4 : 1);
    const frame = now => {
      const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2;
      if (k < 1) {
        moving.forEach(c => c.el.style.transform = `rotate3d(${n[0]},${-n[1]},${n[2]},${deg * e}deg) ${at3(c.p)}`);
        if (whole) placeSpots(`rotate3d(${n[0]},${-n[1]},${n[2]},${deg * e}deg)`);
        twist = { n, deg: deg * e, has, whole }; reflect();
        requestAnimationFrame(frame);
      } else { finish(); animating = false; ok(); }
    };
    requestAnimationFrame(frame);
  });
}

/* ── 拖曳：貼紙＝轉那一層（自由轉動），其他地方＝換視角；填色時點貼紙＝上色 ── */
let drag = null;
// 方塊座標的方向 → 螢幕方向（忽略透視）
function toScreen([x, y, z]) {
  const a = ry * Math.PI / 180, b = rx * Math.PI / 180, X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a);
  return [X, -y * Math.cos(b) - Z * Math.sin(b)];
}
$('stage').addEventListener('pointerdown', e => {
  if (e.target.closest('button') || drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, i: e.target.dataset?.i, cell: mirrorCell(e), moved: false, whole: e.button === 2 || (e.button === 0 && e.ctrlKey) }; // 右鍵（Mac 可用 Ctrl 加左鍵）是整顆轉動
  $('stage').setPointerCapture(e.pointerId);
});
$('stage').addEventListener('contextmenu', e => e.preventDefault());
$('stage').addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 10) return;
  if (!drag.moved && (tab === 'free' || canDrill() || canPlay()) && drag.i) {
    const s = STICKERS[drag.i]; let best = null;
    for (const f of FACES) {
      const a = NORMAL[f]; if (Cube.dot(a, s.normal)) continue;
      const v = toScreen(Cube.cross(s.normal, a)), score = (v[0] * dx + v[1] * dy) / (Math.hypot(...v) || 1);
      if (!best || score > best.score) best = { score, f, side: Cube.dot(s.pos, a) };
    }
    if (drag.whole || best.side) {
      const whole = drag.whole; drag = null;
      (tab === 'free' ? doFree : canDrill() ? drillTurn : playTurn)(whole ? { R: 'x', L: "x'", U: 'y', D: "y'", F: 'z', B: "z'" }[best.f] : best.side > 0 ? best.f : FACES[(FACES.indexOf(best.f) + 3) % 6] + "'");
      return;
    }
  }
  drag.moved = true;
  ry += (e.clientX - drag.x) * .5; rx = Math.max(-80, Math.min(80, rx - (e.clientY - drag.y) * .5));
  drag.x = e.clientX; drag.y = e.clientY; look();
});
$('stage').addEventListener('pointerup', () => { const i = drag?.i ?? drag?.cell; if (drag && !drag.moved && !drag.whole && i >= 0) { if (tab === 'fill') fillCell(+i); else if (inCourse()) answer(+i); } drag = null; });
$('stage').addEventListener('pointercancel', () => drag = null);
$('view').onclick = async () => {
  if (animating || running) return;
  [rx, ry] = home(); look();
  if (tab === 'free') for (const m of Cube.turnsTo(state, hold.top, hold.front)) await doFree(m); // 整顆轉過的話也轉回來
};
$('mirror').onclick = () => { setMirrors(!mirrors); save(); };

/* ── 自由轉動 ── */
for (const [id, names] of [['layers', 'RUFLDB'], ['wholes', 'xyz']]) $(id).innerHTML = ['', "'", '2'].flatMap(s => [...names].map(f => `<button data-m="${f + s}" aria-label="${f + s}，${say(f + s)}" title="${say(f + s)}">${f + s}</button>`)).join('');
let running = false, freeKey = ''; // running：正在照公式轉；freeKey：離開這一頁時的狀態
async function doFree(move, auto) {
  if (animating || (running && !auto)) return;
  sample = false; freeLog.push(move); await animate(move, 220); save(); drawFree();
}
$('moves').onclick = e => e.target.dataset.m && doFree(e.target.dataset.m);
$('undo').onclick = async () => { if (animating || running || !freeLog.length) return; await animate(Cube.invert(freeLog.pop()), 220); save(); drawFree(); };
// 開始轉之前的樣子，「回到開始的樣子」會用到
let base = null;
const freeId = () => state.join('') + marks.join('|');
const setFree = () => { sample = false; freeLog = []; paint(); save(); drawFree(); };
const freshCube = moves => { // 換一顆沒有標記的方塊；原本有標記或灰色格的，留在填色頁可以復原
  if (animating || running) return;
  const lost = custom(); if (lost) fillLog.push(shot());
  $('seqmsg').className = ''; $('seqmsg').textContent = lost ? '原本有標記或灰色格的方塊，可以到「填入我的方塊」按「復原一步」找回來。' : '';
  state = Cube.apply(solved(), moves); marks = Array(54).fill(''); base = shot(); setFree();
};
$('reset').onclick = () => freshCube([]);
$('random').onclick = () => { // 有標記或灰色格時，打亂的是這顆方塊本身
  if (!custom()) return freshCube(Cube.scramble());
  if (animating || running) return; $('seqmsg').textContent = ''; spin(Cube.scramble()); setFree();
};
$('tobase').onclick = () => { if (animating || running) return; $('seqmsg').textContent = ''; state = base.s.slice(); marks = base.m.slice(); setFree(); };
// 「照公式轉」只有一個文字框，在自由轉動和兩門課程之間搬動，公式和取的名字到處都能接著用。
// 轉過的步驟記在目前這顆方塊的紀錄裡：自由轉動、練習中的題目，或課程裡隨意轉的方塊
let playLog = [];
const moveLog = () => tab === 'free' ? freeLog : canDrill() ? drill.log : playLog;
const redraw = () => tab === 'free' ? drawFree() : inCourse() && drawCourse();
async function boxTurn(m) {
  if (tab === 'free') return doFree(m, true);
  if (canDrill()) return drillTurn(m, true, 220); // 練習中照樣判定過關
  playLog.push(m); await animate(m, 220);
}
function placeBox() {
  const box = $('scramble'), here = $(inCourse() ? 'p-course' : 'p-free');
  if (box.parentNode !== here) { if (inCourse()) $('drill').after(box); else here.querySelector('.main').before(box); $('examples').open = !inCourse(); $('seqmsg').className === 'bad' && preview(); }
  box.hidden = inCourse() && level().kind === 'timer';
  $('seqnote').textContent = !inCourse() ? '' : canDrill() ? '公式會直接轉這一題的方塊，做對就過關。' : '公式會轉 3D 方塊，可以隨意試。按「復原」就會轉回去。';
}
const drawRuns = () => { const log = moveLog(); if (!running) runs = runs.filter(r => r.log === log && r.at < log.length); $('unrun').disabled = running || !runs.length; $('run').disabled = running || (inCourse() && (playing || !!drill?.auto)); };
$('scramble').onsubmit = async e => {
  e.preventDefault(); if (animating || running || (inCourse() && (playing || drill?.auto))) return;
  const msg = $('seqmsg');
  try {
    const { moves, vars } = Cube.program($('seq').value);
    if (!moves.length) { const n = [...vars.keys()].pop(); throw new Error(n ? `已經定義 ${n}，但還沒有要執行的公式。請在下面加一行寫 ${n}。` : "請先輸入公式，例如 R U R' U'。"); }
    preview(); if (inCourse() && course.mode === 'demo') { course.mode = 'read'; course.look = null; course.pick = -1; playLog = []; draw(); } // 示範到一半就輸入公式：從目前的樣子接著轉
    const log = moveLog(), d = canDrill() ? drill : null; runs.push({ log, at: log.length }); if (log === freeLog) typed.push({ log, at: log.length, moves, text: $('seq').value.trim() });
    if (moves.length > 40) { if (d) { d.t0 ??= performance.now(); d.note = ''; } spin(moves); log.push(...moves); sample = false; paint(); if (d) settle(); save(); redraw(); }
    else { running = true; redraw(); for (const m of moves) { if (moveLog() !== log) break; await boxTurn(m); } }
  } catch (err) { msg.className = 'bad'; msg.textContent = err.message; }
  finally { running = false; save(); redraw(); }
};
// 復原：把最近一次「執行」整段轉回去（之後又手動轉的也一起），再按一次就復原更早的那一次
let runs = []; // {log 當時的紀錄, at 執行前的長度}
$('unrun').onclick = async () => {
  if (animating || running || !runs.length) return;
  const { log, at } = runs.pop(), back = log.slice(at).reverse().map(Cube.invert);
  if (back.length > 40) { spin(back); log.length = at; paint(); }
  else { running = true; for (const m of back) { if (log !== moveLog()) break; await animate(m, 160); log.pop(); } running = false; }
  save(); redraw();
};
// 邊打字邊顯示步數、展開結果和 order；還沒打完時只用灰字提醒，按「執行」才用紅字
const counted = moves => { const turns = moves.filter(m => !'xyz'.includes(m[0])).length, spins = moves.length - turns; return `${turns} 步${spins ? `，另有整顆轉動 ${spins} 次` : ''}`; };
function preview() {
  const msg = $('seqmsg'), text = $('seq').value, wasOpen = !!$('orders').querySelector('details')?.open; msg.className = ''; msg.textContent = ''; $('orders').innerHTML = '';
  try {
    const { moves, vars } = Cube.program(text), names = [...vars]; if (!moves.length && !names.length) return;
    const clash = names.map(([n]) => n).filter(n => /^[URFDLBMSErludfbxyz]$/.test(n));
    if (moves.length) msg.textContent = `共 ${counted(moves)}${/[(（^＾=＝-]/.test(text) ? `：${moves.slice(0, 60).join(' ')}${moves.length > 60 ? ' …' : ''}` : ''}`;
    if (clash.length) msg.textContent += `${moves.length ? '。' : ''}注意：定義之後，${clash.join('、')} 代表你的公式，不是原本的轉法。`;
    const [label, main] = moves.length ? ['', moves] : names.at(-1), o = Cube.order(main);
    const line = r => r.order === 1 ? '做完等於沒有轉動（order = 1）' : `重複 <b>${r.order}</b> 次會恢復原狀`;
    $('orders').innerHTML = (moves.length ? names : names.slice(0, -1)).map(([n, m]) => `<p>${esc(n)}：${counted(m)}，order = ${Cube.order(m).order}</p>`).join('') +
      `<p class="big">${label ? `${esc(label)}：` : ''}${line(o)}</p>` + (o.cycles.length ? `<details${wasOpen ? ' open' : ''}><summary>看 order 怎麼算</summary><div class="scroll"><table><thead><tr><th>循環</th><th>長度</th><th>繞一圈後</th><th>需要次數</th></tr></thead><tbody>${o.cycles.map(c =>
        `<tr><td>${c.type} ${c.places.join(' → ')}</td><td>${c.places.length}</td><td>${c.turned ? (c.type === '角塊' ? '有扭轉' : '有翻面') : '方向正確'}</td><td>${c.turned ? `${c.places.length} × ${c.type === '角塊' ? 3 : 2} = ` : ''}${c.need}</td></tr>`).join('')}</tbody></table></div>
        <p>最小公倍數 (${o.cycles.map(c => c.need).join(', ')}) = ${o.order}</p><p class="goal">位置用面的代號表示，例如 URF 是上、右、前交會的角。每個循環最後一個會回到第一個。</p></details>` : '');
  } catch (err) { msg.className = 'goal'; msg.textContent = `還不能計算。${err.message}`; }
}
$('seq').oninput = () => { fileMsg(''); preview(); save(); };
/* 公式檔：純文字，和 cube-solver 的打亂序列檔（.cubeseq）相同，兩邊可以互相開。
   claude.ai 只允許下載常見的副檔名，所以在那裡存成 .cubeseq.txt；cube-solver 也能開 .txt。 */
const SEQ = '.cubeseq', fileMsg = (t, bad) => { $('filemsg').textContent = t; $('filemsg').className = bad ? 'bad' : 'goal'; };
const seqName = () => $('seqname').value.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').replace(/(\.cubeseq|\.txt)+$/i, '').replace(/^\.+/, '') || '公式';
$('seqname').onchange = () => save();
$('seqname').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('seqsave').click(); } }; // 不要送出表單去轉方塊
$('seqsave').onclick = async () => {
  const text = $('seq').value; if (!text.trim()) return fileMsg('文字框是空的，沒有可以儲存的公式。', true);
  const local = !window.claude?.use, filename = seqName() + SEQ + (local ? '' : '.txt');
  if (downloads) try { await downloads.save({ filename, data: text }); return fileMsg(`已儲存：${filename}`); } catch (err) {
    if (err?.code === 'declined') return fileMsg('沒有儲存。');
    if (err?.code === 'rate_limited') return fileMsg('剛才的儲存還沒結束，請稍等再試一次。', true);
  }
  if (local) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return fileMsg(`已儲存：${filename}`); }
  // 沒有登入的訪客不能下載檔案：改成複製文字
  let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { $('seq').select(); try { ok = document.execCommand('copy'); } catch { /* 只能請使用者自己複製 */ } }
  fileMsg(ok ? `這裡不能下載檔案，已改為複製文字。請貼到記事本，存成 ${seqName()}${SEQ}。` : '這裡不能下載檔案。請複製文字框的內容，貼到記事本儲存。', !ok);
};
function fillSeq(text) { // 用「輸入」的方式取代，才能按 Ctrl+Z 找回原本的文字；回傳原本有沒有別的文字
  const box = $('seq'), had = box.value.trim() && box.value !== text; box.focus(); box.select();
  if (!(text ? document.execCommand('insertText', false, text) : document.execCommand('delete')) || box.value !== text) box.value = text;
  box.setSelectionRange(0, 0); box.scrollTop = 0; return had;
}
$('seqload').onclick = () => $('seqpick').click();
$('seqpick').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (f.size > 1000000) throw new Error(`檔案太大，不像是公式：${f.name}`);
    let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer()).replace(/\r\n?/g, '\n'); } catch { throw new Error(`不是 UTF-8 文字檔：${f.name}`); }
    if (text.includes('\0')) throw new Error(`不是文字檔：${f.name}`);
    const had = fillSeq(text); $('seqname').value = f.name.replace(/(\.cubeseq|\.txt)+$/i, '').slice(0, 60);
    preview(); fileMsg(`已載入：${f.name}。按「執行」方塊才會轉。${had ? '要找回原本的文字，請在文字框按 Ctrl+Z。' : ''}`); save();
  } catch (err) { fileMsg(err.message, true); }
};
$('seq').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('scramble').requestSubmit(); } };
$('seqclear').onclick = () => { $('seq').value = ''; fileMsg(''); preview(); save(); $('seq').focus(); };
$('samples').onclick = e => { if (e.target.matches('button')) { $('seq').value = e.target.dataset.text || e.target.textContent; preview(); save(); } };
// 輸入框高度：滑鼠拖右下角；觸控螢幕沒有那個角，改拖下面的橫條
const setBox = h => $('seq').style.height = Math.max(64, Math.min(900, h)) + 'px';
$('grip').onpointerdown = e => { const y = e.clientY, h = $('seq').offsetHeight; $('grip').setPointerCapture(e.pointerId); $('grip').onpointermove = m => setBox(h + m.clientY - y); };
$('grip').onpointerup = $('grip').onpointercancel = () => { $('grip').onpointermove = null; save(); };
$('grip').onkeydown = e => { const d = { ArrowDown: 24, ArrowUp: -24 }[e.key]; if (d) { e.preventDefault(); setBox($('seq').offsetHeight + d); save(); } };
$('seq').onpointerup = () => save();
const drawFree = () => { $('hold').textContent = holdText(state); drawRuns(); $('undo').disabled = !freeLog.length; $('tobase').disabled = !base || (base.s.join('') + base.m.join('|') === freeId());
  const ready = Cube.check(state).ok; document.querySelector('#p-free .main').disabled = !ready || Cube.isSolved(state);
  $('freenote').textContent = ready ? '' : state.includes('.') ? '有灰色格的方塊可以自由轉動，要填滿才能教你還原。' : '這個方塊的顏色填得不對，可以自由轉動，但不能還原。'; };

/* ── 填色 ── */
$('palette').innerHTML = [...FACES].map(f => `<button role="radio" data-c="${f}" id="pal-${f}">${ZH[f]}<small></small></button>`).join('') + '<button role="radio" data-c="." id="pal-none" aria-label="清空單一格">清空<small>單格</small></button>';
$('palette').onclick = e => { const b = e.target.closest('button'); if (b) { color = b.dataset.c; drawFill(); } };
const NET = { U: [1, 2], L: [2, 1], F: [2, 2], R: [2, 3], B: [2, 4], D: [3, 2] }, NAME = { U: '上', L: '左', F: '前', R: '右', B: '後', D: '下' };
$('net').innerHTML = Object.entries(NET).map(([f, [r, c]]) => `<div class="face" style="grid-area:${r}/${c}">${Array.from({ length: 9 }, (_, k) =>
  `<button data-n="${FACES.indexOf(f) * 9 + k}" ${k === 4 ? 'disabled' : ''}>${k === 4 ? NAME[f] : ''}</button>`).join('')}</div>`).join('');
// 填色頁的一步：顏色、標記和下一個數字，「復原一步」一起還原
const shot = () => ({ s: state.slice(), m: marks.slice(), n: nextNo });
const turned = ({ s, m, n }) => { const t = Cube.turnsTo(s, hold.top, hold.front); return { s: Cube.apply(s, t), m: Cube.apply(m, t), n }; };
let marking = false, tool = 'number', nextNo = 1, stroke = null, needText = false; // marking：正在加標記；stroke：這一筆拖過的格子
const cleanMark = t => [...String(t ?? '').replace(/[\x00-\x1f\x7f]/g, '').trim()].slice(0, 4).join('');
function markCell(i, log) {
  const text = cleanMark($('marktxt').value), v = tool === 'number' ? String(nextNo) : tool === 'text' ? text : '';
  if (tool === 'text' && !text) { needText = true; drawFill(); return; }
  if (stroke?.has(i) || marks[i] === v) return;
  if (log) fillLog.push(shot());
  stroke?.add(i); sample = false; marks = marks.slice(); marks[i] = v; if (tool === 'number') nextNo = Math.min(999, nextNo + 1); drawFill(); save();
}
$('fillmode').onclick = e => { const m = e.target.dataset.mode; if (m) { marking = m === 'mark'; drawFill(); } };
$('marktools').onclick = e => { const t = e.target.dataset.tool; if (t) { tool = t; drawFill(); if (t === 'text') $('marktxt').focus(); } };
$('nextno').oninput = () => { const n = Math.floor(+$('nextno').value); if ($('nextno').value !== '' && n >= 0 && n <= 999) nextNo = n; };
$('nextno').onchange = () => drawFill();
for (const n of [0, 1]) $('from' + n).onclick = () => { nextNo = n; drawFill(); };
$('marktxt').oninput = () => { needText = false; drawFill(); };
$('markclear').onclick = () => { fillLog.push(shot()); marks = Array(54).fill(''); drawFill(); save(); };
function fillCell(i, log = true) {
  if (marking) return markCell(i, log);
  if (i % 9 === 4 || state[i] === color) return;
  if (log) fillLog.push(shot());
  sample = false; state = state.slice(); state[i] = color; drawFill(); save();
}
let brush = false; // 按住拖曳可連續上色
$('net').addEventListener('pointerdown', e => { const n = e.target.dataset.n; if (n && !e.target.disabled) { brush = true; stroke = new Set(); fillLog.push(shot()); fillCell(+n, false); } });
$('net').addEventListener('pointermove', e => { if (!brush) return; const n = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.n; if (n) fillCell(+n, false); });
const endBrush = () => { if (!brush) return; brush = false; stroke = null; const last = fillLog.at(-1); if (last && last.s.join('') + last.m.join('|') === freeId()) { fillLog.pop(); drawFill(); } }; // 沒有改到任何格子就不佔「復原一步」
addEventListener('pointerup', endBrush); addEventListener('pointercancel', endBrush);
$('net').addEventListener('click', e => { if (e.detail === 0 && e.target.dataset.n) fillCell(+e.target.dataset.n); }); // 鍵盤
const setFill = (s, m = marks) => { fillLog.push(shot()); sample = false; state = s; marks = m; drawFill(); save(); };
$('clear').onclick = () => setFill(solved().map((c, i) => i % 9 === 4 ? c : '.'), Array(54).fill(''));
$('full').onclick = () => setFill(solved());
$('fillundo').onclick = () => { if (fillLog.length) { const b = fillLog.pop(); state = b.s; marks = b.m; nextNo = b.n; drawFill(); save(); } };
// 隨機填滿：base 是使用者自己填的部分，done 是補好的結果；結果沒被改過就可以再抽一次
let auto = null;
const bigNum = n => n < 1000000n ? n.toLocaleString() : n < 100000000n ? `約 ${Math.round(Number(n) / 10000).toLocaleString()} 萬` : n < 1000000000000n ? `約 ${(Number(n) / 1e8).toFixed(1)} 億` : `超過 ${Math.floor(Number(n / 1000000000000n)).toLocaleString()} 兆`;
$('autofill').onclick = () => {
  const again = auto?.done === state.join(''), base = again ? auto.base.split('') : state, ways = Cube.completions(base);
  if (!ways.count || !base.includes('.')) return;
  let next = ways.pick(); for (let i = 0; i < 20 && ways.count > 1n && next.join('') === state.join(''); i++) next = ways.pick();
  auto = { base: base.join(''), done: next.join(''), n: base.filter(c => c === '.').length, count: ways.count };
  if (again) { state = next; drawFill(); save(); } else setFill(next); // 重抽不另記一筆，「復原一步」直接回到自己填的樣子
};
function drawMarks() {
  const on = (box, key, v) => $(box).querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset[key] === v));
  on('fillmode', 'mode', marking ? 'mark' : 'color'); on('marktools', 'tool', tool);
  $('palette').hidden = marking; $('marker').hidden = !marking; $('marknum').hidden = tool !== 'number'; $('marktext').hidden = tool !== 'text';
  if (+$('nextno').value !== nextNo || $('nextno').value === '') $('nextno').value = nextNo;
  const ask = tool === 'text' && needText; $('marktip').className = ask ? 'bad' : 'goal'; $('marktip').textContent = ask ? '請先輸入要寫上的文字。' : { number: `點一格寫上 ${nextNo}，再點下一格就會加 1。按住拖過去可以連續編號。`, text: '點一格就寫上這段文字，最多 4 個字。', erase: '點有標記的格子，就會擦掉標記，顏色不變。' }[tool];
  $('markclear').disabled = !marks.some(Boolean);
}
function drawFill() {
  const r = Cube.check(state); badCells = r.cells;
  const again = auto?.done === state.join('');
  if (r.blank) { // 還沒填完也先看有沒有機會還原
    const ways = Cube.completions(state);
    if (ways.count) r.message += ways.count === 1n ? '剩下的只有一種填法可以還原。' : `能還原的填法有${bigNum(ways.count)}種。`;
    else { r.blank = 0; badCells = ways.cells; r.message += ways.cells.length ? '標出來的塊不可能有這種顏色組合，請再看一次。' : '但已填的顏色互相矛盾，怎麼補都不能還原，請檢查有沒有填錯。'; }
  }
  if (again) r.message = `已隨機填上 ${auto.n} 格，這是可以還原的方塊。`;
  $('autofill').disabled = !r.blank && !(again && auto.count > 1n); $('autofill').textContent = again && auto.count > 1n ? '換一種填法' : '隨機填滿空格';
  for (const f of FACES) { const b = $('pal-' + f), n = state.filter(c => c === f).length; b.setAttribute('aria-checked', f === color); b.lastChild.textContent = n + '/9'; }
  $('pal-none').setAttribute('aria-checked', color === '.');
  document.querySelectorAll('#net button').forEach(b => { const i = +b.dataset.n; b.dataset.c = state[i]; b.classList.toggle('err', badCells.includes(i)); const mid = i % 9 === 4; b.disabled = mid && !marking; b.textContent = marks[i] || (mid ? NAME[FACES[(i - 4) / 9]] : ''); b.style.setProperty('--k', markSize(b.textContent)); b.classList.toggle('mid', mid && !marks[i]); b.setAttribute('aria-label', `${NAME[FACES[Math.floor(i / 9)]]}面第 ${i % 9 + 1} 格，${ZH[state[i]] || '未填'}${marks[i] ? `，標記 ${marks[i]}` : ''}`); });
  drawMarks();
  const whole = Cube.isSolved(state); $('fillhold').textContent = holdText();
  $('fillmsg').textContent = whole && !again ? '這是完成的方塊。點格子改成你手上的顏色，或先全部清空。' : r.message; $('fillmsg').className = r.ok || r.blank ? '' : 'bad';
  $('fillgo').disabled = !r.ok || whole; $('fillsave').disabled = !state.includes('.') && (!r.ok || (whole && !custom())); $('fillundo').disabled = !fillLog.length; paint();
}

/* ── 跟著還原 ── */
function say(m) {
  const tip = { x2: '整顆方塊前後翻半圈，下面變成上面', x: '整顆方塊往後翻，前面變成上面', "x'": '整顆方塊往前翻，後面變成上面', z: '整顆方塊往右倒，左面變成上面', "z'": '整顆方塊往左倒，右面變成上面', z2: '整顆方塊往右倒兩次，下面變成上面' };
  if (tip[m]) return tip[m];
  const t = Cube.times(m), half = { U: '上層轉半圈', D: '下層轉半圈', R: '右面轉半圈', L: '左面轉半圈', F: '前面轉半圈', B: '後面轉半圈', y: '整顆方塊水平轉半圈，後面變成前面' };
  const cw = { U: '上層往左轉', D: '下層往右轉', R: '右面往上轉', L: '左面往下轉', F: '前面順時針轉', B: '後面轉一下，上緣往左', y: '整顆方塊往左轉，右面變成前面' };
  const ccw = { U: '上層往右轉', D: '下層往左轉', R: '右面往下轉', L: '左面往上轉', F: '前面逆時針轉', B: '後面轉一下，上緣往右', y: '整顆方塊往右轉，左面變成前面' };
  const WIDE = { r: '右邊兩層', l: '左邊兩層', u: '上面兩層', d: '下面兩層', f: '前面兩層', b: '後面兩層' }, SLICE = { M: ['左右之間的中層', 'L'], E: ['上下之間的中層', 'D'], S: ['前後之間的中層', 'F'] }; // 中層的方向跟著 L、D、F
  const [who, like] = WIDE[m[0]] ? [WIDE[m[0]], m[0].toUpperCase()] : SLICE[m[0]] || [];
  if (who) return t === 2 ? `${who}一起轉半圈`.replace(/中層一起/, '中層') : `${who}${SLICE[m[0]] ? '' : '一起'}${(t === 3 ? ccw : cw)[like].replace(/^(上層|下層|右面|左面|前面|後面)/, '')}`;
  return (t === 2 ? half : t === 3 ? ccw : cw)[m[0]];
}
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // 存檔的文字可能來自別人的檔案
// 教學做到第 p 個轉法時的樣子；marks 是教學開始時的標記
function goTo(p) {
  pos = Math.max(0, Math.min(p, lesson.flat.length)); const moves = lesson.flat.slice(0, pos).map(x => x.move);
  state = Cube.apply(lesson.start, moves); if (lesson.marks) marks = Cube.apply(lesson.marks, moves);
}
let method = 'basic'; // 跟著還原用哪一種解法：basic 新手、fast 進階、full 完整公式、short 步數最少
const METHOD = { basic: ['新手解法', '一次放好一塊，公式最少，慢慢來也做得完。'], fast: ['進階解法', '加速課程教的方法：F2L 九宮格，再加上兩段式 OLL 和 PLL。'], full: ['完整公式', 'F2L 之後，OLL 和 PLL 各用 1 條公式，步數較少，但要記得公式庫。'], short: ['步數最少', '由電腦盡量找最少的步數，不是照公式做，所以中間看不出規律。'] };
function teach(start, p = 0, steps) {
  hunt = null; playLog = []; steps ||= method === 'short' ? seek(start) : Records.plan(start, method).steps;
  const flat = [], bounds = [];
  steps.forEach((s, step) => { bounds.push(flat.length); s.parts.forEach((q, part) => q.moves.forEach(move => flat.push({ move, step, part }))); });
  lesson = { start, steps, flat, bounds, marks: inCourse() ? null : marks }; goTo(p | 0);
}
// 目前教學步驟：下一個要做的轉法屬於哪一步
function currentStep() { return pos < lesson.flat.length ? lesson.flat[pos].step : lesson.steps.length; }
// 點公式按鈕：點到下一步就轉給你看，點其他的就跳到那一步之前
function pick(p) { if (p === pos && !playing) $('next').click(); else jump(p); }
function jump(p) { if (animating) return; playing = false; playLog = []; goTo(p); drawPlayer(); save(); }
async function forward() {
  if (animating || pos >= lesson.flat.length) return;
  backToDemo(); drawSay(lesson.flat[pos].move, true);
  const m = lesson.flat[pos].move; await animate(m, speed); pos++;
}
$('next').onclick = async () => { if (playing || animating) return; await forward(); drawPlayer(); save(); };
$('prev').onclick = async () => { if (playing || animating || !pos) return; backToDemo(); await animate(Cube.invert(lesson.flat[pos - 1].move), speed); pos--; drawPlayer(); save(); };
$('play').onclick = async () => {
  if (playing) { playing = false; return; }
  if (animating || pos >= lesson.flat.length) return;
  const mine = lesson, id = ++ticket, end = lesson.bounds[currentStep() + 1] ?? lesson.flat.length; playing = true; runAll = false; drawPlayer();
  while (playing && id === ticket && lesson === mine && pos < end) {
    await forward(); if (pos < end) drawPlayer(); save();
    if (playing && pos < end) await new Promise(r => setTimeout(r, speed * .35));
  }
  if (id !== ticket) return;
  playing = false; if (showing()) drawPlayer();
};
// 一鍵到底：從現在的位置播到完成，每次跳 leap 步；已經完成就從頭播。leap 是 0 就直接完成
let leap = 10, runAll = false, ticket = 0; // ticket：每次開始播放換一個號碼，舊的播放看到號碼不同就停
// 播放中按別的按鈕：先停止播放，等這一步轉完再做。回傳 true 表示已經排好了
function afterTurn(act) {
  if (!playing) return animating;
  playing = false; ticket++; if (!animating) return false;
  const wait = () => animating ? setTimeout(wait, 20) : setTimeout(act, 0); wait(); return true;
}
$('allgo').onclick = async () => {
  if (playing) { playing = false; return; }
  if (animating || !lesson.flat.length) return; backToDemo();
  const mine = lesson, id = ++ticket, end = lesson.flat.length; playing = runAll = true;
  if (pos >= end) { goTo(0); drawLearn(); await new Promise(r => setTimeout(r, 500)); } else drawLearn();
  while (playing && id === ticket && lesson === mine && pos < end) {
    if (leap === 1) await forward(); else goTo(leap ? pos + leap : end);
    if (pos < end) { drawLearn(); save(); await new Promise(r => setTimeout(r, leap === 1 ? speed * .2 : 450)); }
  }
  if (id !== ticket || lesson !== mine) return;
  playing = false; if (tab === 'learn') drawLearn(); save();
};
$('leap').onchange = e => { leap = +e.target.value; save(); };
$('speed').onchange = e => { speed = +e.target.value; save(); };
const drawSay = (m, now) => { const el = $('say'); if (el) el.textContent = `${now ? '正在做' : '下一步'} ${m}：${say(m)}`; };
// 一個小步驟的公式按鈕；from 是第一個轉法的編號，at 是做到哪裡
const partsHTML = (parts, from, at) => { let p = from; return parts.map(q => `<div class="part">${q.label ? `<h3>${esc(q.label)}</h3>` : ''}<div class="chips">${q.moves.map(m => { const i = p++; return `<button data-p="${i}" class="${i < at ? 'did' : i === at ? 'now' : ''}" aria-label="${m}，${say(m)}">${m}</button>`; }).join('')}</div>${partChant(q)}</div>`).join(''); };
// 播放列同時給「跟著還原」和課程示範使用
const showing = () => tab === 'learn' || (inCourse() && course.mode === 'demo');
const drawPlayer = () => inCourse() ? drawCourse() : drawLearn();
function drawBar() {
  const over = pos >= lesson.flat.length;
  $('prev').disabled = !pos || playing; $('next').disabled = over || playing; const all = playing && runAll; // 正在播放的那顆按鈕變成「暫停」，另一顆先停用
  $('play').disabled = over || all; $('play').textContent = playing && !all ? '暫停' : '自動播放';
  $('allgo').hidden = $('leap').hidden = tab !== 'learn'; $('allgo').disabled = !lesson.flat.length || (playing && !all); $('allgo').textContent = all ? '暫停' : '一鍵到底';
}
// 從這次教學的起點算，三種解法各要幾步
let tally = {};
function lengthOf(m) {
  if (m === 'short') return found?.start === lesson.start.join('') && found.layers === layers ? found.length : null;
  const key = lesson.start.join(''); if (tally.key !== key) tally = { key };
  return tally[m] ??= turnsIn((m === method ? lesson.steps : Records.plan(lesson.start, m).steps).flatMap(s => s.parts.flatMap(p => p.moves)));
}
// 換解法時從方塊現在的樣子接著教；已經做完就回到這次的起點
$('method').onclick = e => {
  const m = e.target.closest('button')?.dataset.method; if (!m || m === method) return;
  if (afterTurn(() => pickMethod(m))) return;
  pickMethod(m);
};
function pickMethod(m) {
  method = m; if (pos >= lesson.flat.length) goTo(0); teach(state); drawLearn(); save(); $('method').querySelector('[aria-checked=true]').focus();
}
/* ── 原式：從完成的方塊開始，使用者實際執行過的公式 ── */
const told = new Map(); // 方塊代號（不管拿法）→ {text, hold}
let typed = []; // 「照公式轉」每次執行的原文：{log, at 從第幾步開始, moves, text}
const toldFor = s => told.get(Records.id([...s]));
function tell(s, formula) { const k = Records.id([...s]); told.delete(k); told.set(k, formula); if (told.size > 100) told.delete(told.keys().next().value); }
// 自由轉動時，把這次轉過的步驟寫成公式。用公式轉的保留原文，手動轉的接成一行
function note() {
  if (running || animating || !freeLog.length || state.includes('.') || Cube.isSolved(state) || !Cube.check(state).ok) return;
  const from = Cube.apply(state, freeLog.map(Cube.invert).reverse()), before = Cube.isSolved(from) ? { text: '', hold: Records.holdOf(from) } : toldFor(from);
  if (!before) return; // 不是從完成的方塊開始，不知道之前怎麼轉的
  typed = typed.filter(t => t.log === freeLog);
  const log = freeLog.slice(); while (log.length && 'xyz'.includes(log.at(-1)[0])) log.pop(); // 最後只是換個拿法，不算
  const lines = []; let hand = []; const flush = () => { if (hand.length) lines.push(hand.join(' ')); hand = []; };
  for (let i = 0; i < log.length;) {
    const t = typed.findLast(t => t.at === i && t.moves.every((m, k) => freeLog[i + k] === m));
    if (t) { flush(); lines.push(t.text); i += t.moves.length; } else hand.push(log[i++]);
  }
  flush();
  if (lines[0]?.startsWith(GENERATED)) return; // 執行電腦找的生成公式，不是使用者的原式
  const full = [before.text, ...lines].filter(Boolean).join('\n'), plain = () => [...Cube.program(before.text).moves, ...log].join(' ');
  for (const text of [() => full, plain]) { const f = { text: text(), hold: before.hold }; if (Records.tells(state, f)) return tell(state, f); } // 名稱互相衝突時，改存展開後的步驟
}
const GENERATED = '# 生成公式';
/* ── 生成公式：把還原的步驟倒過來做 ── */
const born = new Map(); // 狀態 → {moves, proven}
function known(key) {
  if (found?.start === key && found.moves.every(m => 'RUFLDB'.includes(m[0])) && !(born.get(key)?.moves.length <= found.moves.length)) born.set(key, { moves: found.moves.map(Cube.invert).reverse(), proven: found.proven && found.layers === tidy('RUFLDB') });
  return born.get(key);
}
async function generate(s, limit, live = () => true) { // live 回傳 false 就停止
  const key = s.join(''); if (s.includes('.') || !Cube.check(s).ok || Cube.isSolved(s)) return null;
  if (known(key)) return known(key);
  const job = Optimal.start(s, [...'RUFLDB'], { limit, size: 100000 }); // 證明最短的部分少找一點，先拿到解比較重要
  while (!job.done) { job.step(12); await new Promise(r => setTimeout(r)); if (!live(job)) return null; }
  if (!job.best) return null;
  if (born.size > 50) born.clear();
  born.set(key, { moves: job.best.map(Cube.invert).reverse(), proven: job.proven, least: job.least }); return born.get(key);
}
let genFor = null; // 視窗裡正在看的方塊
async function openGen() {
  if (playing && afterTurn(openGen) || animating) return; if (showing()) drawPlayer();
  const s = held(state), mine = genFor = { s }, ok = !s.includes('.') && Cube.check(s).ok, still = () => genFor === mine && $('genbox').open;
  $('genface').textContent = Records.reorder(Records.facelets(s)).join(''); $('genurf').textContent = Records.facelets(s); $('genmsg').textContent = ''; $('genmoves').hidden = true; $('gendemo').disabled = $('genbox').querySelector('[data-copy=genmoves]').disabled = true;
  $('gennote').textContent = Cube.isSolved(s) ? '這是完成的方塊，不用轉。' : s.includes('.') ? '有灰色格的方塊沒有生成公式，要先填滿。' : !ok ? '這個方塊的顏色填得不對，轉不出來。' : '正在找…';
  const f = mine.formula = toldFor(s); $('madebox').hidden = !f; $('hits').innerHTML = ''; $('hitnote').textContent = '試試看這顆是不是用一段短公式重複幾次轉出來的。'; $('findrep').hidden = false; $('findrep').disabled = !ok || Cube.isSolved(s);
  if (f) { $('made').textContent = f.text; $('madenote').textContent = `從完成的方塊開始，拿成 ${f.hold}，執行這段公式就會變成這顆方塊。`; }
  $('genbox').showModal(); if (!ok || Cube.isSolved(s)) return;
  await new Promise(r => setTimeout(r, 30));
  const g = await generate(s, 3000, still); if (!still()) return;
  if (!g) { $('gennote').textContent = '這次沒找到，請關閉後再試一次。'; return; }
  mine.moves = g.moves; $('genmoves').textContent = g.moves.join(' '); $('genmoves').hidden = false; $('gendemo').disabled = $('genbox').querySelector('[data-copy=genmoves]').disabled = false;
  $('gennote').textContent = `從完成的方塊開始，拿成 ${Records.holdOf(s)}，照著轉就會變成這顆方塊。共 ${g.moves.length} 步，${g.proven ? '已證明是最短' : '不保證是最短'}。`;
}
document.querySelectorAll('[data-gen]').forEach(b => b.onclick = openGen);
$('genclose').onclick = () => $('genbox').close();
$('genbox').addEventListener('close', () => { genFor = null; });
$('genbox').addEventListener('click', async e => {
  const id = e.target.dataset.copy; if (!id) return; const el = id === 'hit' ? e.target.closest('li').querySelector('code') : $(id);
  let ok = false; try { await navigator.clipboard.writeText(el.textContent); ok = true; } catch { getSelection().selectAllChildren(el); try { ok = document.execCommand('copy'); } catch { /* 只能請使用者自己複製 */ } }
  $('genmsg').textContent = ok ? '已複製。' : '這裡不能自動複製，請選取文字後複製。';
});
// 換成完成的方塊，把公式放進「照公式轉」。標記會跟著公式回到原來的格子
function demo(title, text, from) {
  const { s } = genFor, start = Records.done(s); regripTo(s);
  const grip = from && from !== Records.holdOf(s) ? Cube.turnsTo(start, Records.wholeOf(from)[4], Records.wholeOf(from)[22]) : []; // 原式是用別的拿法轉的，先拿成那樣
  const all = [...grip, ...Cube.program(text).moves], end = Cube.apply(start, all), back = [...all, ...Cube.turnsTo(end, s[4], s[22])].map(Cube.invert).reverse();
  marks = Cube.apply(marks, back); state = start; fillLog = []; $('genbox').close(); tab = ''; show('free'); scrollTo(0, 0);
  fillSeq(`${title ? title + '\n' : ''}${grip.length ? `${grip.join(' ')} # 先拿成 ${from}\n` : ''}${text}`); preview(); fileMsg('方塊已經換成完成的樣子。按「執行」就會轉成剛才那顆。'); save();
}
$('gendemo').onclick = () => demo(`${GENERATED}：從完成的方塊開始`, genFor.moves.join(' '));
$('madedemo').onclick = () => demo('', genFor.formula.text, genFor.formula.hold);
$('hits').onclick = e => { if (e.target.dataset.demo) demo('', genFor.hits[+e.target.dataset.demo]); };
// 找重複公式：分成小段計算，畫面才不會停住；關掉視窗就停止
$('findrep').onclick = async () => {
  const mine = genFor, job = Repeats.search(mine.s); $('findrep').disabled = true; $('hitnote').textContent = '正在試所有的短公式…'; $('hits').innerHTML = '';
  let r; do { await new Promise(go => setTimeout(go)); if (genFor !== mine) return; const t = performance.now(); do r = job.next(); while (!r.done && performance.now() - t < 12); } while (!r.done);
  mine.hits = r.value.map(Repeats.text); $('findrep').hidden = true;
  $('hitnote').textContent = r.value.length ? '這幾條都會轉出這顆方塊，總步數少的排在前面。只看方塊無法判斷原本用的是哪一條。' : '沒有找到。這顆多半不是用 5 步以內的短公式重複轉出來的。';
  $('hits').innerHTML = r.value.map((h, i) => `<li><code>${mine.hits[i]}</code><small>共 ${h.total} 步${h.times > 1 ? `，${h.moves.length} 步重複 ${h.times} 次` : ''}</small><div class="row"><button data-copy="hit">複製</button><button data-demo="${i}">從完成的方塊轉一次</button></div></li>`).join('');
};
// 標記跟著方塊一起轉回原視角
function regripTo(s) { if (state.join('') !== s.join('')) regrip(); }

/* ── 步數最少：可以限定要轉哪些層。搜尋要好幾秒，切成小段執行，畫面不會停住 ── */
const LAYER = { R: '右', U: '上', F: '前', L: '左', D: '下', B: '後', M: '左右中層', E: '上下中層', S: '前後中層', x: '往後翻', y: '往左轉', z: '往右倒' };
const SETS = { '六個面': 'RUFLDB', 'R U F L': 'RUFL', 'R U F': 'RUF', 'R U': 'RU' };
const tidy = s => Optimal.LAYERS.filter(l => s.includes(l)).join('');
const lay = s => [...s].join('、');
const { turnsIn } = Records;
let layers = 'RUFLDB', hunt = null, found = null; // hunt：正在找；found：最近找到的結果 {start, layers, moves, length, least, proven}
const chunks = moves => { // 每 6 步一組，方便邊看邊轉
  const n = Math.max(1, Math.ceil(moves.length / 6)), size = Math.ceil(moves.length / n);
  return Array.from({ length: n }, (_, i) => ({ stage: 0, title: n > 1 ? `第 ${i + 1} 組` : '照著轉', see: i ? '接著轉下面這一組。' : '拿法和畫面一樣，從第一個轉法開始。', focus: [], parts: [{ label: '', moves: moves.slice(i * size, (i + 1) * size) }] }));
};
const recall = start => found?.start === start.join('') && found.layers === layers;
function remember(r) { found = { start: r.state, ...r.shortest, length: turnsIn(r.shortest.moves) }; }
// 這個狀態目前知道的最短解：剛找到的，或把生成公式倒過來
function shortestOf(key) {
  if (found?.start === key) { const { layers, moves, least, proven } = found; return { layers, moves, least, proven }; }
  const g = born.get(key); return g && { layers: tidy('RUFLDB'), moves: g.moves.map(Cube.invert).reverse(), least: g.least || 0, proven: g.proven };
}
function readFound(f) { // 重新整理後沿用找到的結果，先確認它真的能還原
  try { const moves = f.moves.map(String), s = [...f.start]; if (Cube.check(s).ok && moves.every(m => /^[RUFLDBMESxyz][2']?$/.test(m) && f.layers.includes(m[0])) && Cube.isSolved(Cube.apply(s, moves))) found = { start: f.start, layers: tidy(f.layers), moves, length: turnsIn(moves), least: f.least | 0, proven: f.proven === true }; } catch { /* 沒有結果 */ }
}
function seek(start) {
  if (Cube.isSolved(start)) return [];
  if (recall(start)) return chunks(found.moves);
  hunt = { start: start.join(''), layers, job: null }; run(hunt); return [];
}
function adopt(h) { // 用目前最短的解開始教
  const { job } = h, better = !(found?.start === h.start && found.layers === h.layers && found.length <= job.length);
  hunt = null; found = { start: h.start, layers: h.layers, moves: better ? job.best : found.moves, length: job.length, least: job.least, proven: job.proven, job };
  teach([...h.start], 0);
}
function resumeHunt() {
  const { job } = found, h = hunt = { start: found.start, layers, job: job || null, longer: true };
  if (job) { job.limit = job.spent + 15000; job.done = false; }
  lesson = { ...lesson, steps: [], flat: [], bounds: [] }; pos = 0; run(h);
}
async function run(h) {
  await new Promise(r => setTimeout(r, 30)); // 先讓畫面出現「正在找」
  if (hunt !== h) return;
  h.job ||= Optimal.start([...h.start], [...h.layers], { limit: h.longer ? 20000 : 8000 });
  let shown = 0;
  while (hunt === h && !h.job.done) {
    h.job.step(12);
    if (performance.now() - shown > 250) { shown = performance.now(); const el = $('hunt'); if (el) { el.innerHTML = huntText(h); $('usenow').hidden = !h.job.best; } }
    await new Promise(r => setTimeout(r));
    if (hunt === h && tab !== 'learn') { hunt = null; return; }
  }
  if (hunt !== h) return;
  if (h.job.best) adopt(h);
  if (showing()) drawLearn(); save();
}
const huntText = ({ job }) => !job ? '準備中…' : `${job.best ? `目前最短 <b>${job.length} 步</b>。` : '還沒找到。'}${job.least > 1 ? `已確認 ${job.least - 1} 步以內沒有解。` : ''}`;
function huntHTML() {
  if (hunt?.job?.done && !hunt.job.best) {
    if (hunt.job.possible) return `<h2>這次沒找到</h2><p class="see">只用 ${lay(layers)} 可以還原，但是在時限內還沒找到解。多選一層會容易很多。</p>`;
    const s = [...hunt.start], more = Optimal.LAYERS.filter(l => !layers.includes(l) && Optimal.reachable(s, [...layers, l]));
    return `<h2>${layers ? `只用 ${lay(layers)} 沒辦法還原` : '請先選可以轉的層'}</h2><p class="see">${layers ? '這顆方塊不管轉幾步都到不了完成的樣子，不是電腦沒找到。' : '至少要選一層，才能開始找。'}${more.length ? '再加上下面任何一層就可以：' : '請多選幾層，例如「六個面」。'}</p>${more.length ? `<div class="row">${more.map(l => `<button data-act="add" data-l="${l}">加上 ${l}</button>`).join('')}</div>` : ''}`;
  }
  return `<h2>正在找最少的步數</h2><p id="hunt" class="see" role="status">${hunt ? huntText(hunt) : ''}</p><div class="row"><button id="usenow" class="main" data-act="use" ${hunt?.job?.best ? '' : 'hidden'}>先用目前最短的</button></div>`;
}
const proofHTML = () => pos || !found ? '' : `<div class="proof"><p>${found.proven ? `<b>${found.length} 步，已證明是最短。</b>只用這些層，不可能更少。` : `<b>${found.length} 步，不保證是最短。</b>${found.least > 1 ? `已確認 ${found.least - 1} 步以內沒有解，` : ''}中間還可能有更短的。`}</p>${found.proven ? '' : '<div class="row"><button data-act="longer">再找 15 秒</button></div>'}</div>`;
function setLayers(s) {
  if (animating || playing) return;
  layers = tidy(s); if (pos >= lesson.flat.length) goTo(0); teach(state); drawLearn(); save();
}
function drawLayers() {
  $('allow').hidden = method !== 'short'; if (method !== 'short') return;
  const row = (name, ls) => `<div class="lays" role="group" aria-label="${name}"><span>${name}</span>${[...ls].map(l => `<button data-l="${l}" aria-pressed="${layers.includes(l)}" aria-label="${l}，${LAYER[l]}"><b>${l}</b><small>${LAYER[l]}</small></button>`).join('')}</div>`;
  $('allow').innerHTML = `<h3>可以轉哪些層</h3><div class="row">${Object.entries(SETS).map(([n, s]) => `<button data-set="${s}" aria-pressed="${layers === tidy(s)}">${n}</button>`).join('')}</div>${row('外層', 'RUFLDB')}${row('中層', 'MES')}${row('整顆', 'xyz')}<p class="goal">每一層轉 90 度或 180 度都算一步。整顆轉動不算步數。</p>`;
}
$('allow').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { l, set } = b.dataset;
  setLayers(set || (layers.includes(l) ? layers.replace(l, '') : layers + l)); $('allow').querySelector(set ? `[data-set="${set}"]` : `[data-l="${l}"]`)?.focus();
};
function drawLearn() {
  $('drill').innerHTML = '';
  const { steps, flat, bounds } = lesson, k = currentStep(), over = k === steps.length, st = steps[k];
  const list = Records.stages(method), stage = over ? list.length : st.stage; // 還在找最短解時沒有步驟，也算 over
  $('method').innerHTML = Records.METHODS.map(m => `<button role="radio" data-method="${m}" aria-checked="${m === method}">${METHOD[m][0]}${Cube.isSolved(lesson.start) ? '' : `<small>${lengthOf(m) === null ? '可限定層' : `${lengthOf(m)} 步`}</small>`}</button>`).join('');
  $('methodnote').textContent = METHOD[method][1] + (method === 'short' ? '' : '步數不含整顆轉動。'); drawLayers(); $('stages').hidden = method === 'short'; $('stages').style.setProperty('--n', list.length);
  $('stages').innerHTML = list.map((s, i) => { const j = steps.findIndex(x => x.stage === i); return `<li><button data-s="${j}" class="${i < stage ? 'done' : ''}" ${i === stage ? 'aria-current="step"' : ''} ${j < 0 ? 'disabled title="這個方塊不需要這一段"' : ''}>${s.name}</button></li>`; }).join('');
  { const box = $('stages'), cur = box.querySelector('[aria-current]')?.parentNode; if (cur) box.scrollLeft = cur.offsetLeft - box.offsetLeft - 16; }
  if (method === 'short' && !flat.length && !Cube.isSolved(state)) $('lesson').innerHTML = huntHTML();
  else if (over) $('lesson').innerHTML = `<h2>${flat.length ? '六面完成！' : '這顆方塊已經完成'}</h2><p class="see">${flat.length ? `一共做了 ${flat.length} 個動作。${method === 'short' ? '想練公式的話，可以換成上面其他解法。' : ''}把這一組再走一次，或換一組新的打亂，公式會越來越熟。` : '先打亂它，或填入你手上的方塊，再回來學還原。'}</p><div class="row"><button class="main" data-act="again">換一組打亂</button>${flat.length ? '<button data-act="restart">從頭再走一次</button>' : ''}<button data-act="fill">填入我的方塊</button></div>`;
  else {
    const same = steps.map((s, i) => [s, i]).filter(([s]) => s.stage === st.stage), nth = same.findIndex(([, i]) => i === k) + 1;
    $('lesson').innerHTML = `<p class="goal">${list[stage].goal}${method === 'short' ? `（共 ${found?.length ?? ''} 步）` : `（第 ${nth} 小步，共 ${same.length} 小步）`}</p><h2>${esc(st.title)}</h2><p class="see">${esc(st.see)}</p>` +
      partsHTML(st.parts, bounds[k], pos) + (method === 'short' ? proofHTML() : '') +
      `<p id="say" aria-live="polite"></p>` + (sample ? '<div class="row"><button data-act="fill">改用我手上的方塊</button><button data-act="again">換一組打亂</button></div><p class="goal">目前是隨機打亂的示範方塊。</p>' : '');
    drawSay(flat[pos].move);
  }
  if (flat.length) { $('lesson').insertAdjacentHTML('afterbegin', '<div id="loose"></div>'); drawLoose(); }
  $('hold').textContent = pairView() ? '1 是角塊，2 是邊塊，小號碼是位置' : st?.focus.length ? '圓點是要找的塊，虛線框是它要去的位置' : st?.aim ? '圓點是要看的格子，虛線框是要擺到的位置' : holdText();
  drawBar(); paint();
}
$('stages').onclick = e => { const j = e.target.dataset.s; if (j >= 0) jump(lesson.bounds[j]); };
$('lesson').onclick = e => {
  const { p, act } = e.target.dataset;
  if (e.target.dataset.do) return looseAct(e.target.dataset.do);
  if (p) pick(+p);
  if (animating || playing) return;
  if (act === 'again') { marks = Array(54).fill(''); teach(Cube.apply(solved(), Cube.scramble())); drawLearn(); save(); scrollTo(0, 0); }
  if (act === 'restart') jump(0);
  if (act === 'use') { adopt(hunt); drawLearn(); save(); }
  if (act === 'longer') { goTo(0); resumeHunt(); drawLearn(); }
  if (act === 'add') setLayers(layers + e.target.dataset.l);
  if (act === 'fill') { show('fill'); if (sample) $('clear').click(); }
};

/* ── 新手課程 ──
   每關三種畫面：read 看說明、demo 看示範（用下面的播放列）、drill 練習。課程用自己的方塊，不會動到使用者的方塊。 */
const TRACKS = { course: { levels: Course.LEVELS }, speed: { levels: Speed.LEVELS }, theory: { levels: Theory.LEVELS } }; // 三門課共用同一套畫面；群論課程的內容由 theory-view.js 畫
const inCourse = () => tab in TRACKS;
let LEVELS = Course.LEVELS;
let kept = null; // 進入課程前的方塊
for (const t of Object.values(TRACKS)) t.at = { level: 0, mode: 'read', done: [], pick: -1 };
let course = TRACKS.course.at;
// drill：{round, start 題目, log 轉過的, target 指定結果, find 要找的塊, hint:{start, step, moves, open}, seen 看過幾次提示, ok, note}
let drill = null, shown = []; // shown：第一關標示的塊
let examples = []; // 這一關每種情形的示範題
const front = () => hold.top === 'U' ? hold.front : 'B';
const level = () => LEVELS[course.level];
const canDrill = () => inCourse() && course.mode === 'drill' && !drill.ok && !drill.find;
const clean = () => Cube.orient(Cube.SOLVED, 'U', front());
const KIND = { 1: () => [...FACES], 2: () => Cube.EDGES.map(Cube.sort), 3: () => Cube.CORNERS.map(Cube.sort) };
const PIECE = { 1: '中心塊', 2: '邊塊', 3: '角塊' };
const LEAD = { 中心塊: 1, 邊塊: 2, 角塊: 3 };

// 換到另一門課；離開時把練習到一半的題目留著
let track = 'course';
const stash = () => { stopClock(); if (drill) drill.broken = true; TRACKS[track].drill = drill; TRACKS[track].examples = examples; };
function enter(t) { track = t; LEVELS = TRACKS[t].levels; course = TRACKS[t].at; drill = TRACKS[t].drill || null; examples = TRACKS[t].examples || []; shown = []; }
// 出題、提示和過關條件：加速課程有自己的一套
const exampleOf = (lv, c) => lv.speed ? Speed.make(lv, c, front()) : Course.make(c.stage ?? lv.stage, c.test, front()), example = i => exampleOf(level(), level().cases[i]);
// 正在做的是哪一段；總複習每條公式各屬於不同段
const stageNow = () => level().stage ?? level().cases?.[course.mode === 'drill' ? drill?.one : Math.max(course.pick, 0)]?.stage;
const library = () => level().kind === 'lib' || level().kind === 'review'; // 可以標記「記住了」、從很多種裡隨機出題的關卡
const reachedGoal = () => level().speed ? Speed.finished(level().set, state) : Course.reached(stageNow(), state);
const learned = new Set(); // 公式庫裡標記「記住了」的情形

function courseFocus() {
  if (course.mode === 'demo') return lesson.steps[currentStep()]?.focus || [];
  if (course.mode === 'drill') return drill.ok && drill.find ? [drill.find] : drill.hint?.step.focus || [];
  return course.look?.step.focus || shown;
}
// 看說明、看示範和跟著還原時，也可以拖曳貼紙自己轉。轉過的步驟記在 playLog
const canPlay = () => (inCourse() ? course.mode !== 'drill' && level().kind !== 'timer' : tab === 'learn' && lesson.flat.length > 0) && !playing && !running && !animating;
async function playTurn(move) {
  if (!canPlay()) return;
  playLog.push(move); await animate(move, 220);
  if (showing()) { // 自己轉到下一步的樣子，示範就跟著前進；轉回來就當作沒轉過
    const now = state.join(''), at = p => Cube.apply(lesson.start, lesson.flat.slice(0, p).map(x => x.move)).join('');
    if (pos < lesson.flat.length && at(pos + 1) === now) { pos++; playLog = []; drawPlayer(); } else if (at(pos) === now) playLog = [];
  }
  drawLoose(); drawRuns(); save();
}
// 離開自己轉的樣子，回到示範的進度
function backToDemo() { if (showing() && playLog.length) { playLog = []; goTo(pos); paint(); drawLoose(); } }
const looseHTML = () => { const n = playLog.length, demo = showing(), learn = tab === 'learn', home = learn ? '剛才的進度' : '示範'; return !n ? `<p class="goal">${demo ? '也可以' : ''}拖曳 3D 方塊上的貼紙${demo ? '，自己' : '可以'}轉動那一層。<span class="mouse">按住滑鼠右鍵拖曳貼紙，整顆方塊會一起轉。</span></p>` : `<p role="status">你自己轉了 ${n} 下。${demo ? `按「下一步」會先回到${home}，再繼續。` : ''}</p><div class="row"><button data-do="unplay">復原一步</button><button data-do="fresh">${demo ? `回到${home}` : '回到原來的樣子'}</button>${learn ? '<button data-do="reteach">從這裡接著教</button>' : ''}</div>`; };
async function looseAct(act) {
  if (animating || playing || running || !playLog.length) return;
  if (act === 'unplay') await animate(Cube.invert(playLog.pop()), 220);
  else if (act === 'reteach') { teach(state); drawLearn(); }
  else if (showing()) backToDemo();
  else { spin(playLog.splice(0).reverse().map(Cube.invert)); paint(); }
  drawLoose(); if (inCourse()) drawRuns(); save();
}
function drawLoose() { const el = $('loose'); if (el) el.innerHTML = looseHTML(); if (tab === 'theory') TheoryView.invariants(); }
function openLevel(n) {
  if (animating) return;
  playing = false; playLog = []; course.level = n; course.mode = 'read'; course.pick = -1; drill = null; shown = [];
  stopClock(); examples = (level().cases || []).map((c, i) => example(i));
  state = level().kind === 'parts' ? Course.scrambled(front()) : level().kind === 'final' ? Course.scrambled(front()) : examples[0]?.state || clean();
  course.look = !level().pair && examples[0]?.steps[0] ? { from: examples[0].state, step: examples[0].steps[0] } : null; // 說明畫面的方塊是第一種情形
  draw(); save();
}
const onLeft = () => inCourse() && level().kind === 'review' && !!(course.mode === 'demo' ? course.left : drill?.left); // 正在看或練左手版
function openDemo(i, left = false) {
  if (animating) return;
  if (course.mode === 'demo' && course.pick === i && !!course.left === left) examples[i] = example(i); // 同一種再按一次就換一題
  playing = false; playLog = []; drill = null; course.mode = 'demo'; course.pick = i; course.left = left; const ex = left ? Course.lefty(examples[i]) : examples[i]; teach(ex.state, 0, ex.steps); draw(); save(); toDrill();
}
// i 是第幾題；公式庫的題目由 pool（要練的情形）決定
const roundOf = d => d.pool ? { name: d.pool.length > 1 ? '這是哪一種？' : level().cases[d.pool[0]].id, any: true } : level().rounds[d.round];
function openRound(i, pool, left = false) {
  if (animating) return;
  const r = roundOf({ round: i, pool }); playing = false; playLog = []; course.mode = 'drill'; course.pick = -1;
  drill = { round: i, pool, left, log: [], seen: 0, ok: false, note: '' };
  if (r.find) { const all = KIND[r.find](); drill.find = all[Math.floor(Math.random() * all.length)]; state = Course.scrambled(front()); }
  else if (r.path) { state = clean(); drill.target = Cube.apply(state, r.path).join(''); }
  else if (level().speed) { const from = r.from || (pool || (r.any ? level().cases.map((_, k) => k) : [r.only])).map(k => level().cases[k]), c = from[Math.floor(Math.random() * from.length)]; drill.one = level().cases.indexOf(c); state = Speed.make(level(), c, front(), true).state; }
  else if (level().kind === 'review') { drill.one = pool[Math.floor(Math.random() * pool.length)]; const c = level().cases[drill.one]; state = Course.make(c.stage, c.quiz || c.test, front()).state; if (left) state = Course.reflect(state); }
  else state = r.full ? Course.scrambled(front()) : Course.make(level().stage, r.test, front()).state;
  drill.start = state.join('');
  if (r.path) drill.hint = { start: state, step: { title: '照著轉', see: '', focus: [], parts: [{ label: '依序做這幾下', moves: Cube.expand(r.path) }] }, moves: Cube.expand(r.path), open: true, given: true };
  draw(); save(); toDrill();
}
const toDrill = () => $(course.mode === 'drill' ? 'level' : 'drill').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
// 練習時轉一下；轉完檢查有沒有達成
async function drillTurn(move, auto, ms = auto ? speed : 220) {
  if (animating || !canDrill() || ((drill.auto || running) && !auto)) return;
  const d = drill; d.t0 ??= performance.now(); d.log.push(move); d.note = ''; await animate(move, ms);
  if (drill === d) settle();
}
function settle() {
  const d = drill, r = roundOf(d);
  if (d.target ? Course.same(state, [...d.target]) : reachedGoal()) {
    d.time = d.broken ? null : performance.now() - d.t0; // 中途離開過就不報時間
    d.ok = true; d.auto = false; d.hint = r.path ? d.hint : null;
    if (!d.pool && d.round === level().rounds.length - 1 && !course.done.includes(course.level)) course.done.push(course.level);
  } else if (d.hint) { const at = Course.along(d.hint.start, d.hint.moves, state).at; if (at === d.hint.moves.length) { d.hint = null; d.note = '這一小步完成了。繼續做，或再看下一個提示。'; } }
  drawCourse(); save();
}
function answer(i) {
  if (course.mode !== 'drill' || !drill.find || drill.ok) return;
  const n = [...Cube.CORNERS, ...Cube.EDGES].find(p => Cube.cells(p).includes(i)), piece = n ? Cube.pieceAt(state, n) : state[i];
  if (piece === drill.find) { drill.note = ''; settleFind(); return; }
  drill.note = `你點的是${ZH_(piece)}${PIECE[piece.length]}，有 ${piece.length} 個顏色。再找找看，也可以拖曳換角度。`; drawCourse();
}
function settleFind() { drill.ok = true; if (drill.round === level().rounds.length - 1 && !course.done.includes(course.level)) course.done.push(course.level); drawCourse(); save(); }
const ZH_ = p => Cube.zh([...FACES].filter(f => p.includes(f)).join(''));
function hintNow() {
  const steps = level().speed ? Speed.hint(level(), state) : drill.left ? Course.lefty({ state: Course.reflect(state), steps: Course.hint(stageNow(), Course.reflect(state)) }).steps : Course.hint(stageNow(), state); if (!steps.length) return;
  drill.hint = { start: state, step: steps[0], moves: steps[0].parts.flatMap(q => q.moves), open: false }; drill.seen++; drill.note = '';
}
async function showMe() { // 從目前的位置把這一小步做完
  const d = drill, h = d.hint, p = Course.along(h.start, h.moves, state); if (p.at < 0 || animating) return;
  const rest = h.moves.slice(p.at); if (p.half) rest[0] = p.half;
  d.auto = true; drawCourse();
  for (const m of rest) { if (drill !== d || !d.auto || d.ok || !inCourse()) break; await drillTurn(m, true); if (d.auto && !calm.matches) await new Promise(r => setTimeout(r, speed * .25)); }
  d.auto = false; if (inCourse() && drill === d) drawCourse();
}

/* ── 公式庫 ── */
// 這一關的公式會用到、但基本按鈕沒有的轉法
const extraKeys = lv => { const algs = lv.cases ? lv.cases.map(c => c.alg) : lv.rounds.map(r => r.path); return ['r', 'l', 'f', 'u', 'M', 'S', 'D', 'B', 'x', 'z'].filter(k => algs.some(a => a.includes(k))); };
const poolOf = p => { const all = level().cases.map((_, i) => i); return p === 'all' ? all : p === 'new' ? all.filter(i => !learned.has(level().cases[i].id)) : p === 'known' ? all.filter(i => learned.has(level().cases[i].id)) : p[0] === 'g' ? all.filter(i => level().cases[i].group === p.slice(1)) : [+p]; };
function poolHTML() {
  const n = poolOf('known').length, total = level().cases.length;
  return `<p><b>已記住 ${n} 種，共 ${total} 種。</b>${level().kind === 'review' ? '看情形，想公式，再轉轉看：' : '點下面的情形看示範，或直接練習辨認：'}</p><div class="row"><button class="main" data-pool="${n < total ? 'new' : 'all'}">${n && n < total ? '練還沒記住的' : '全部隨機練'}</button>${n ? '<button data-pool="known">複習記住的</button>' : ''}${level().kind === 'review' && n === total ? `<button data-l="${course.level + 1}">下一關：${LEVELS[course.level + 1].name}</button>` : ''}</div>`;
}
function cardsHTML() {
  const { cases } = level(), groups = [...new Set(cases.map(c => c.group))];
  return groups.map(g => `<section><div class="row back"><h3>${g}</h3><button data-pool="g${g}">練這一組</button></div><ul class="cases">${cases.map((c, i) => c.group !== g ? '' :
    `<li><button data-demo="${i}" aria-pressed="${course.mode === 'demo' && course.pick === i}">${thumb(i)}<span><b>${c.id}${learned.has(c.id) ? ' ✓' : ''}</b><code>${c.alg}</code>${c.alts.map(a => `<small>或 ${a}</small>`).join('')}</span></button>${PASTE('c' + i)}</li>`).join('')}</ul></section>`).join('');
}
// 總複習：每條公式一張卡。遮住公式時，先自己背，再按一下對答案
let veiled = false, chanting = true, lefts = true; // lefts：顯示左手版
 const peeked = new Set(); // chanting：顯示口訣
$('chanthelp').querySelector('div').innerHTML = `${Handout.chantRules()}<p>口訣可以直接輸入「照公式轉」。以前的寫法「右、左、左F」也還能用。</p>`;
/* ── 公式並列口訣 ── */
// 前三段和 F2L 用到前層時，口訣有兩種寫法：換邊用左手，或不轉整顆用「壓」
const twoWays = () => { const lv = level(); return lv.speed ? lv.set === 'f2l' || lv.set === 'corner' : lv.kind === 'review' || (stageNow() ?? 9) < 4; };
const chantsOf = alg => twoWays() ? Chant.both(alg) : [Chant.of(alg)].filter(Boolean);
// 畫面上每一條公式後面接上口訣。單獨成行的放在下一行，夾在句子裡的放進括號
function addChants(root) {
  if (root.id === 'sheet') root.querySelectorAll('.say').forEach(e => e.remove()); if (!chanting) return; // 小抄只畫一次，其他每次重畫
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
  while (walk.nextNode()) { const n = walk.currentNode; if (!n.parentElement.closest('.say,.part h3,.chips,.iso,.top,.scr,#axis,.keys,h5')) found.push(n); }
  for (const n of found) {
    const box = n.parentElement, hits = [...n.data.matchAll(Chant.FIND)]; if (!hits.length && !/^[右左]插 U2/.test(n.data)) continue;
    if (box.matches('code,small,td b')) { // 整格就是公式
      if (box.nextElementSibling?.matches('.say')) continue;
      const list = chantsOf(n.data.replace(/^或 /, '')); if (list.length) box.insertAdjacentHTML('afterend', `<span class="say">${(box.matches('td b') ? list.slice(0, 1) : list).join('<small>或</small>')}</span>`); continue;
    }
    for (const h of hits.reverse()) { const c = chantsOf(h[0])[0]; if (!c) continue; const rest = n.splitText(h.index + h[0].length), s = document.createElement('span'); s.className = 'say in'; s.textContent = `（${c}）`; rest.before(s); }
  }
}
// 一小段步驟的口訣。標籤裡有公式就用它，才會保留分組和次方
function partChant(q) {
  if (!chanting || !inCourse() || !q.moves.some(m => !'xyz'.includes(m[0]))) return '';
  const alg = [...(q.label || '').matchAll(Chant.FIND)].map(h => h[0]).find(a => Cube.expand(a).join() === q.moves.join()) || q.moves.join(' ');
  return `<p class="say">${chantsOf(alg).join('<small>或</small>')}</p>`;
}
/* ── 把公式貼到「照公式轉」 ── 附註解：名稱、什麼時候用、口訣、其他寫法。方塊也擺成可以做這條公式的樣子 */
const NAMED = alg => /[右左]插/.test(alg) ? `右插 = ${Lesson.ALG.right}\n左插 = ${Lesson.ALG.left}\n` : '';
const PASTE = (id, text = '貼到「照公式轉」') => `<button class="paste" data-paste="${id}">${text}</button>`;
const lineOf = (alg, note) => { const c = chanting ? chantsOf(alg).filter(x => x !== alg) : []; // 整顆轉動寫法相同，不用再寫一次
  return `${alg}${note || c.length ? '   # ' : ''}${[note, c.length ? `口訣：${c.join('　或　')}` : ''].filter(Boolean).join('；')}`; };
const partLines = (parts, skip = 0) => parts.flatMap(q => { const m = q.moves.slice(skip); skip = Math.max(0, skip - q.moves.length); if (!m.length) return []; const whole = m.length === q.moves.length, alg = whole && [...(q.label || '').matchAll(Chant.FIND)].map(h => h[0]).find(a => Cube.expand(a).join() === m.join()) || m.join(' '); return [lineOf(alg, (q.label || '').replace(alg, '').replace(/[\s=：]+$/, '').replace(/ = ，/, '，') + (whole ? '' : '（剩下的步驟）'))]; });
// 做這條公式之前的樣子：從示範裡找出公式開始的地方
const before = (ex, alg) => { const want = Cube.expand(alg).join(), p = ex.steps[0].parts, k = p.findIndex((_, i) => p.slice(i).flatMap(q => q.moves).join().startsWith(want)); return k < 0 ? ready(ex) : Cube.apply(ex.state, p.slice(0, k).flatMap(q => q.moves)); };
function pasteFormula(id) {
  const lv = level(); let text, start = null, tell = '';
  if (id === 'demo') {
    playing = false; goTo(0); const { steps } = lesson, c = lv.cases[course.pick];
    text = `# 示範：${course.left ? `-(${c.id})` : c.name || c.id}\n` + steps.map((s, i) => (steps.length > 1 ? `# 第 ${i + 1} 小步：${s.title}\n` : '') + partLines(s.parts).join('\n')).join('\n');
    tell = '方塊已經回到這個示範的開頭。';
  } else if (id === 'hint') {
    const h = drill.hint, at = Course.along(h.start, h.moves, state).at; text = `# ${h.step.title}\n${partLines(h.step.parts, Math.max(0, at)).join('\n')}`;
  } else if (id === 'key') { text = `# ${Lesson.NAME[lv.key]}\n${lineOf(Lesson.ALG[lv.key])}`; start = before(examples[0], Lesson.ALG[lv.key]); }
  else {
    const left = id[0] === 'm', i = +id.slice(1), c = lv.cases[i], w = left ? Course.reword : x => x, alg = w(c.show || c.alg);
    text = `# ${left ? `-(${c.id})` : c.name || c.id}${c.group ? `：${c.group}` : ''}\n${c.see ? `# ${w(c.see)}\n` : ''}${NAMED(alg)}${alg}${chanting ? `   # 口訣：${left ? Chant.left(c) : c.chant ? Chant.card(c) : chantsOf(alg).join('　或　')}` : ''}${(c.alts || []).map(a => `\n# 其他寫法：${a}`).join('')}`;
    start = before(left ? Course.lefty(examples[i]) : examples[i], NAMED(alg) + alg);
  }
  if (start) { playing = false; playLog = []; drill = null; course.mode = 'read'; course.pick = -1; course.look = null; state = start.slice(); draw(); tell = '3D 方塊已經擺成可以做這條公式的樣子。'; }
  const box = $('seq'), old = box.value; if (old.trim() && old !== lastPaste) backText = old;
  box.value = lastPaste = text; preview(); fileMsg(`已經貼上。${tell}按「執行」就會照著轉。`); $('textback').hidden = !backText; drawRuns(); save();
  if (box.offsetHeight < box.scrollHeight) setBox(Math.min(320, box.scrollHeight + 4));
  $('scramble').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); $('run').focus({ preventScroll: true });
}
let lastPaste = '', backText = '';
$('textback').onclick = () => { $('seq').value = backText; backText = ''; $('textback').hidden = true; fileMsg(''); preview(); save(); };
// 左手版：同一條公式左右鏡像，情形和擺法也左右對調
function leftHTML(c, i, hide) {
  const w = Course.reword;
  return `<div class="lefty"><h5>左手版<code>-(${c.id})</code></h5><p>${w(c.see)}</p><dl>${c.use.map(([a, b]) => `<div><dt>${w(a)}</dt><dd>${hide && /[RUFL]'/.test(b) ? '倒著做' : w(b)}</dd></div>`).join('')}</dl>
      ${hide ? '' : `<p class="alg"><code>${w(c.show || c.alg)}</code>${chanting ? `<span class="say">${Chant.left(c)}</span>` : ''}</p>`}${c.pick ? `<p class="tip"><b>選哪一手</b>${c.pick}</p>` : ''}
      <div class="row"><button data-demo="${i}" data-left>看左手示範</button><button data-pool="${i}" data-left>練左手版</button>${hide ? '' : PASTE('m' + i)}</div></div>`;
}
function reviewHTML() {
  return `<div class="row back"><h3>${veiled ? '先背出來，再按一下對答案' : '7 條公式'}</h3><button data-veil aria-pressed="${veiled}">${veiled ? '顯示全部公式' : '遮住公式，考考自己'}</button></div>
    <div class="row"><button data-lefts aria-pressed="${lefts}">${lefts ? '隱藏左手版' : '顯示左手版'}</button></div>
    <ol class="review">${level().cases.map((c, i) => { const hide = veiled && !peeked.has(i), s = ready(examples[i]);
      return `<li${course.mode === 'demo' && course.pick === i ? ' class="on"' : ''}><div class="row back"><h4>${i + 1}. ${c.id}<small>第 ${LEVELS.findIndex(l => l.stage === c.stage) + 1} 關</small></h4><button data-know="${i}" aria-pressed="${learned.has(c.id)}">${learned.has(c.id) ? '✓ 記住了' : '標記為記住了'}</button></div>
      <div class="when">${c.view ? topView(s, c.view === 'top') : isoView(s, null, [examples[i].steps[0].focus[0]])}<div><p>${c.see}</p><dl>${c.use.map(([a, b]) => `<div><dt>${a}</dt><dd>${hide && /[RUFL]'/.test(b) ? '倒著做' : b}</dd></div>`).join('')}</dl></div></div>
      ${hide ? `<button class="alg" data-peek="${i}">按一下看公式</button>` : `<p class="alg"><code>${c.show || c.alg}</code>${chanting ? `<span class="say">${Chant.card(c)}</span>` : ''}</p><p class="tip"><b>記法</b>${c.tip}</p>`}
      <div class="row"><button data-demo="${i}">看示範</button><button data-pool="${i}">練這一條</button>${hide ? '' : PASTE('c' + i)}</div>${lefts ? leftHTML(c, i, hide) : ''}</li>`; }).join('')}</ol>`;
}
function poolDrill() {
  const d = drill, c = level().cases[d.one], many = d.pool.length > 1, told = d.ok || d.hint || !many;
  const head = `<p class="goal">${many ? `從 ${d.pool.length} 種裡隨機出題` : '單一情形練習'}</p><h2>${told && c ? d.left ? `-(${c.id})` : c.id : '這是哪一種？'}</h2>`;
  if (d.ok) return `${head}<p id="say" role="status">完成！${d.seen ? '看了提示，' : ''}轉了 ${d.log.length} 下${d.time ? `，${Speed.show(d.time)} 秒` : ''}。</p>${c ? `<p class="alg"><code>${d.left ? Course.reword(c.show || c.alg) : c.show || c.alg}</code></p>${c.tip && !d.left ? `<p>${c.tip}</p>` : ''}` : ''}<div class="row"><button class="main" data-pool="same">下一題</button>${c ? `<button data-know="${d.one}" aria-pressed="${learned.has(c.id)}">${learned.has(c.id) ? '✓ 記住了' : '標記為記住了'}</button>` : ''}</div>`;
  return `${head}<p>目標：${{ f2l: '把右前方的角塊和邊塊放好。', oll: '上面全黃。', pll: '六面都完成。' }[level().set] || Lesson.STAGES[c.stage].goal}計時從第一下開始。</p>${turnHTML({})}`;
}

/* ── 計時器 ── 按住空白鍵或計時區，放開開始，再按一下停止 */
let times = [], clock = { on: 'idle', at: 0, ms: null, scramble: '' }, tick = 0;
const stopClock = () => { cancelAnimationFrame(tick); clock = { on: 'idle', at: 0, ms: null, scramble: clock.scramble }; };
function newScramble() { const m = Cube.scramble(20); clock.scramble = m.join(' '); state = Cube.apply(clean(), m); }
function timerHTML() {
  if (!clock.scramble) newScramble(); else state = Cube.apply(clean(), Cube.expand(clock.scramble));
  const ok = times.map(Speed.value).filter(Number.isFinite), best = ok.length ? Math.min(...ok) : null, n = times.length;
  const stat = [['最快', best], ['最近 5 次平均', Speed.average(times, 5)], ['最近 12 次平均', Speed.average(times, 12)]];
  return `<h3>打亂</h3><p class="scr"><code>${clock.scramble}</code></p><p class="goal">照上面打亂手上的方塊，拿法是 ${holdText(clean())}。打亂後應該和 3D 方塊一樣。</p>
    <div id="clock" class="${clock.on}" role="button" tabindex="0" aria-label="計時器，按住再放開開始，再按一下停止"><b>${Speed.show(clock.on === 'idle' ? clock.ms ?? 0 : 0)}</b><span id="clocktip">${clock.tip || '按住空白鍵，或按住這裡，放開就開始'}</span></div>
    <div class="row"><button data-timer="new">換一組打亂</button>${n ? `<button data-timer="+2" aria-pressed="${times[n - 1].pen === '+2'}">上一次 +2 秒</button><button data-timer="DNF" aria-pressed="${times[n - 1].pen === 'DNF'}">上一次沒完成</button><button data-timer="del">刪除上一次</button>` : ''}</div>
    <dl class="stats">${stat.map(([a, b]) => `<div><dt>${a}</dt><dd>${Speed.show(b)}</dd></div>`).join('')}<div><dt>次數</dt><dd>${n}</dd></div></dl>
    <p class="goal">平均會去掉最快和最慢各一次再計算。${n ? `成績存在這個瀏覽器裡，最多保留 500 次。` : ''}</p>
    ${n ? `<ol class="times" reversed>${times.slice(-12).map((r, i, a) => `<li value="${n - a.length + i + 1}">${Speed.show(Speed.value(r))}${r.pen === '+2' ? '（+2）' : ''}</li>`).reverse().join('')}</ol>` : ''}`;
}
const timing = () => inCourse() && level().kind === 'timer' && !document.querySelector('dialog[open]');
const paintClock = () => { const el = $('clock'); if (el) { el.className = clock.on; el.firstChild.textContent = Speed.show(clock.on === 'run' ? performance.now() - clock.at : 0); } };
const tip = t => { if ($('clocktip')) $('clocktip').textContent = t; };
function press() { // 按下：正在計時就停止，否則準備開始
  if (clock.on === 'run') {
    cancelAnimationFrame(tick); const ms = performance.now() - clock.at;
    times.push({ t: Math.round(ms), pen: '', s: clock.scramble }); times = times.slice(-500);
    if (!course.done.includes(course.level)) course.done.push(course.level);
    clock = { on: 'done', at: performance.now(), ms, scramble: '' }; newScramble(); clock.on = 'idle'; clock.wait = true; clock.tip = '完成！下一組打亂已經準備好'; draw(); save(); $('clock').focus({ preventScroll: true }); return;
  }
  if (clock.on === 'idle' && !clock.wait) { clock.on = 'hold'; paintClock(); tip('放開就開始'); }
}
function release() {
  if (clock.wait) { clock.wait = false; return; } // 停止那一下放開，不算開始
  if (clock.on !== 'hold') return;
  clock.on = 'run'; clock.at = performance.now(); clock.tip = ''; tip('再按一下停止');
  const run = () => { if (clock.on !== 'run') return; paintClock(); tick = requestAnimationFrame(run); }; run();
}
$('drill').addEventListener('pointerdown', e => { if (e.target.closest('#clock')) { e.preventDefault(); press(); } });
addEventListener('pointerup', release);
addEventListener('pointercancel', () => { if (clock.on === 'hold') { clock.on = 'idle'; paintClock(); } clock.wait = false; });
addEventListener('keydown', e => { if (!timing() || e.repeat && e.code === 'Space' && e.preventDefault() === undefined) return; if (clock.on === 'run' || (e.code === 'Space' && !e.target.closest('button'))) { e.preventDefault(); press(); } });
addEventListener('keyup', e => { if (timing() && (e.code === 'Space' || clock.wait)) { if (clock.on === 'hold') e.preventDefault(); release(); } });
function timerAct(a) {
  if (clock.on === 'run') return;
  if (a === 'new') { clock.tip = ''; clock.ms = null; newScramble(); }
  else if (a === 'del') { times.pop(); clock.ms = null; clock.tip = ''; }
  else { const r = times.at(-1); if (r) { r.pen = r.pen === a ? '' : a; clock.ms = Speed.value(r); } }
  draw(); save();
}

// 從上面往下看的小圖：中間是上面，四邊是側面最上面一排
function topView(s, yellow, nums) {
  const c = i => `<i data-c="${(nums && !nums[i] && i !== 4) || (yellow && s[i] !== 'U') ? '.' : s[i]}">${nums && i < 9 && nums[i] || ''}</i>`, gap = '<i></i>';
  const row = (l, k, r) => c(l) + c(k) + c(k + 1) + c(k + 2) + c(r);
  return `<span class="top" aria-hidden="true">${gap}${c(47)}${c(46)}${c(45)}${gap}${row(36, 0, 11)}${row(37, 3, 10)}${row(38, 6, 9)}${gap}${c(18)}${c(19)}${c(20)}${gap}</span>`;
}
// 從右前上方看的小圖，只畫角塊、邊塊和中心，其他淡掉
function isoView(s, nums, want = [Cube.sort('D' + s[22] + s[13]), Cube.sort(s[22] + s[13])]) {
  const keep = new Set([4, 13, 22]);
  for (const n of [...Cube.CORNERS, ...Cube.EDGES]) if (want.includes(Cube.pieceAt(s, n))) Cube.cells(n).forEach(i => keep.add(i));
  const at = (x, y, z) => `${(50 + (x - z) * 13).toFixed(1)},${(46 + (x + z) * 7 - y * 15).toFixed(1)}`;
  const cell = i => { const { pos: [x, y, z], face } = STICKERS[i], a = .5, b = .42; // 方格四個角
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => face === 'U' ? at(x + u * b, y + a, z + v * b) : face === 'R' ? at(x + a, y + u * b, z + v * b) : at(x + u * b, y + v * b, z + a));
    return `<polygon points="${pts.join(' ')}" fill="${keep.has(i) ? COLOR[s[i]] : i < 9 ? '#8d7f86' : '#c9bcc2'}"/>${nums?.[i] ? `<text x="${at(x + (face === 'R' ? a : 0), y + (face === 'U' ? a : 0), z + (face === 'F' ? a : 0)).replace(',', '" y="')}" dy="4" fill="${'LB'.includes(s[i]) ? '#fff' : '#15090f'}">${nums[i]}</text>` : ''}`; };
  return `<svg class="iso" viewBox="6 0 88 92" aria-hidden="true"><path d="M50 2 91 24 91 69 50 91 9 69 9 24Z" fill="#15090f"/>${[0, 9, 18].flatMap(f => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => cell(f + k))).join('')}</svg>`;
}
// 每一關完成時的模樣：只畫已經排好的格子，其他是灰色。白色在下面的關卡，和 3D 方塊一樣在底下放一面鏡子
const SHOTS = [
  { on: [4, 13, 22], white: [1, 3, 5, 7] },
  { mirror: true, on: [4, 13, 16, 22, 25, 28, 30, 31, 32, 34] },
  { mirror: true, on: [4, 13, 15, 16, 17, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35] },
  { on: [4] }, { on: [1, 3, 4, 5, 7] }, { on: [0, 1, 2, 3, 4, 5, 6, 7, 8] }, { on: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 18, 20] }, { on: [...Array(27).keys()] },
];
SHOTS.forEach((v, i) => { if (i > 2) v.on.push(12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26); }); // 第三段以後，下面兩層都已經完成
function shotHTML(stage, text) {
  const { mirror, on, white = [] } = SHOTS[stage], s = clean();
  const at = (x, y, z) => `${(100 + (x - z) * 30).toFixed(1)},${(88 + (x + z) * 16 - y * 34).toFixed(1)}`, LOW = -4.2; // 鏡子的高度
  const cell = ({ pos: [x, y, z], face }, i) => {
    if (!(mirror ? 'URFD' : 'URF').includes(face)) return '';
    const a = .5, b = .44, flat = 'UD'.includes(face), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => flat ? at(x + u * b, face === 'U' ? y + a : LOW, z + v * b) : face === 'R' ? at(x + a, y + u * b, z + v * b) : at(x + u * b, y + v * b, z + a));
    return `<polygon points="${pts.join(' ')}" fill="${white.includes(i) ? COLOR.D : on.includes(i) ? COLOR[s[i]] : flat ? '#a5979e' : '#8d7f86'}"/>`;
  };
  const back = pts => `<polygon points="${pts.map(p => at(...p)).join(' ')}" fill="#15090f" stroke="#15090f" stroke-width="6" stroke-linejoin="round"/>`;
  return `<figure class="shot"><svg viewBox="4 -16 192 ${mirror ? 298 : 208}" role="img" aria-label="完成時的模樣：${text}">${back([[-1.5, 1.5, -1.5], [1.5, 1.5, -1.5], [1.5, -1.5, -1.5], [1.5, -1.5, 1.5], [-1.5, -1.5, 1.5], [-1.5, 1.5, 1.5]])}${mirror ? back([[-1.5, LOW, -1.5], [1.5, LOW, -1.5], [1.5, LOW, 1.5], [-1.5, LOW, 1.5]]) : ''}${STICKERS.map(cell).join('')}</svg><figcaption><b>完成時的模樣</b>${text}${mirror ? '底下是鏡子照出來的下面。' : ''}</figcaption></figure>`;
}
const pairThumb = i => { const s = ready(examples[i]), at = digits(s, pairOf(s)); return level().cases[i].diff ? topView(s, false, at) : isoView(s, at); };
// 九宮格：直排看 1 朝上的顏色，橫排看相差幾格，格子裡是第一組
function gridHTML(lv) {
  const cell = (tone, diff) => { const i = lv.cases.findIndex(c => c.tone === tone && c.diff === diff), c = lv.cases[i]; return `<td><button data-demo="${i}" aria-pressed="${course.pick === i && course.mode === 'demo'}" aria-label="${c.name}，${c.first || '直接放'}">${thumb(i)}<b>${c.first || '直接放'}</b><small>${c.id}</small></button></td>`; };
  const ring = [7, 6, 5, 8, '', 4, 9, 10, 3].map(n => `<i data-c="${n ? '.' : 'U'}">${n}</i>`).join('');
  return `<div class="ring"><span aria-hidden="true">${ring}</span><p>上層的位置編號，也標在 3D 方塊的外框上。下方是前面，3 在空位的正上方；空位本身是位置 1（角塊）和 2（邊塊）。${lv.grid === 'left' ? '這一關從 1 往<b>順時針</b>方向數，例如 9 到 6 相差 3。' : '從 1 往<b>逆時針</b>方向數，例如 5 到 8 相差 3，10 的下一格是 3。'}</p></div>
    <table class="nine"><thead><tr><th>相差</th>${['同色', '異色', '白色'].map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${[1, 3, 5].map(d => `<tr><th>${d}</th>${['同色', '異色', '白色'].map(t => cell(t, d)).join('')}</tr>`).join('')}</tbody></table>`;
}
// 數格子讀 F2L：兩張公式表，加上可以自己選數字的 27 種組合
let triple = '113';
const caseName = id => Speed.LEVELS.find(l => l.triple).cases.find(c => c.id === id).name;
function tripleHTML(lv) {
  const cell = (c, cap = '') => { const i = lv.cases.indexOf(c); return `<td${c.star ? ' class="star"' : ''}><button data-demo="${i}" aria-pressed="${course.pick === i && course.mode === 'demo'}" aria-label="${c.name}">${cap && `<span>${cap}</span>`}${thumb(i)}<b class="v"><i>${c.pre || '&nbsp;'}</i>${c.v}</b><small>${c.star ? '★ ' : ''}${c.id}</small></button></td>`; };
  const of = fam => lv.cases.filter(c => c.fam === fam), chips = list => list.map(t => `<button data-triple="${t.code}">${t.code}</button>`).join('');
  const places = [2, 4, 6, 8, 10], spot = (list, p) => list.find(c => c.spots[1] === p), row = (fam, head) => `<tr><th>${head}</th>${places.map(p => cell(spot(of(fam), p))).join('')}</tr>`;
  const inside = side => { const list = of('slot').filter(c => c.side === side), home = spot(list, 2); return `<tr><th>在槽裡<br>白${side}${side === '朝下' ? '' : '<small>2 去躲</small>'}</th>${home ? cell(home) : '<td class="none">已經<br>完成</td>'}${cell(spot(list, 4))}<td class="none" colspan="3">把 2 轉到 4，就是左邊那一格</td></tr>`; };
  return `<h3>1 擺到 3 或在槽裡，看 2 在哪裡</h3><p class="goal">上面一行是送去躲的 U，空白表示不用送；下面一行是公式。按任何一格看示範。</p>
    <table class="nine read"><thead><tr><th>1</th>${places.map(p => `<th>2 在 ${p}${p === 2 ? '<small>槽裡</small>' : ''}</th>`).join('')}</tr></thead><tbody>${row('front', '在 3<br>前面的<br>顏色<small>1 去躲</small>')}${row('right', '在 3<br>右面的<br>顏色<small>1 去躲</small>')}${row('white', '在 3<br>白色朝上<small>2 去躲</small>')}${['朝前', '朝右', '朝下'].map(inside).join('')}</tbody></table>
    <p><b>★ 要做 3 次 V。</b>上面一行先做，就會變成沒有 ★ 的情形，再做下面一行。一共 20 種：沒有 ★ 的 13 種，加上 ★ 7 種。這裡只用 R 和 U；g1、g6、g7 用到 F 的解法更短，在第 8 關。</p>
    <h3>走到哪裡，接著做什麼</h3><div class="scroll"><table class="insert goals"><thead><tr><th>誰去躲</th><th>怎麼看</th><th>另一塊走到</th><th>接著做</th></tr></thead><tbody>
    <tr><th>1 躲在 5</th><td>1 朝上是前面的顏色</td><td>2 走到 6</td><td>U<sup>2</sup> V<sup>−1</sup></td></tr><tr><th>1 躲在 5</th><td>1 朝上是右面的顏色</td><td>2 走到 8</td><td>U V</td></tr>
    <tr><th>2 躲在 4</th><td>做 R 後白色朝上</td><td>1 走到 5</td><td>U V<sup>−1</sup></td></tr><tr><th>2 躲在 4</th><td>做 R 後白色朝旁邊</td><td>1 走到 9</td><td>U<sup>−1</sup> V</td></tr></tbody></table></div>
    <p>每走一格，2 的順序是 4 → 10 → 8 → 6，再回到 4；1 的順序是 3 → 9 → 7 → 5，再回到 3。在槽裡的塊，做 R 會先升上來：2 升到 4，1 升到 3。</p>
    <h3>自己選三個數字</h3><p class="goal">113 就是 V<sup>1</sup> U<sup>1</sup> V<sup>3</sup>，3 也可以寫成 −1。一共有 27 種組合。</p><div id="triple">${pickHTML()}</div>
    <details class="chant" id="all27"><summary>27 種組合完整對照</summary><div><p>按號碼，就會放到上面的「自己選三個數字」。同一格的號碼，開始前 U 要擺的位置可能不同。</p>
      <div class="scroll"><table class="insert"><thead><tr><th>情形</th><th>造成它的</th><th>解開它的</th></tr></thead><tbody>${['', ...lv.cases.filter(c => !c.star).map(c => c.id)].map(id => `<tr><th>${id || '前兩層不變'}</th>${['makes', 'solves'].map(k => `<td>${chips(Speed.TRIPLES.filter(t => t[k] === id))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></details>`;
}
function pickHTML() {
  const t = Speed.TRIPLES.find(t => t.code === triple), notes = [
    !t.makes && '這一條不會動到前兩層，只改變上層。它就是小魚公式，在 OLL 會用到。',
    t.same && `對 1 和 2 來說，${t.code} 和 ${t.same} 的結果完全一樣，只有上層其他塊不同。`,
    t.makes && t.code[2] === '2' && '以 2 結尾的都不用記，上面的表已經有別條可以解同一種情形。',
    `還原的號碼是 ${t.back}：倒過來讀，再把 1 和 3 互換。${t.back === t.code ? '換完還是自己，所以做兩次就會回到原樣。' : ''}`];
  return `${['第一個 U', '第二個 U', '第三個 U'].map((n, k) => `<div class="digit"><span>${n}</span><div class="seg" role="radiogroup" aria-label="${n}">${[1, 2, 3].map(d => `<button role="radio" aria-checked="${+t.code[k] === d}" data-digit="${k}${d}" aria-label="${d}，${['U', 'U2', "U'"][d - 1]}">${d}</button>`).join('')}</div></div>`).join('')}
    <p class="alg"><b>${t.code}</b><code>${t.alg}</code></p>
    ${t.makes ? `<p>從完成的方塊做一次，會<b>造成</b>「${caseName(t.makes)}」。<br>拿來當解法，可以<b>解開</b>「${caseName(t.solves)}」。</p>` : ''}${notes.filter(Boolean).map(n => `<p>${n}</p>`).join('')}
    <div class="row"><button data-play="makes">${t.makes ? '看它造成什麼' : '看它怎麼轉'}</button>${t.makes ? '<button data-play="solves">看它解開什麼</button>' : ''}</div><p id="triplesay" role="status"></p>`;
}
function setTriple(code, focus) { triple = code; $('triple').innerHTML = pickHTML(); addChants($('triple')); if (focus) $('triple').querySelector(`[data-digit="${focus}"]`).focus({ preventScroll: true }); }
async function playTriple(way) {
  if (animating || running) return;
  if (course.mode !== 'read') { course.mode = 'read'; course.pick = -1; drill = null; playing = false; draw(); }
  course.look = null; const t = Speed.TRIPLES.find(t => t.code === triple), log = playLog = [], here = tab, lv = level(), same = () => playLog === log && tab === here && level() === lv;
  const told = x => { if (same() && triple === t.code && $('triplesay')) $('triplesay').textContent = x; };
  state = way === 'solves' ? Cube.apply(clean(), Cube.expand(`(${t.alg})^(-1)`)) : clean(); paint(); drawLoose(); running = true; drawRuns();
  try {
    told(way === 'solves' ? `現在是「${caseName(t.solves)}」，開始做 ${t.code}。` : `從完成的方塊開始做 ${t.code}。`); await new Promise(r => setTimeout(r, calm.matches ? 0 : 900));
    for (const m of Cube.expand(t.alg)) { if (!same()) return; log.push(m); await animate(m, 600); }
    told(way === 'solves' ? '1 和 2 都放好了。' : t.makes ? `變成「${caseName(t.makes)}」了。轉 U ${lv.cases.find(c => c.id === t.makes).hold}，再做 ${lv.cases.find(c => c.id === t.makes).alg}，就能把 1 和 2 放回去。` : '前兩層沒有變，只有上層不同。');
  } finally { running = false; drawRuns(); if (tab === here) drawLoose(); save(); }
}
const thumb = i => { if (level().pair) return pairThumb(i); const v = level().view || (level().set === 'f2l' && 'iso'); return !v ? '' : v === 'iso' ? isoView(ready(examples[i])) : topView(ready(examples[i]), v === 'top'); };
const ready = (ex, lv = level()) => { const p = ex.steps[0].parts, n = lv.speed ? p.findIndex(q => !/^(轉 U 擺好|把空位)/.test(q.label)) : p.length - 1; return Cube.apply(ex.state, p.slice(0, n).flatMap(q => q.moves)); }; // 擺好、還沒做公式
// 中層邊塊：左右插的組成，以及「看朝上的顏色」判斷表
const insertHTML = () => `<div class="alg pairs"><b>右組</b><code>U R U R'</code><b>左組</b><code>U' F' U' F</code><b>右插</b><span>右組，再左組</span><b>左插</b><span>左組，再右組</span></div>
  <p>兩條公式用的是同樣兩組動作，只是順序對調，記住一條就會另一條。</p>
  <h3>看朝上的顏色</h3><p class="goal">數字是 3D 方塊上的位置號碼，2 就是要放進去的位置。後四欄是做公式前先轉的 U。</p>
  <div class="scroll"><table class="insert"><thead><tr><th>朝上的顏色</th><th>公式</th><th>在 10<small>前</small></th><th>在 4<small>右</small></th><th>在 6<small>後</small></th><th>在 8<small>左</small></th></tr></thead><tbody>
  <tr><th>和右面同色</th><td><b>右插</b></td><td>直接做</td><td>U</td><td>U2</td><td>U'</td></tr><tr><th>和前面同色</th><td><b>左插</b></td><td>U'</td><td>直接做</td><td>U</td><td>U2</td></tr></tbody></table></div>`;
// 三軸對稱：去、勾、壓繞著 x、y、z，轉整顆就能互換。每一列都可以在 3D 方塊上看
const axisHTML = ({ same, far }) => {
  const table = list => `<div class="scroll"><table class="insert axis"><tbody>${list.map(([a, b, why]) => `<tr><th><code>${a} = ${b}</code></th><td>${why}</td><td><button data-axis="${a}|${b}" aria-label="看示範：${a} 等於 ${b}">看示範</button></td></tr>`).join('')}</tbody></table></div>`;
  return `<details class="chant" id="axis"><summary>延伸：三軸對稱</summary><div>
    <p>「去、勾、壓」分別繞著 x、y、z 三個軸轉，也就是 R、U、F。先轉整顆方塊，轉一層，再把整顆轉回來，就會變成另一個字：</p>${table(same)}
    <p>這三條其實是同一條。把「去→勾→壓→去」和「x→y→z→x」一起往前推一格，上一條就變成下一條，所以只要記一條。</p>
    <h3>轉三分之一圈</h3><p>捏住右上前的角塊，把整顆方塊轉三分之一圈，上面會到右面、右面到前面、前面到上面。寫成公式就是 x y。</p><div class="row"><button data-axis="x y">看 x y</button></div>
    <p>整條公式也能這樣換軸。把每個字往前推一格，去勾去'勾' 就變成 勾壓勾'壓'，也就是 U F U' F'，效果相同，只是換了方向。</p>
    <h3>換到對面那一層</h3><p>反方向推的時候，會轉到對面那一層，字也要加上「'」。加「'」和換層總是一起出現。</p>${table(far)}
    <p>不論整顆方塊怎麼轉，24 種擺法裡都沒有一種能把右手的公式變成左手的。照鏡子是另一種對稱，所以口訣才需要「-」。</p>
    <p id="axissay" role="status">按「看示範」，看 3D 方塊怎麼轉。</p></div></details>`;
};
// 從完成的方塊做一次等式左邊，再做右邊的反向；回到完成的樣子，就表示兩邊相同
async function showAxis(text) {
  if (course.mode !== 'read' || animating || running) return;
  const [left, right] = text.split('|'), log = playLog = [], here = tab, told = t => { if ($('axissay')) $('axissay').textContent = t; };
  const rest = ms => calm.matches ? 0 : new Promise(r => setTimeout(r, ms)), same = () => playLog === log && tab === here;
  const turn = async word => { for (const m of Cube.expand(word)) { if (!same()) return false; log.push(m); await animate(m, 600); } await rest(500); return same(); };
  state = clean(); paint(); drawLoose(); running = true; drawRuns();
  try {
    for (const w of left.split(' ')) { const m = Cube.expand(w)[0]; told(`${left}：現在做 ${w === m ? w : `${w}（${m}）`}，${say(m)}。`); if (!await turn(w)) return; }
    if (!right) return told('上面到了右面，右面到了前面，前面到了上面。右上前的角塊沒有離開原位。');
    const back = `(${right})'`; told(`做完了。現在反過來做 ${Cube.expand(back)[0]}，如果回到完成的樣子，就表示左邊等於 ${right}。`); await rest(1200); if (!same() || !await turn(back)) return;
    log.length = 0; told(Cube.isSolved(state) ? `回到完成的樣子了，所以 ${left} = ${right}。` : '結果不同。');
  } finally { running = false; drawRuns(); if (tab === here) drawLoose(); save(); }
}
/* ── 列印講義 ── claude.ai 的網頁不能叫出列印視窗，所以改成下載一份講義網頁，打開後再列印；直接開檔案時就開新分頁 */
const handoutView = {
  say, color: COLOR, get hold() { return holdText(clean()); }, shot: lv => shotHTML(lv.stage, lv.picture),
  thumb(lv, c) { // 每次重新出一個例子，和畫面上的例子無關
    const ex = exampleOf(lv, c), s = ready(ex, lv), piece = ex.steps[0].focus?.[0], v = c.view || lv.view;
    if (lv.pair) { const at = digits(s, pairOf(s)); return c.diff ? topView(s, false, at) : isoView(s, at); }
    if (v && v !== 'iso') return topView(s, v === 'top');
    return isoView(s, null, lv.speed ? undefined : [piece]);
  },
};
$('printparts').insertAdjacentHTML('beforeend', Handout.PARTS.map(p => `<label><input type="checkbox" value="${p.id}"><span>${p.name}<small>${p.note}</small></span></label>`).join(''));
const printMsg = (t, bad) => { $('printmsg').textContent = t; $('printmsg').className = bad ? 'bad' : 'goal'; }, printParts = () => [...$('printparts').querySelectorAll(':checked')].map(e => e.value);
const canPrint = () => !!downloads || !window.claude?.use;
function drawPrint() { $('printgo').textContent = window.claude?.use ? '下載講義' : '開啟講義'; $('printgo').disabled = !canPrint() || !printParts().length; if (!canPrint()) printMsg('這裡不能下載自選的講義，請用下面做好的 PDF。'); }
document.querySelector('[data-print]').onclick = () => {
  if (animating) return; playing = false; draw(); printMsg('');
  const want = tab === 'theory' ? ['theory'] : level().speed ? ['speed'] : ['new', 'review']; $('printparts').querySelectorAll('input').forEach(e => { e.checked = want.includes(e.value); });
  drawPrint(); $('printbox').showModal();
};
$('printbox').onchange = () => { printMsg(''); drawPrint(); };
$('printclose').onclick = () => $('printbox').close();
$('printgo').onclick = async () => {
  const on = id => $(id).checked, html = Handout.build({ parts: printParts(), chant: on('pr-chant'), left: on('pr-left'), letters: on('pr-letters'), blank: on('pr-blank') }, handoutView);
  if (!downloads) { const w = window.open(''); if (!w) return printMsg('瀏覽器擋住了新分頁，請允許這個網頁開新視窗，再按一次。', true); w.document.write(html); w.document.close(); return printMsg('講義已經在新分頁打開，按上面的「列印」。'); }
  try { await downloads.save({ filename: '魔術方塊講義.html', data: html }); printMsg('已下載「魔術方塊講義.html」。用瀏覽器打開，再按上面的「列印」。'); }
  catch (err) { printMsg(err?.code === 'declined' ? '沒有下載。' : err?.code === 'rate_limited' ? '剛才的下載還沒結束，請稍等再試一次。' : '這裡不能下載自選的講義，請用下面做好的 PDF。', err?.code !== 'declined'); }
};
function drawLevels() {
  const n = course.level;
  $('levels').innerHTML = LEVELS.map((l, i) => `<li><button data-l="${i}" class="${course.done.includes(i) ? 'done' : ''}" ${i === n ? 'aria-current="step"' : ''}><small>${course.done.includes(i) ? '✓' : i + 1}</small>${l.name}</button></li>`).join('');
  { const box = $('levels'), cur = box.querySelector('[aria-current]').parentNode; box.scrollLeft = cur.offsetLeft - box.offsetLeft - 16; }
}
function drawCourse() {
  if (level().kind === 'theory') return TheoryView.draw();
  delete $('level').dataset.theory; TheoryView.unpin(); document.querySelector('[data-chant]').hidden = false;
  document.querySelector('[data-print]').hidden = course.mode === 'drill'; $('lesson').innerHTML = ''; // 兩頁共用「下一步」的說明列
  const lv = level(), n = course.level, key = lv.key; drawLevels();
  const cases = (library() ? [] : lv.cases || []).map((c, i) => lv.triple || lv.grid && c.diff ? '' : `<li><button data-demo="${i}" aria-pressed="${course.pick === i && course.mode === 'demo'}">${thumb(i)}<span><b>${c.name}</b>${c.see}${c.alg ? `<code>${c.alg}</code>` : ''}</span></button>${c.alg ? PASTE('c' + i) : ''}</li>`).join('');
  // 練習時收起說明，讓題目和按鈕靠近方塊
  $('level').innerHTML = course.mode === 'drill' ? `<div class="row back"><p class="goal">第 ${n + 1} 關：${lv.name}</p><button data-l="${n}">回到說明</button></div>` : `<p class="goal">第 ${n + 1} 關，共 ${LEVELS.length} 關</p><h2>${lv.name}</h2><p class="see">${lv.goal}</p>${lv.picture ? shotHTML(lv.stage, lv.picture) : ''}${lv.text.map(t => `<p>${t}</p>`).join('')}` +
    (key ? `<p class="alg"><b>${Lesson.NAME[key]}</b><code>${Lesson.ALG[key]}</code></p>${PASTE('key')}` : '') +
    (lv.insert ? insertHTML() : '') +
    (lv.parts ? `<ul class="cases">${lv.parts.map(([a, b], i) => `<li><button data-part="${i}" aria-pressed="${course.mode === 'read' && course.pick === i}"><span><b>${a}</b>${b}</span></button></li>`).join('')}</ul>` : '') +
    (lv.moves ? `<div class="chips">${lv.moves.map(m => `<button data-try="${m}" aria-label="${m}，${say(m)}">${m}</button>`).join('')}</div><p id="trysay" class="goal" role="status">按一下，看 3D 方塊怎麼轉。</p>` : '') +
    (lv.axis ? axisHTML(lv.axis) : '') +
    (lv.grid ? gridHTML(lv) + `<p class="goal">按任何一格看示範。小圖是從上面往下看，已經擺好位置。</p>` : '') +
    (lv.triple ? tripleHTML(lv) : '') +
    (cases ? `<h3>${lv.grid ? '角塊在槽裡' : '看示範'}</h3>${lv.view ? '<p class="goal">小圖是從上面往下看，已經擺成可以做公式的樣子，下方是前面。</p>' : lv.set === 'f2l' ? `<p class="goal">小圖${lv.pair && lv.cases.some(c => c.diff && !lv.grid) ? '有的從右前方看，有的從上面往下看，都' : '是從右前方看，'}已經擺成可以做公式的樣子。</p>` : ''}<ul class="cases">${cases}</ul>` : '');
  $('drill').innerHTML = lv.kind === 'timer' ? timerHTML() : course.mode === 'demo' ? demoHTML() : course.mode === 'drill' ? drillHTML() : library() ? poolHTML() : `<div class="row"><button class="main" data-round="0">${lv.kind === 'final' ? '開始挑戰' : '開始練習'}</button></div>`;
  if (lv.kind !== 'timer' && course.mode !== 'drill') { $('drill').insertAdjacentHTML('afterbegin', '<div id="loose"></div>'); drawLoose(); if (course.mode === 'read' && legend(course.look?.step)) $('level').querySelector('.see').insertAdjacentHTML('afterend', `<p class="goal">3D 方塊是「${lv.cases[0].name || lv.cases[0].id}」的例子，${legend(course.look.step)}</p>`); }
  placeBox(); drawRuns();
  { const before = $(lv.kind === 'review' ? 'drill' : 'scramble'); if (before.nextElementSibling !== $('cards')) before.after($('cards')); } // 總複習的公式卡緊接在說明後面
  $('cards').innerHTML = !library() || course.mode === 'drill' ? '' : lv.kind === 'review' ? reviewHTML() : cardsHTML(); $('sheet').hidden = !!lv.speed || lv.kind === 'review';
  if (course.mode === 'demo') { drawBar(); if (pos < lesson.flat.length) drawSay(lesson.flat[pos].move); }
  for (const id of ['level', 'drill', 'cards', 'sheet']) addChants($(id));
  { const b = document.querySelector('[data-chant]'); b.textContent = chanting ? '隱藏口訣' : '顯示口訣'; b.setAttribute('aria-pressed', chanting); $('chantstyle').hidden = !chanting; $('chantstyle').querySelectorAll('button').forEach(e => e.setAttribute('aria-checked', e.dataset.style === Chant.style)); $('chanthelp').hidden = !chanting || !['level', 'drill', 'cards'].some(id => $(id).querySelector('.say')); }
  paint();
}
function demoHTML() {
  const { steps, flat, bounds } = lesson, k = currentStep(), st = steps[k], i = course.pick, c = level().cases[i], lib = library(), name = course.left && lib && level().kind === 'review' ? `-(${c.id})` : c.name || c.id, hand = onLeft() ? ' data-left' : '';
  const again = `<button data-demo="${i}"${hand}>換一個例子</button>${lib ? `<button data-know="${i}" aria-pressed="${learned.has(c.id)}">${learned.has(c.id) ? '✓ 記住了' : '標記為記住了'}</button><button class="main" data-pool="${i}"${hand}>練這一種</button>` : '<button class="main" data-round="0">我來練習</button>'}${PASTE('demo')}`;
  if (!st) return `<h2>示範完成</h2><p>「${name}」就是這樣做。</p><div class="row"><button data-p="0">再看一次</button>${again}</div>`;
  return `<p class="goal">示範：${name}${steps.length > 1 ? `（第 ${k + 1} 小步，共 ${steps.length} 小步）` : ''}。按下面的「下一步」或「自動播放」。${level().pair ? `外框上變成黑底的號碼，是下一步要把 1、2 轉到的位置。${level().triple ? '寫著「藏」的是躲到後面的那一塊，從鏡子裡看得到。' : ''}` : legend(st)}</p><h2>${st.title}</h2><p class="see">${st.see}</p>${partsHTML(st.parts, bounds[k], pos)}<p id="say" aria-live="polite"></p><div class="row">${again}</div>`;
}
function drillHTML() {
  if (drill.pool) return poolDrill();
  const lv = level(), d = drill, r = lv.rounds[d.round], lastRound = d.round === lv.rounds.length - 1, lastLevel = course.level === LEVELS.length - 1;
  const ask = d.find ? `點一下${ZH_(d.find)}${PIECE[d.find.length]}` : r.name, head = `<p class="goal">練習第 ${d.round + 1} 題，共 ${lv.rounds.length} 題</p><h2>${ask}</h2>`;
  if (d.ok) {
    const well = d.find ? `找到了，有圓點的就是${ZH_(d.find)}${PIECE[d.find.length]}。` : lv.kind === 'final' ? (d.seen ? `六面完成！這次看了 ${d.seen} 次提示。再挑戰一次，看能不能少看幾次。` : '六面完成，而且沒有看提示。你已經學會還原魔術方塊了！') : `完成！一共轉了 ${d.log.length} 下${lv.speed && !d.target && d.time ? `，${Speed.show(d.time)} 秒` : ''}。`;
    return `${head}<p id="say" role="status">${well}</p><div class="row">${!lastRound ? `<button class="main" data-round="${d.round + 1}">下一題</button>` : !lastLevel ? `<button class="main" data-l="${course.level + 1}">下一關：${LEVELS[course.level + 1].name}</button>` : ''}<button data-round="${d.round}">${lv.kind === 'final' ? '再挑戰一次' : '同一種再練一題'}</button></div>`;
  }
  if (d.find) return `${head}<p>直接點 3D 方塊或鏡子裡的貼紙，拖曳可以換角度。</p>${d.note ? `<p id="say" role="status">${d.note}</p>` : ''}<div class="row"><button data-round="${d.round}">換一題</button></div>`;
  return `${head}<p>拖曳貼紙轉動，或用下面的按鈕。<span class="mouse">按住滑鼠右鍵拖曳貼紙是整顆轉動。</span>${r.path ? '' : `目標：${lv.kind === 'final' ? '六面都完成。' : lv.goal}`}</p>${turnHTML(r)}`;
}
// 轉動按鈕、提示和操作列
function turnHTML(r) {
  const lv = level(), d = drill, h = d.hint, p = h && Course.along(h.start, h.moves, state), key = m => `<button data-turn="${m}" aria-label="${m}，${say(m)}">${m}</button>`;
  const help = !h ? '' : `<div class="hint">${h.given ? '' : `<h3>${h.step.title}</h3><p>${h.step.see}</p>${legend(h.step) ? `<p class="goal">${legend(h.step)}</p>` : ''}`}${h.open ? partsHTML(h.step.parts, 0, p.at) : ''}${p.at < 0 ? `<p class="bad">和${h.given ? '題目' : '提示'}不一樣了。按「復原一步」退回${h.given ? '' : '，或按「重新提示」從現在的樣子往下教'}。</p>` : p.half ? '<p>半圈轉了一半，再轉一次。</p>' : ''}
    <div class="row">${h.open ? '' : '<button data-do="open">看公式</button>'}${p.at < 0 ? '' : `<button data-do="auto">${d.auto ? '暫停' : '做給我看'}</button>${h.open ? PASTE('hint') : ''}`}</div></div>`;
  const more = lv.speed ? extraKeys(lv) : [];
  return `${d.note ? `<p id="say" role="status">${d.note}</p>` : ''}
    <div class="keys six">${['R', 'U', 'F', 'L', 'y', "R'", "U'", "F'", "L'", "y'"].map(key).join('')}</div>${more.length ? `<div class="keys more">${more.flatMap(m => [m, m + "'"]).map(key).join('')}</div>` : ''}
    <div class="row">${r.path ? '' : `<button data-do="hint">${h ? '重新提示' : '提示'}</button>`}<button data-do="undo" ${d.log.length ? '' : 'disabled'}>復原一步</button><button data-do="retry" ${d.log.length ? '' : 'disabled'}>重來這一題</button>${r.path ? '' : `<button ${d.pool ? 'data-pool="same"' : `data-round="${d.round}"`}>換一題</button>`}</div>${help}`;
}
$('p-course').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  const { l, demo, part, round, turn, p, pool, know } = b.dataset, act = b.dataset.do, to = b.dataset.try;
  if (act === 'auto') { if (drill.auto) drill.auto = false; else showMe(); return; }
  if (animating || drill?.auto || running) return;
  if (b.dataset.timer) { timerAct(b.dataset.timer); return; }
  if ('chant' in b.dataset) { chanting = !chanting; drawCourse(); save(); return; }
  if (b.dataset.style) { Chant.style = b.dataset.style; drawCourse(); save(); return; }
  if (b.dataset.paste) { pasteFormula(b.dataset.paste); return; }
  if ('lefts' in b.dataset) { lefts = !lefts; drawCourse(); $('cards').querySelector('[data-lefts]').focus({ preventScroll: true }); save(); return; }
  if ('veil' in b.dataset) { veiled = !veiled; peeked.clear(); drawCourse(); return; }
  if (b.dataset.peek) { peeked.add(+b.dataset.peek); drawCourse(); $('cards').querySelectorAll('.review>li')[b.dataset.peek].querySelector('[data-demo]').focus({ preventScroll: true }); return; }
  if (l) { openLevel(+l); scrollTo(0, 0); }
  else if (demo) openDemo(+demo, 'left' in b.dataset);
  else if (round) openRound(+round);
  else if (pool) openRound(0, pool === 'same' ? drill.pool : poolOf(pool), pool === 'same' ? drill.left : 'left' in b.dataset);
  else if (know) { const id = level().cases[know].id; if (!learned.delete(id)) learned.add(id); const all = level().cases.every(c => learned.has(c.id)), k = course.done.indexOf(course.level); if (all && k < 0) course.done.push(course.level); if (!all && k >= 0) course.done.splice(k, 1); drawCourse(); save(); }
  else if (turn) drillTurn(turn);
  else if (part) { if (course.mode !== 'read') { course.mode = 'read'; course.look = null; drill = null; playLog = []; } course.pick = +part; shown = KIND[LEAD[level().parts[part][0]]](); draw(); }
  else if (b.dataset.digit) { const [k, d] = b.dataset.digit; setTriple([...triple].map((x, i) => i === +k ? d : x).join(''), b.dataset.digit); }
  else if (b.dataset.triple) { setTriple(b.dataset.triple); $('triple').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
  else if (b.dataset.play) await playTriple(b.dataset.play);
  else if (b.dataset.axis) await showAxis(b.dataset.axis);
  else if (to) { if (course.mode !== 'read') { course.mode = 'read'; course.look = null; drill = null; playLog = []; state = clean(); draw(); } $('trysay').textContent = `${to}：${say(to)}`; playLog.push(to); await animate(to, 500); drawRuns(); drawLoose(); }
  else if (p && course.mode === 'demo') pick(+p);
  else if (p && drill?.hint) { const { start, moves } = drill.hint, h = Course.along(start, moves, state); if (+p === h.at) drillTurn(h.half || moves[h.at]); }
  else if (act === 'unplay' || act === 'fresh') looseAct(act);
  else if (act === 'hint') { hintNow(); drawCourse(); save(); }
  else if (act === 'open') { drill.hint.open = true; drawCourse(); }
  else if (act === 'undo') { const d = drill; if (!d.log.length) return; d.note = ''; await animate(Cube.invert(d.log.pop()), 220); drawCourse(); save(); }
  else if (act === 'retry') { state = [...drill.start]; drill.log = []; drill.note = ''; if (!drill.hint?.given) drill.hint = null; drawCourse(); save(); }
};
const TheoryView = theoryView({ $, esc, level, clean, animate, spin, paint, drawLoose, drawRuns, drawLevels, save, get course() { return course; }, get LEVELS() { return LEVELS; }, get tab() { return tab; }, get animating() { return animating; },
  get running() { return running; }, set running(v) { running = v; }, get playLog() { return playLog; }, set playLog(v) { playLog = v; }, get state() { return state; }, set state(v) { state = v; } });
$('sheet').querySelector('div').innerHTML = `<table><tbody>${[['上下互換', Lesson.ALG.corner, '白色朝右'], ['倒著做', "(R U R' U')^(-1)", '白色朝前'], ['做 3 次', "(R U R' U')^3", '白色朝上'], ['右插', Lesson.ALG.right, '朝上的顏色和右面相同'], ['左插', Lesson.ALG.left, '朝上的顏色和前面相同'],
  ...[['cross', '線擺橫的，L 擺左後'], ['sune', '魚頭擺左前'], ['corners', '同色的兩角在左'], ['edges', '完成的一面在後']].map(([k, w]) => [Lesson.NAME[k], Lesson.ALG[k], w])].map(([a, b, c]) => `<tr><th>${a}</th><td><code>${b}</code></td><td>${c}</td></tr>`).join('')}</tbody></table>`;
$('mine').dataset.text = `${Object.keys(Lesson.NAME).map(k => `${Lesson.NAME[k]} = ${Lesson.ALG[k]}`).join('\n')}\n#--------\n上十字   # 想做哪一條，就寫哪個名字`;
// 記住學到哪裡；練習到一半也會留著
function snapTrack(t) {
  const now = t === track && inCourse(), at = TRACKS[t].at, d = now ? drill : TRACKS[t].drill;
  return { level: at.level, done: at.done, drill: at.mode === 'drill' && d && !d.ok ? { round: d.round, pool: d.pool, left: d.left, one: d.one, start: d.start, log: d.log, seen: d.seen, find: d.find } : null };
}
// 加速課程從 12 關改成 15 關：第 4 關換成新的，後面的往後移 3 關
const moved = c => { if (!c) return c; const to = n => n > 3 ? n + 3 : n; return { level: to(c.level), done: (Array.isArray(c.done) ? c.done : []).filter(n => n !== 3).map(to), drill: c.level === 3 ? null : c.drill }; };
// 又多了第 6 關「F2L 數格子」，後面的往後移 1 關
const pushed = c => c && { ...c, level: c.level > 4 ? c.level + 1 : c.level, done: (Array.isArray(c.done) ? c.done : []).map(n => n > 4 ? n + 1 : n) };
// 新手課程多了「總複習」：最後一關「自己還原」從第 11 關變成第 12 關
const shifted = c => c && { level: c.level > 9 ? c.level + 1 : c.level, done: (Array.isArray(c.done) ? c.done : []).map(n => n > 9 ? n + 1 : n), drill: c.drill };
function readTrack(t, c) {
  const { at, levels } = TRACKS[t]; if (!c || !levels[c.level]) return;
  at.level = c.level; at.done = (Array.isArray(c.done) ? c.done : []).filter(i => levels[i]); TRACKS[t].resume = c.drill;
}
function readExtra(d) {
  chanting = d.chanting !== false; Chant.style = d.chantstyle; lefts = d.lefts !== false;
  for (const id of Array.isArray(d.learned) ? d.learned : []) learned.add(String(id));
  times = (Array.isArray(d.times) ? d.times : []).filter(r => Number.isFinite(r?.t) && r.t > 0).map(r => ({ t: r.t, pen: ['+2', 'DNF'].includes(r.pen) ? r.pen : '', s: String(r.s || '') })).slice(-500);
}
function resumeCourse() {
  if (drill && course.mode === 'drill') { state = Cube.apply([...drill.start], drill.log); return; } // 從別的分頁回來
  if (course.mode === 'demo') { course.mode = 'read'; }
  const r = TRACKS[track].resume, lv = level(); TRACKS[track].resume = null; openLevel(course.level);
  if (!r || !Array.isArray(r.log)) return;
  if (r.pool && !(library() && Array.isArray(r.pool) && r.pool.length && r.pool.every(i => lv.cases[i]))) return;
  if (!r.pool && (!lv.rounds[r.round] || lv.rounds[r.round].path || lv.rounds[r.round].find)) return;
  if (!/^[URFDLB]{54}$/.test(r.start)) return;
  try { const s = Cube.apply([...r.start], r.log); if (!Cube.check(s).ok) return; course.mode = 'drill'; drill = { round: r.round, pool: r.pool, left: lv.kind === 'review' && r.left === true, one: r.one, broken: true, start: r.start, log: r.log, seen: r.seen | 0, ok: false, note: '' }; state = s; } catch { /* 存檔壞了就從說明開始 */ }
}

/* ── 原視角：拿法與觀看角度 ── */
// 換拿法只是把整顆方塊換個方向，不會動到打亂的狀態
function rehold() {
  if (tab === 'learn') { // 從目前這一小步的開頭，用新的拿法重新安排教學
    const from = lesson.bounds[currentStep()] ?? lesson.flat.length;
    goTo(from); regrip(); teach(state);
  } else if (!inCourse()) { regrip(); freeLog = []; }
  if (inCourse()) { marks = Cube.apply(marks, Cube.turnsTo(kept, hold.top, hold.front)); kept = held(kept); openLevel(course.level); }
  fillLog = fillLog.map(turned); base &&= turned(base);
}
function drawHold() {
  for (const [id, k] of [['picktop', 'top'], ['pickfront', 'front']]) $(id).innerHTML = [...FACES].map(f =>
    `<button role="radio" id="${id}-${f}" data-c="${f}" aria-checked="${hold[k] === f}" ${k === 'front' && (f === hold.top || f === OPP(hold.top)) ? 'disabled' : ''}>${ZH[f]}</button>`).join('');
  $('holdnow').textContent = `目前：${holdText()}`;
}
function setHold(top, front) {
  if (front === top || front === OPP(top)) front = [...'BFRLUD'].find(f => f !== top && f !== OPP(top));
  hold = { top, front }; rehold(); drawHold(); draw(); save();
}
$('sethold').onclick = () => { if (animating) return; playing = false; draw(); drawHold(); $('keepview').textContent = '記住目前的觀看角度'; $('holdbox').showModal(); };
$('picktop').onclick = e => { const c = e.target.dataset.c; if (c) { setHold(c, hold.front); $('picktop-' + c).focus(); } };
$('pickfront').onclick = e => { const c = e.target.dataset.c; if (c) { setHold(hold.top, c); $('pickfront-' + c).focus(); } };
$('keepview').onclick = () => { angle[mirrors ? 'on' : 'off'] = [rx, ry]; $('keepview').textContent = '已記住這個角度'; save(); };
$('holdreset').onclick = () => { angle = {}; [rx, ry] = home(); look(); $('keepview').textContent = '記住目前的觀看角度'; setHold(HOLD.top, HOLD.front); };
$('holdok').onclick = () => $('holdbox').close();

/* ── 存檔：登入時存在使用者自己的私人空間，否則存在這個瀏覽器 ── */
let opened = null; // 最近載入或儲存的存檔
let cloud = null, cloudItems = new Map(), downloads = null, sureId = null, cloudNote = 'wait';
const LOCAL = 'cube-trainer-saves';
const readLocal = () => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(LOCAL)) || {})); } catch { return new Map(); } };
const writeLocal = m => localStorage.setItem(LOCAL, JSON.stringify(Object.fromEntries(m)));
// 同一顆方塊兩邊都有時，用比較新的那一份
const newer = (a, b) => !b || (a?.savedAt || 0) > (b.savedAt || 0);
const merged = () => { const m = new Map(cloudItems); for (const [k, r] of readLocal()) if (newer(r, m.get(k))) m.set(k, r); return m; };
const allSaves = () => [...merged()].flatMap(([, r]) => { try { return [Records.read(r)]; } catch { return []; } }).sort((a, b) => b.savedAt - a.savedAt);
const libMsg = (t, bad) => { $('libmsg').textContent = t; $('libmsg').className = bad ? 'bad' : ''; };
const two = n => String(n).padStart(2, '0'), when = t => { const d = new Date(t); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
// 要存的內容：還原中存「開始時的方塊＋解法＋進度」，其他分頁存目前的方塊
function current() {
  if (tab === 'learn') return lesson.flat.length ? { state: lesson.start.join(''), marks: lesson.marks, steps: lesson.steps, method, short: found, pos } : hunt ? { state: lesson.start.join(''), marks: lesson.marks, method: 'basic', steps: Records.plan(lesson.start, 'basic').steps, pos: 0 } : null;
  const s = state.join(''); if (s.includes('.')) return { state: s, marks, steps: [], pos: 0 }; // 有灰色格：只存樣子，沒有解法
  if (!Cube.check(state).ok || (Cube.isSolved(state) && !custom())) return null;
  const plain = method === 'short' ? 'basic' : method; // 最短解要到「跟著還原」才會開始找
  return { marks, method: plain, ...(opened?.state === s && opened.method === method ? { state: s, method, short: opened.short, steps: opened.steps, pos: opened.pos } : { state: s, steps: Records.plan(state, plain).steps, pos: 0 }) };
}
async function put(rec) {
  const { state: s, marks: m0 } = Records.read(rec), key = Records.id(s, m0); // 存檔裡的順序和程式內部不同
  if (cloud) try { await cloud.doc(key).set(rec); cloudItems.set(key, rec); const m = readLocal(); if (m.delete(key)) writeLocal(m); return '已存到你的帳號'; } catch (e) {
    if (e?.code === 'quota_exceeded') throw new Error('存檔空間滿了，請先刪除不需要的存檔。');
    if (e?.code !== 'unavailable' && e?.code !== 'resource_exhausted') { cloud = null; cloudNote = 'off'; } // 這位使用者不能寫入，改存瀏覽器
  }
  const m = readLocal(); m.set(key, rec);
  try { writeLocal(m); } catch { throw new Error('這個瀏覽器不允許存檔。可以改用「存成檔案」。'); }
  return '已存在這個瀏覽器';
}
const brief = t => { const one = t.replace(/\s*\n\s*/g, '；'); return one.length > 60 ? one.slice(0, 60) + '…' : one; };
function drawLibrary() {
  const saves = allSaves(), now = current(), same = now && saves.find(r => r.id === Records.id(now.state, now.marks));
  $('savename').disabled = $('savego').disabled = !now; $('savego').textContent = same ? '更新存檔' : '儲存';
  $('where').textContent = cloudNote === 'ok' ? '存檔放在你的帳號裡，換一台電腦或手機登入也看得到，其他人看不到。' : cloudNote === 'wait' ? '正在連接你的帳號…目前先顯示這個瀏覽器裡的存檔。' : '目前存在這個瀏覽器裡。要換裝置使用，請先存成檔案。';
  const face = (s, k) => `<span>${[...s.slice(k * 9, k * 9 + 9)].map(c => `<i data-c="${c}"></i>`).join('')}</span>`;
  $('saves').innerHTML = saves.map(r => `<li data-id="${r.id}"><div class="thumb" aria-hidden="true">${face(r.state, 0)}${face(r.state, 2)}${face(r.state, 1)}</div>
    <div><b>${esc(r.name)}</b><small>${when(r.savedAt)}${r.marks.some(Boolean) ? '，有標記' : ''}，${!r.total ? (r.state.includes('.') ? '有灰色格，沒有解法' : '完成的方塊') : `${METHOD[r.method][0]}，`}${!r.total ? '' : r.pos >= r.total ? '已完成' : r.pos ? `做到第 ${r.pos} 個動作，共 ${r.total} 個` : '還沒開始'}</small>${r.counts.length ? `<small>${r.counts.map(([m, k]) => `${METHOD[m][0].replace('解法', '')} ${k} 步`).join('、')}</small>` : ''}${r.formula ? `<small>原式：${esc(brief(r.formula.text))}</small>` : ''}</div>
    <div class="row">${r.total ? `<button data-do="learn">${r.pos && r.pos < r.total ? '接續解法' : '看解法'}</button>` : ''}<button data-do="fill">載入方塊</button>${downloads || !window.claude?.use ? '<button data-do="file">存成檔案</button>' : ''}<button data-do="del" class="${sureId === r.id ? 'sure' : ''}">${sureId === r.id ? '確定刪除？' : '刪除'}</button></div></li>`).join('') || '<li><p>還沒有存檔。</p></li>';
}
function openLibrary(saving) {
  if (playing && afterTurn(() => openLibrary(saving)) || animating) return; if (showing()) drawPlayer();
  sureId = null; const now = current(), same = now && allSaves().find(r => r.id === Records.id(now.state, now.marks));
  $('savename').value = same ? same.name : now ? `方塊 ${when(Date.now())}` : '';
  libMsg(now ? '' : '目前的方塊已經完成，或顏色填得不對，所以不能存。'); drawLibrary(); $('library').showModal();
  if (saving && now) $('savename').select();
}
function openRecord(r, where) {
  opened = r; sample = false; playing = false; state = [...r.state]; marks = r.marks.slice(); hold = { top: state[4], front: state[22] }; // 連同存檔時的拿法一起還原
  freeLog = []; fillLog = []; if (r.steps.length) method = r.method; if (r.shortest) { layers = r.shortest.layers; remember(r); } if (r.generate && !born.has(r.state)) born.set(r.state, { moves: r.generate, proven: false });
  if (r.formula) tell(r.state, r.formula);
  if (where === 'learn') teach(state, r.pos >= r.total ? 0 : r.pos, r.steps);
  tab = where; badCells = []; draw(); save(); $('library').close(); scrollTo(0, 0);
}
document.querySelectorAll('[data-lib]').forEach(b => b.onclick = () => openLibrary(b.dataset.lib === 'save'));
$('libclose').onclick = () => $('library').close();
$('saveform').onsubmit = async e => {
  e.preventDefault(); const now = current(); if (!now) return;
  const name = $('savename').value.trim() || `方塊 ${when(Date.now())}`; $('savego').disabled = true; libMsg('儲存中…');
  const s = [...now.state], rec = Records.make({ ...now, name, formula: toldFor(now.state), generate: s.includes('.') ? null : known(now.state)?.moves, shortest: shortestOf(now.state) });
  try { const place = await put(rec); opened = Records.read(rec); sample = false; libMsg(`「${rec.name}」${place}${rec.total ? '，包含完整解法' : ''}。`); if (tab === 'learn') drawLearn(); save(); }
  catch (err) { libMsg(err.message, true); }
  drawLibrary();
  // 先存好，再慢慢找生成公式補進去。這段時間內存檔被更新或刪除，就不補
  if (rec.generate && rec.solutions?.[Records.NAMES.short] || !opened || opened.savedAt !== rec.savedAt) return;
  const { id } = opened, g = await generate(s, 4000), same = () => merged().get(id)?.savedAt === rec.savedAt;
  if (g && same()) try { await put(Records.make({ ...now, name, savedAt: rec.savedAt, formula: toldFor(now.state), generate: g.moves, shortest: shortestOf(now.state) })); if ($('library').open) drawLibrary(); } catch { /* 存成檔案時會再補一次 */ }
};
$('saves').onclick = async e => {
  const act = e.target.dataset.do, id = e.target.closest('li')?.dataset.id; if (!act) return;
  const r = allSaves().find(x => x.id === id); if (!r) return;
  if (act === 'learn' || act === 'fill') return openRecord(r, act);
  if (act === 'file') {
    if (r.total && !(r.generate && r.shortest)) { libMsg('正在找生成公式和步數最少的解法…'); r.generate = (await generate([...r.state], 3000))?.moves; r.shortest ||= shortestOf(r.state); } // 舊存檔沒有，存成檔案前補上
    const text = JSON.stringify(Records.make(r), null, 1), filename = `${r.name.replace(/[\\/:*?"<>|]/g, '-')}.json`;
    if (downloads) try { await downloads.save({ filename, data: text }); libMsg(`已把「${r.name}」存成檔案。`); } catch (err) { libMsg(err?.code === 'declined' ? '沒有存成檔案。' : '這裡不能存檔案，請改用電腦的瀏覽器開啟。', err?.code !== 'declined'); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    return;
  }
  if (sureId !== id) { sureId = id; drawLibrary(); document.querySelector('#saves .sure')?.focus(); return; }
  sureId = null;
  try { if (cloudItems.has(id)) { if (!cloud) throw 0; await cloud.doc(id).delete(); cloudItems.delete(id); } const m = readLocal(); if (m.delete(id)) writeLocal(m); libMsg(`已刪除「${r.name}」。`); }
  catch { libMsg('刪除沒有成功，請再試一次。', true); }
  drawLibrary();
};
$('pickfile').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (f.size > 300000) throw new Error('這個檔案太大，不是魔術方塊教室的存檔。');
    let data; try { data = JSON.parse(await f.text()); } catch { throw new Error('讀不懂這個檔案，請選擇從這裡存出來的 .json 檔。'); }
    const r = Records.read(data), old = allSaves().find(x => x.id === r.id);
    if (old) libMsg(`「${old.name}」是同一顆方塊，已經在存檔裡，沒有覆蓋。`); else libMsg(`「${r.name}」${await put(Records.make(r))}。`);
    drawLibrary();
  } catch (err) { libMsg(err.message, true); }
};
async function connect() {
  const use = n => Promise.resolve(window.claude?.use?.(n)).catch(() => null);
  use('downloads').then(d => { downloads = d; if ($('library').open) drawLibrary(); if ($('printbox').open) { printMsg(''); drawPrint(); } });
  const [db, user] = await Promise.all([use('db'), use('user')]), uid = db && await user?.id();
  const off = () => { cloudNote = 'off'; if ($('library').open) drawLibrary(); };
  if (!uid) return off();
  const box = db.collection('data/users/' + uid); let synced = false;
  const timer = setTimeout(off, 10000);
  box.onSnapshot(async snap => {
    cloudItems = new Map(snap.docs.map(d => [d.id, d.data()]));
    if (!snap.metadata.fromCache) {
      clearTimeout(timer);
      if (!synced) { synced = true; cloud = box; cloudNote = 'ok'; for (const [k, r] of readLocal()) if (newer(r, cloudItems.get(k))) await put(r).catch(() => {}); } // 連上前先存在瀏覽器的，補存到帳號
    }
    if ($('library').open) drawLibrary();
  }, () => { clearTimeout(timer); cloud = null; off(); });
}

/* ── 分頁、鍵盤、保存 ── */
function show(t) {
  if (afterTurn(() => show(t))) return;
  playing = false;
  if (inCourse() && t !== tab) { stash(); state = kept; tab = ''; } // 課程用自己的方塊，離開時換回原本那顆
  if (tab !== t) { // 離開時轉回原來的拿法
    if (tab === 'free') freeLog.push(...Cube.turnsTo(state, hold.top, hold.front));
    regrip(); if (tab === 'free') freeKey = freeId();
    if (t === 'free' && (freeId() !== freeKey || !base)) { freeLog = []; base = shot(); } // 方塊在別頁變過，舊的復原紀錄不能用
  }
  if (t === 'learn' && !Cube.check(state).ok) { tab = 'fill'; t = 'fill'; }
  if (t === 'learn' && tab !== 'learn') { const r = opened?.state === state.join('') && opened.method === method ? opened : null; if (r?.shortest) remember(r); teach(state, r?.pos, r?.steps); } // 載入的方塊沒被改過，就用存檔裡的解法
  if (TRACKS[t] && tab !== t) { kept = state; tab = t; enter(t); resumeCourse(); }
  tab = t; badCells = []; draw(); save();
}
function draw() {
  placeBox();
  $('p-course').setAttribute('aria-labelledby', 'tab-' + (inCourse() ? tab : 'course'));
  $('stage').classList.toggle('theory', tab === 'theory');
  for (const n of ['course', 'speed', 'theory', 'free', 'fill', 'learn']) { if (n === 'course' || !TRACKS[n]) $('p-' + n).hidden = n === 'course' ? !inCourse() : n !== tab; $('tab-' + n).setAttribute('aria-selected', n === tab); }
  $('bar').hidden = !showing(); $('stage').classList.toggle('learn', showing()); if (tab !== 'learn') $('hold').textContent = holdText(inCourse() ? clean() : solved());
  ({ free: () => { paint(); drawFree(); }, fill: drawFill, learn: drawLearn, course: drawCourse, speed: drawCourse, theory: drawCourse })[tab]();
}
document.querySelector('nav').onclick = e => e.target.dataset.tab && show(e.target.dataset.tab);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { show(b.dataset.go); scrollTo(0, 0); });
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.target.closest('input,select,textarea,#grip') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (showing()) { if (e.key === 'ArrowRight') $('next').click(); else if (e.key === 'ArrowLeft') $('prev').click(); else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); $('play').click(); } }
  else if ((tab === 'free' || canDrill()) && /^[urfdlbxyz]$/i.test(e.key)) (tab === 'free' ? doFree : drillTurn)(('xyz'.includes(e.key.toLowerCase()) ? e.key.toLowerCase() : e.key.toUpperCase()) + (e.shiftKey ? "'" : ''));
});
const KEY = 'cube-trainer-1';
const PLAN = 5; // 教學步驟改版時加 1：舊進度的步數對不上，就從當時的方塊狀態重新安排
const snap = () => ({ plan: PLAN, tab, formula: toldFor(tab === 'learn' && lesson ? lesson.start : inCourse() ? kept : state), state: (inCourse() ? kept : state).join(''), marks: tab === 'learn' && lesson?.marks ? lesson.marks : marks, base: base && { s: base.s.join(''), m: base.m }, nextNo, method, leap, layers, found: found && { ...found, job: undefined }, course_: snapTrack('course'), speed_: snapTrack('speed'), speedv: 3, theory_: snapTrack('theory'), quiz: TheoryView.solved, learned: [...learned], chanting, chantstyle: Chant.style, lefts, times, start: lesson && tab === 'learn' ? lesson.start.join('') : null, pos, speed, sample, mirrors, hold, angle, seq: $('seq').value, seqname: $('seqname').value, box: parseInt($('seq').style.height) || null });
function save() { if (tab === 'free') note(); try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch { /* 無法保存時照常使用 */ } }
function boot(d) {
  if (!d?.state) try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; }
  const ok = s => typeof s === 'string' && /^[URFDLB.]{54}$/.test(s);
  const h = d?.hold, known = h && FACES.includes(h.top) && FACES.includes(h.front) && h.front !== h.top && h.front !== OPP(h.top);
  if (known) hold = { top: h.top, front: h.front };
  for (const k of ['on', 'off']) if (d?.angle?.[k]?.length === 2 && d.angle[k].every(Number.isFinite)) angle[k] = d.angle[k];
  if (d && ok(d.state)) {
    readTrack('course', d.course_ || shifted(d.course)); readTrack('speed', d.speedv === 3 ? d.speed_ : pushed(d.speedv === 2 ? d.speed_ : moved(d.speed_))); readTrack('theory', d.theory_); TheoryView.read(d.quiz); readExtra(d); ({ tab = 'learn', sample = false } = d); speed = [900, 500, 220].includes(d.speed) ? d.speed : 500; $('seq').value = d.seq || ''; $('seqname').value = typeof d.seqname === 'string' ? d.seqname : ''; if (Number.isFinite(d.box)) setBox(d.box);
    state = [...d.state]; marks = Records.cleanMarks(d.marks); if (Number.isInteger(d.nextNo) && d.nextNo >= 0 && d.nextNo <= 999) nextNo = d.nextNo;
    { const s = tab === 'learn' && ok(d.start) ? [...d.start] : state; if (d.formula && Records.tells(s, d.formula)) tell(s, d.formula); }
    if (tab === 'free') base = ok(d.base?.s) ? { s: [...d.base.s], m: Records.cleanMarks(d.base.m), n: 1 } : shot();
    if (Records.METHODS.includes(d.method)) method = d.method;
    if ([0, 1, 5, 10].includes(d.leap)) leap = d.leap; $('leap').value = leap;
    if (typeof d.layers === 'string') layers = tidy(d.layers); readFound(d.found);
    if (tab === 'learn') { const same = d.plan === PLAN && ok(d.start), s = same ? [...d.start] : state; if (Cube.check(s).ok) teach(s, same ? d.pos : 0); else { tab = 'fill'; } }
    if (!known) rehold(); // 舊版存檔是綠色朝前，換成現在的拿法
  } else { state = Cube.apply(solved(), Cube.scramble()); tab = 'course'; } // 第一次來從課程開始
  $('speed').value = speed; setMirrors(d?.mirrors !== false); preview();
  if (inCourse()) { kept = state; enter(tab); resumeCourse(); }
  draw(); if (inCourse()) save();
}
const hot = window.claude?.hot;
hot?.snapshot?.(snap);
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
connect();
}
