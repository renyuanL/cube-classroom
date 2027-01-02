// 列印講義：把課程內容排成 A4，產生一份可以單獨打開、離線閱讀和列印的網頁。
// 圖由 app.js 提供（view），這裡只負責內容和版面。
const Handout = (() => {
  const PARTS = [
    { id: 'new', name: '新手講義', note: '從認識方塊到完整還原，每一關的說明、完成圖和各種情形' },
    { id: 'review', name: '公式總表', note: '新手課程的 7 條公式，附口訣和記法' },
    { id: 'speed', name: '加速講義', note: 'F2L 九宮格、兩段式 OLL 和 PLL' },
    { id: 'theory', name: '群論講義', note: '大學程度，13 個單元的定義、定理、證明和習題，解答在最後' },
    { id: 'f2l', name: '完整 F2L', note: '41 種情形' },
    { id: 'oll', name: '完整 OLL', note: '57 種情形' },
    { id: 'pll', name: '完整 PLL', note: '21 種情形' },
  ];
  const PINK = '#f285ab', GREY = '#d9ced3', INK = '#15090f';
  const { STICKERS } = Cube, LETTER = { U: '黃', R: '橘', F: '綠', D: '白', L: '紅', B: '藍' };

  /* ── 圖 ── 從右前上方看的方塊，tone 決定每一格的顏色，arrow 是箭頭的起點和終點 */
  const at = (x, y, z) => [50 + (x - z) * 13, 46 + (x + z) * 7 - y * 15];
  function cube(tone, arrow) {
    const cell = (s, i) => { const { pos: [x, y, z], face } = s; if (!'URF'.includes(face)) return '';
      const a = .5, b = .42, pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => face === 'U' ? at(x + u * b, y + a, z + v * b) : face === 'R' ? at(x + a, y + u * b, z + v * b) : at(x + u * b, y + v * b, z + a));
      return `<polygon points="${pts.map(p => p.map(n => n.toFixed(1)).join()).join(' ')}" fill="${tone(s, i)}"/>`; };
    let line = '';
    if (arrow) { const [[x1, y1], [x2, y2]] = arrow.map(p => at(...p)), d = Math.hypot(x2 - x1, y2 - y1), [u, v] = [(x2 - x1) / d, (y2 - y1) / d];
      line = `<path d="M${x1} ${y1}L${x2 - u * 7} ${y2 - v * 7}" stroke="${INK}" stroke-width="3.4" fill="none"/><path d="M${x2} ${y2}L${x2 - u * 10 - v * 6} ${y2 - v * 10 + u * 6}L${x2 - u * 10 + v * 6} ${y2 - v * 10 - u * 6}Z" fill="${INK}"/>`; }
    return `<svg class="iso" viewBox="6 0 88 92"><path d="M50 2 91 24 91 69 50 91 9 69 9 24Z" fill="${INK}"/>${STICKERS.map(cell).join('')}${line}</svg>`;
  }
  // 每個代號轉哪幾層、看得到的貼紙往哪裡走。加一撇時箭頭反過來
  const up = x => [[x, -1.2, 1.5], [x, 1.2, 1.5]], left = y => [[1.2, y, 1.5], [-1.2, y, 1.5]], flip = a => [a[1], a[0]];
  const TURNS = {
    R: [([x]) => x === 1, up(1)], r: [([x]) => x >= 0, up(1)], L: [([x]) => x === -1, flip(up(-1))], M: [([x]) => x === 0, flip(up(0))], x: [() => true, up(0)],
    U: [([, y]) => y === 1, left(1)], u: [([, y]) => y >= 0, left(1)], D: [([, y]) => y === -1, flip(left(-1))], y: [() => true, left(0)],
    F: [([, , z]) => z === 1, [[-1.2, 1.5, 1], [1.2, 1.5, 1]]], f: [([, , z]) => z >= 0, [[-1.2, 1.5, 1], [1.2, 1.5, 1]]],
  };
  const turn = m => { const [on, arrow] = TURNS[m[0]]; return cube(s => on(s.pos) ? PINK : GREY, m[1] === "'" ? flip(arrow) : arrow); };
  const kind = n => cube(s => s.pos.filter(Boolean).length === n ? PINK : GREY);
  // 黑白列印：每一格寫上顏色的字，取代 1、2 的編號
  const byFill = color => Object.fromEntries('URFDLB'.split('').map(c => [color[c], c]));
  function lettered(html, color) {
    const who = byFill(color);
    return html.replace(/<text[^>]*>[^<]*<\/text>/g, '')
      .replace(/<polygon points="([^"]+)" fill="([^"]+)"\/>/g, (all, pts, fill) => { const c = who[fill]; if (!c) return all;
        const p = pts.split(' ').map(q => q.split(',').map(Number)), mid = k => p.reduce((n, q) => n + q[k], 0) / p.length, tall = Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1])), size = Math.min(tall * .56, 20);
        return `${all}<text x="${mid(0).toFixed(1)}" y="${(mid(1) + size * .36).toFixed(1)}" style="font-size:${size.toFixed(1)}px" fill="${'LB'.includes(c) ? '#fff' : INK}">${LETTER[c]}</text>`; })
      .replace(/<i data-c="([URFDLB])">[^<]*<\/i>/g, (_, c) => `<i data-c="${c}">${LETTER[c]}</i>`);
  }

  /* ── 內容 ── */
  // 括號裡的一組不拆成兩行
  const code = t => `<code>${t.replace(/\([^()]*\)[^\s]*/g, '<span>$&</span>')}</code>`, tick = '<i class="tick"></i>';
  // 公式後面接口訣。two：F2L 用到前層時，兩種寫法都列出來
  let chanting = false;
  const said = (alg, two) => !chanting ? '' : `<span class="say">${(two ? Chant.both(alg) : [Chant.of(alg)]).join('　或　')}</span>`;
  const spell = text => !chanting ? text : text.replace(Chant.FIND, a => `${a}（${Chant.of(a, true)}）`);
  const RING = [7, 6, 5, 8, '', 4, 9, 10, 3], ring = `<span class="ring">${RING.map(n => `<i>${n}</i>`).join('')}</span>`;
  const moves = (lv, say) => `<div class="turns">${lv.moves.map(m => `<figure>${turn(m)}<figcaption>${code(m)}<span>${say(m)}</span></figcaption></figure>`).join('')}</div>`;
  const heading = (n, lv) => `<h2>${tick}<span>${n}</span>${lv.name}</h2><p class="goal">${lv.goal}</p>`;
  const paras = lv => lv.text.map(t => `<p>${spell(t.replace('，到時候看示範就好', ''))}</p>`).join('');
  const insert = `<div class="side">${ring}<p>上層的位置號碼，從上面往下看，下方是前面。10 在前、4 在右、6 在後、8 在左，2 是右前方要放進去的位置。</p></div>
    <table><thead><tr><th>朝上的顏色</th><th>公式</th><th>在 10</th><th>在 4</th><th>在 6</th><th>在 8</th></tr></thead><tbody>
    <tr><th>和右面同色</th><td>右插</td><td>直接做</td><td>U</td><td>U2</td><td>U'</td></tr><tr><th>和前面同色</th><td>左插</td><td>U'</td><td>直接做</td><td>U</td><td>U2</td></tr></tbody></table>
    <p class="note">後四欄是做公式前先轉的 U。</p>`;
  const card = (img, title, text, alg, more = '') => `<li>${img}<div><b>${title}</b>${text ? `<p>${text}</p>` : ''}${alg || ''}${more}</div></li>`;

  // 一排一排放，換頁時整排一起移到下一頁
  const rows = (list, n = 2, cls = '') => list.map((_, i) => i % n ? '' : `<ul class="cards${n === 3 ? ' three' : ''}${cls}">${list.slice(i, i + n).join('')}</ul>`).join('');

  function beginner(v, o) {
    return '<h2 class="part">新手講義</h2>' + Course.LEVELS.slice(0, 10).map((lv, n) => `<section class="lesson">${heading(n + 1, lv)}
      ${lv.picture ? v.shot(lv) : ''}${paras(lv)}
      ${lv.parts ? rows(lv.parts.map(([a, b], i) => card(kind(i + 1), a, b)), 3) : ''}${lv.moves ? moves(lv, v.say) : ''}
      ${lv.key ? `<p class="alg"><b>${Lesson.NAME[lv.key]}</b>${code(Lesson.ALG[lv.key])}${said(Lesson.ALG[lv.key])}</p>` : ''}
      ${lv.insert ? `<p class="alg"><b>右插</b>${code(Lesson.ALG.right)}${said(Lesson.ALG.right)}</p><p class="alg"><b>左插</b>${code(Lesson.ALG.left)}${said(Lesson.ALG.left)}</p>${insert}` : ''}
      ${lv.cases ? `${lv.view ? '<p class="note">小圖是從上面往下看，已經擺成可以做公式的樣子，下方是前面。</p>' : ''}${rows(lv.cases.map(c => card(v.thumb(lv, c), c.name, spell(c.see), c.alg && code(c.alg) + said(c.alg, lv.stage < 4))))}` : ''}</section>`).join('')
      + `<section class="lesson">${heading(11, { name: '自己還原', goal: '從打亂的方塊開始，自己還原一次。' })}<p>把前面 8 個步驟接起來做一次，做到哪裡就在哪裡打勾。</p><ol class="steps">${Lesson.STAGES.map(s => `<li>${tick}<b>${s.name}</b>${s.goal}</li>`).join('')}</ol></section>` + (chanting && !o.parts.includes('review') ? chantHelp() : '');
  }
  // 口訣規則：總複習的公式卡和講義共用
  const chantRules = () => `<p>「+」是右手，「-」是左手，要緊接在字或括號前面。開頭的「+」可以省略，「-」的後面換回右手時要寫出來。</p>
    <p>勾、壓的反向有兩種寫法，轉法完全相同。<b>標準寫法 勾'</b> 比較短，適合讀和背，「-」只留給左層和整段照鏡子；<b>指法寫法 -勾</b> 看得出這一下用左手，適合練指法。去的反向一律寫 回。</p>
    <div class="scroll"><table class="insert"><thead><tr><th>字</th><th>繞哪一軸</th><th>+ 右手</th><th>- 左手</th><th>換一層</th></tr></thead><tbody>${[['去', 'x', '去r', '去M'], ['回', 'x', '回r', '回M'], ['勾', 'y', '勾u', '勾D'], ['壓', 'z', '壓f', '壓B']].map(([c, axis, ...more]) => `<tr><th>${c}</th><td>${axis}</td><td>${Cube.expand(c)[0]}</td><td>${Cube.expand('-' + c)[0]}</td><td>${more.map(x => `${x} = ${Cube.expand(x)[0]}`).join('，')}</td></tr>`).join('')}</tbody></table></div>
    <p>「回」把「去」轉回來，「勾勾」就是 U2。勾、壓的左手和右手方向相反；去、回的左右手方向相同，只是換一邊，所以 -去 是 L'，和 去' 不一樣。</p>
    <p>字的後面緊接「'」就是反向，中間不能有空白，而且只管前面那一個字：去' 等於 回，勾' 等於 -勾，壓' 等於 -壓，-去' 等於 -回。</p>
    <p><b>怎麼唸</b>　字前面的「+」唸「正」、「-」唸「負」，字後面的「'」唸「反」，開頭省略的「+」不用唸。例如 去 -勾 +回 唸「去、負勾、正回」，寫成 去勾'回 就唸「去、勾反、回」，兩種轉法相同。</p>
    <p>「-(…)」是整段左右鏡像，負負得正，不是倒著做。倒著做寫成 (…)^-1。</p>
    <p>「y」是整顆方塊轉四分之一圈，用來換邊。右插寫成 勾去勾回 y -(勾去勾回 y)，就是右手做完，把前層轉到左手邊，再用左手做一次。最後的 y 在負號裡，等於 y'，剛好轉回來。熟練以後不必真的轉，直接用左手握前層。</p>`;
  const chantHelp = () => `<section class="lesson"><h3>口訣怎麼唸</h3>${chantRules()}</section>`;
  function review(v, o) {
    const lv = Course.LEVELS.find(l => l.kind === 'review'), w = Course.reword, line = '<span class="blank"></span>';
    const block = (c, left) => { const t = left ? w : x => x;
      return `<p>${t(c.see)}</p><dl>${c.use.map(([a, b]) => `<div><dt>${t(a)}</dt><dd>${o.blank && /[RUFL]'/.test(b) ? '倒著做' : t(b)}</dd></div>`).join('')}</dl>
        <p class="alg">${o.blank ? line : code(t(c.show || c.alg))}${o.chant ? o.blank ? line : `<span>${left ? Chant.left(c) : Chant.card(c)}</span>` : ''}</p>`; };
    return `<h2 class="part">公式總表</h2><p class="goal">${o.blank ? '看情形，把公式默寫在線上。' : lv.goal}</p><ol class="sheet">${lv.cases.map((c, i) => `<li><h3>${tick}${i + 1}. ${c.id}</h3><div class="when">${v.thumb(lv, c)}<div>${block(c)}</div></div>
      ${o.blank ? '' : `<p class="tip"><b>記法</b> ${c.tip}</p>`}${o.left ? `<div class="left"><b>左手版　-(${c.id})</b>${block(c, true)}</div>` : ''}${o.left && c.pick ? `<p class="tip"><b>選哪一手</b> ${c.pick}</p>` : ''}</li>`).join('')}</ol>${o.chant && !o.blank ? chantHelp() : ''}`;
  }
  // 三軸對稱：等式和理由
  const axis = ({ same, far }) => { const table = list => `<table><tbody>${list.map(([a, b, why]) => `<tr><th>${code(`${a} = ${b}`)}</th><td>${why}</td></tr>`).join('')}</tbody></table>`;
    return `<h3>延伸：三軸對稱</h3><p>「去、勾、壓」分別繞著 x、y、z 三個軸轉，也就是 R、U、F。先轉整顆方塊，轉一層，再把整顆轉回來，就會變成另一個字：</p>${table(same)}<p>這三條其實是同一條。把「去→勾→壓→去」和「x→y→z→x」一起往前推一格，上一條就變成下一條，所以只要記一條。</p><p>反方向推的時候，會轉到對面那一層，字也要加上「'」：</p>${table(far)}`; };
  const reads = (lv, item) => [['front', '1 在 3，朝上是前面的顏色', '1 去躲，轉到 5。2 走到 6，再做 U<sup>2</sup> V<sup>−1</sup>。'], ['right', '1 在 3，朝上是右面的顏色', '1 去躲，轉到 5。2 走到 8，再做 U V。'], ['white', '1 在 3，白色朝上', '2 去躲，轉到 4。做 R 後白色朝上，1 走到 5，再做 U V<sup>−1</sup>；朝旁邊，1 走到 9，再做 U<sup>−1</sup> V。'], ['slot', '1 在槽裡', '2 去躲，轉到 4。走法和白色朝上時相同。']].map(([fam, a, b]) => `<h3>${a}</h3><p class="note">${b}</p>${rows(lv.cases.filter(c => c.fam === fam && !c.star).map(item), 2)}`).join('');
  const triples = lv => `<h3>27 種組合完整對照</h3><p class="note">把 V<sup>a</sup> U<sup>b</sup> V<sup>c</sup> 簡寫成 abc，3 就是 −1。例如 113 是 R U R' U R U' R'。</p><table><thead><tr><th>情形</th><th>造成它的</th><th>解開它的</th></tr></thead><tbody>${['', ...lv.cases.filter(c => !c.star).map(c => c.id)].map(id => `<tr><th>${id || '前兩層不變'}</th>${['makes', 'solves'].map(k => `<td>${Speed.TRIPLES.filter(t => t[k] === id).map(t => t.code).join('、')}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="note">還原的號碼：倒過來讀，再把 1 和 3 互換，例如 113 和 133。同一格的號碼，開始前 U 要擺的位置可能不同。</p>`;
  function speed(v, o) {
    return `<h2 class="part">加速講義</h2>` + Speed.LEVELS.filter(l => l.kind !== 'lib' && l.kind !== 'timer').map((lv, n) => {
      const item = c => card(v.thumb(lv, c), c.name || c.id, spell(c.see), code(c.alg) + said(c.alg, lv.set === 'f2l')), nine = lv.grid ? [1, 3, 5].flatMap(d => ['同色', '異色', '白色'].map(t => lv.cases.find(c => c.diff === d && c.tone === t))) : [], rest = lv.triple ? [] : lv.cases?.filter(c => !nine.includes(c)) || [];
      return `<section class="lesson">${heading(n + 1, lv)}${paras(lv)}${lv.moves ? moves(lv, v.say) : ''}${lv.axis && chanting ? axis(lv.axis) : ''}
        ${lv.grid ? `<div class="side">${ring}<p>上層的位置號碼，從上面往下看，下方是前面，3 在空位的正上方。空位本身是位置 1（角塊）和 2（邊塊）。${lv.grid === 'left' ? '這一關從 1 往順時針方向數。' : '從 1 往逆時針方向數，10 的下一格是 3。'}</p></div>` : ''}
        ${lv.cases ? `<p class="note">小圖已經擺成可以做公式的樣子。${lv.pair ? '1 是角塊，2 是邊塊。' : ''}</p>${rows(nine.map(item), 3)}${rows(rest.map(item), lv.pair ? 3 : 2)}` : ''}${lv.triple ? reads(lv, c => card(v.thumb(lv, c), `${c.pre ? c.pre + ' · ' : ''}${c.v}　${c.name}`, c.see, code(c.alg) + said(c.alg, true))) + triples(lv) : ''}</section>`; }).join('') + (chanting ? chantHelp() : '');
  }
  function library(v, o, set) {
    const lv = Speed.LEVELS.find(l => l.kind === 'lib' && l.set === set), groups = [...new Set(lv.cases.map(c => c.group))];
    return `<h2 class="part">${lv.name}</h2><p class="goal">${lv.goal}${set === 'f2l' ? '小圖從右前方看。' : '小圖從上面往下看，下方是前面。'}</p>${groups.map(g => { const list = lv.cases.filter(c => c.group === g).map(c => `<li>${v.thumb(lv, c)}<div><b>${tick}${c.id}</b>${o.blank ? '<span class="blank"></span>' : code(c.alg) + said(c.alg, set === 'f2l') + c.alts.slice(0, 1).map(a => `<small>或 ${a}</small>`).join('')}</div></li>`);
      return `<div class="keep"><h3>${g}</h3>${rows(list.slice(0, 3), 3, ' small')}</div>${rows(list.slice(3), 3, ' small')}`; }).join('')}`;
  }

  // 群論：證明全部展開，習題跟在每個單元後面，解答集中在最後
  function theory() {
    const T = Theory, abc = i => '（' + 'ABCD'[i] + '）', no = (n, i) => `${n + 1}-${i + 1}`, kind = { choice: '選擇', number: '計算', word: '寫公式', proof: '證明' };
    const answer = q => q.kind === 'choice' ? abc(q.a) : q.kind === 'number' ? `${q.a.toLocaleString('en-US')}。` : q.kind === 'word' ? `例如 ${T.inline('`' + q.sample + '`')}。` : '';
    return '<h2 class="part">群論講義</h2>' + T.LEVELS.map((lv, n) => `<section class="lesson theory">${heading(n + 1, lv)}${T.body(lv, true)}<h3>習題</h3>${lv.quiz.map((q, i) => `<p class="ask"><b>${no(n, i)}　${kind[q.kind]}</b>　${T.inline(q.q)}</p>${q.options ? `<p class="opts">${q.options.map((o, k) => `${abc(k)}${T.inline(o)}`).join('　')}</p>` : q.hint ? `<p class="opts">提示：${T.inline(q.hint)}</p>` : ''}`).join('')}${T.refs(lv)}</section>`).join('')
      + `<section class="lesson theory answers"><h2>${tick}習題解答</h2>${T.LEVELS.map((lv, n) => `<h3>${n + 1}. ${lv.name}</h3>${lv.quiz.map((q, i) => `<p class="ask"><b>${no(n, i)}</b>　${answer(q)}${T.inline(q.why || q.a)}</p>`).join('')}`).join('')}</section>`;
  }

  const CSS = `@page{size:A4;margin:14mm 13mm 15mm;@bottom-center{content:counter(page);font:9pt sans-serif;color:#666}}
*{box-sizing:border-box;min-width:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#fff;color:#22101a;font:10.5pt/1.55 "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif}
main{max-width:184mm;margin:auto}p{margin:0;orphans:2;widows:2}ul,ol,dl,dd,figure{margin:0;padding:0;list-style:none}
header{display:flex;justify-content:space-between;align-items:end;gap:8mm;border-bottom:2pt solid #22101a;padding-bottom:3mm}h1{font-size:23pt;line-height:1.1;margin:0}header p{font-size:9.5pt}.who{white-space:nowrap;line-height:2}.who u{display:inline-block;width:34mm;border-bottom:.6pt solid #22101a}
h2{font-size:15pt;line-height:1.25;margin:0;display:flex;align-items:center;gap:2.5mm;break-after:avoid}h2 span{color:#b32a62}h2.part{font-size:19pt}h3{font-size:12pt;line-height:1.3;margin:0;break-after:avoid;display:flex;align-items:center;gap:2mm}
.piece{margin-top:6mm}.piece>*+*{margin-top:4mm}.piece+.piece{break-before:page;margin-top:0}
.lesson{display:block}.lesson+.lesson{margin-top:4mm}.lesson>*+*{margin-top:2.2mm}.goal{font-weight:700;break-after:avoid}.note{font-size:9pt;color:#55424b;break-after:avoid}
.tick{flex:none;display:inline-block;width:4mm;height:4mm;border:.9pt solid #22101a;border-radius:.6mm;vertical-align:-.6mm}
code{font:700 11pt/1.4 Rubik,"Segoe UI",Arial,sans-serif;overflow-wrap:anywhere}code span{white-space:nowrap}.alg{background:#fbd9e6;border-radius:1.5mm;padding:1.6mm 3mm;break-inside:avoid}.alg b{margin-right:3mm}.alg code{font-size:12.5pt}.alg>span{display:block}
.cards{break-inside:avoid;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2.5mm}.cards.three{grid-template-columns:repeat(3,minmax(0,1fr))}.cards li{display:flex;gap:2.5mm;align-items:center;border:.6pt solid #cdb9c2;border-radius:1.5mm;padding:2mm;break-inside:avoid;font-size:9.5pt;line-height:1.4}.cards li>div{flex:1}.cards b,.cards code,.cards small{display:block}.cards code{font-size:10.5pt}.cards small{font-size:8.5pt;color:#55424b}
.say{display:block;line-height:1.45}.cards .say{font-size:9.5pt}.small li{font-size:9pt;line-height:1.3;padding:1.3mm 2mm}.small.cards .say{font-size:9pt;line-height:1.3}.small b{display:flex;align-items:center;gap:1.5mm}.small .tick{width:3mm;height:3mm}.keep{display:grid;grid-template-columns:minmax(0,1fr);gap:2mm;break-inside:avoid}.piece>.keep+.cards,.piece>.small+.small{margin-top:2.5mm}
.iso{flex:none;width:17mm;height:18mm}svg text{font-weight:700;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;text-anchor:middle}.iso text{font-size:11px}
.top{--s:1.9mm;flex:none;display:grid;grid-template-columns:var(--s) repeat(3,4.3mm) var(--s);grid-template-rows:var(--s) repeat(3,4.3mm) var(--s);gap:.45mm;background:#15090f;padding:.6mm;border-radius:1mm}.top i{display:grid;place-items:center;font:700 8.5pt/1 "Noto Sans TC",sans-serif;color:#15090f;overflow:hidden;border-radius:.4mm}
.letters .top{--s:3.6mm}.letters .top i{font-size:7.5pt}
[data-c=U]{background:#ffd500}[data-c=R]{background:#ff7a00}[data-c=F]{background:#00a651}[data-c=D]{background:#fff}[data-c=L]{background:#d3122a}[data-c=B]{background:#0a4fd0}[data-c="."]{background:#8d7f86}.top i[data-c=L],.top i[data-c=B]{color:#fff}
.shot{display:flex;align-items:center;gap:4mm;break-inside:avoid}.shot svg{flex:none;width:27mm;max-height:36mm}.shot b{display:block}
.turns{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2.5mm}.turns figure{display:flex;align-items:center;gap:2mm;break-inside:avoid;font-size:9pt;line-height:1.35}.turns .iso{width:15mm;height:16mm}.turns code{display:block;font-size:13pt}
.side{display:flex;gap:4mm;align-items:center;break-inside:avoid}.ring{flex:none;display:grid;grid-template-columns:repeat(3,7mm);gap:.6mm;background:#15090f;padding:.8mm;border-radius:1.2mm}.ring i{height:7mm;display:grid;place-items:center;background:#fff;font:700 11pt/1 Rubik,Arial,sans-serif;border-radius:.6mm}.ring i:nth-child(5){background:#ffd500}
table{border-collapse:collapse;width:100%;font-size:9.5pt;break-inside:avoid}th,td{border-bottom:.6pt solid #cdb9c2;padding:1.2mm 2mm;text-align:center}tr>:first-child{text-align:left}
.sheet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3.5mm}.sheet>li{display:grid;align-content:start;gap:1.8mm;border:.8pt solid #22101a;border-radius:2mm;padding:3mm;break-inside:avoid;font-size:9.5pt;line-height:1.45}.when{display:flex;gap:3mm;align-items:start}.when>div{flex:1;display:grid;gap:1.2mm}dl>div{display:flex;gap:2mm}dt{font-weight:700}.left{display:grid;gap:1.2mm;border-top:.6pt solid #cdb9c2;padding-top:1.8mm}.sheet .alg code{font-size:11pt}
.blank{display:block;height:7mm;border-bottom:.8pt solid #22101a}.alg .blank{height:6.5mm}
.steps li{display:flex;align-items:center;gap:2.5mm;padding:1mm 0}.steps b{min-width:24mm}
.theory .box{border-left:1.2mm solid #cdb9c2;padding:.5mm 0 .5mm 3.5mm}.theory .thm{border-color:#b32a62}.theory .box>*+*,.proof-text>*+*{margin-top:1.5mm}.theory h4{margin:0;font-size:11pt;break-after:avoid}h4 small{margin-right:2.5mm;font-size:9pt;color:#b32a62}.proof-text{font-size:10pt}.points{padding-left:6mm}ul.points{list-style:disc}ol.points{list-style:decimal}.eq{text-align:center;font-size:11.5pt}.m{font-family:Rubik,"Noto Sans TC",Arial,sans-serif}.m sup,.m sub{font-size:.72em;line-height:0}.aside{background:#fbd9e6;border-radius:1.5mm;padding:1.6mm 3mm}.theory code{font-size:10.5pt}.theory td,.theory th{text-align:left;vertical-align:top}.theory thead{break-after:avoid}.theory table{break-inside:auto}.theory tr{break-inside:avoid}.ask,.opts{break-inside:avoid}.opts{padding-left:6mm}.papers li+li{margin-top:2mm}.papers cite,.papers small{display:block}.refs{font-size:9.5pt}.theory a{color:inherit}
footer{margin-top:6mm;border-top:.6pt solid #cdb9c2;padding-top:2mm;font-size:8.5pt;color:#55424b;break-inside:avoid}
#tools{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;background:#fbd9e6;padding:12px 16px;font-size:16px}#tools button{font:700 16px/1 inherit;font-family:inherit;min-height:44px;padding:0 20px;border:0;border-radius:10px;background:#22101a;color:#fff;cursor:pointer}
@media screen{main{padding:24px 16px 48px}}@media screen and (max-width:640px){.cards,.cards.three,.sheet{grid-template-columns:minmax(0,1fr)}.turns{grid-template-columns:repeat(2,minmax(0,1fr))}header{display:block}}
@media print{#tools{display:none}}`;

  // o：{ parts: ['new', …], chant, left, blank, letters }；v：{ shot, thumb, say, hold, color }
  function build(o, v) {
    chanting = o.chant && !o.blank;
    const make = { new: () => beginner(v, o), review: () => review(v, o), speed: () => speed(v, o), theory, f2l: () => library(v, o, 'f2l'), oll: () => library(v, o, 'oll'), pll: () => library(v, o, 'pll') };
    const body = PARTS.filter(p => o.parts.includes(p.id)).map(p => `<div class="piece">${make[p.id]()}</div>`).join('');
    return `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>魔術方塊講義</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&family=Rubik:wght@700&display=swap">
<style>${CSS}</style></head><body${o.letters ? ' class="letters"' : ''}>
<div id="tools"><button onclick="print()">列印</button><span>紙張選 A4。要彩色的底色，請在列印視窗勾選「背景圖形」。也可以選「另存為 PDF」。</span></div>
<main><header><div><h1>魔術方塊講義</h1><p>呂可名、呂仁園　編著</p><p>拿法：${v.hold}</p></div><p class="who">姓名 <u></u><br>日期 <u></u></p></header>
${o.letters ? lettered(body, v.color) : body}
<footer>公式整理自：F2L 為德魯魔方 DeroCube（取自 reco.nz 的選手解法），OLL 與 PLL 為 Feliks Zemdegs 與 Andy Klise。${o.parts.includes('theory') ? '群論講義參考 W. D. Joyner、MIT SP.268、Michael Hutchings、Michael Travis、Norman Lee 的講義與論文，文字為本站重新撰寫。' : ''}說明與圖為自製。互動版：claude.ai/artifact/76ZiHQhZhYekVCcpFq5qqf</footer></main></body></html>`;
  }
  return { PARTS, build, chantRules };
})();
