// 做出 handout/ 裡的講義：每份各一個 PDF（直接列印）和 Word（可以修改）。
// 需要 playwright 和 docx 兩個 npm 套件。用法：node tools/make-handouts.js [輸出資料夾]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), D = require('docx');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(ROOT, 'handout');
const JOBS = { beginner: { name: '新手講義和公式總表', parts: ['new', 'review'] }, speed: { name: '加速講義', parts: ['speed'] }, theory: { name: '群論講義', parts: ['theory'] }, algs: { name: '完整公式庫', parts: ['f2l', 'oll', 'pll'] } };

/* ── 把講義網頁讀成一段一段的內容 ── 圖留下編號，之後再截圖 */
function readPage() {
  let n = 0; const px = 96 / 25.4;
  const img = el => { const r = el.getBoundingClientRect(); el.dataset.shot = n; return { img: n++, w: r.width, h: r.height }; };
  const runs = (el, base = {}) => [...el.childNodes].flatMap(c => {
    if (c.nodeType === 3) { const t = c.data.replace(/\s+/g, ' '); return t.trim() || t === ' ' ? [{ ...base, t }] : []; }
    if (c.nodeType !== 1) return [];
    if (c.matches('.tick')) return [{ ...base, t: '☐ ', tick: true }];
    if (c.matches('br')) return [{ br: true }];
    return runs(c, { ...base, ...(c.matches('b,dt,th') ? { b: true } : {}), ...(c.matches('code') ? { b: true, code: true } : {}), ...(c.matches('sup') ? { sup: true } : c.matches('sub') ? { sub: true } : {}) });
  });
  const trim = rs => { rs = rs.filter(r => r.br || r.t); if (rs[0]?.t) rs[0].t = rs[0].t.trimStart(); const z = rs.at(-1); if (z?.t && !z.tick) z.t = z.t.trimEnd(); return rs.filter(r => r.br || r.t); };
  const para = (el, kind) => ({ p: trim(runs(el)), kind });
  // 標題的編號和名稱之間，網頁靠樣式空開，Word 要補一個空白
  const title = (el, h) => { const b = { ...para(el), h }, i = b.p.findIndex(r => !r.tick && /^\d+\.?$/.test(r.t.trim())); if (i >= 0 && b.p[i + 1]) { b.p[i].t = b.p[i].t.trim() + ' '; b.p[i + 1].t = b.p[i + 1].t.trimStart(); } return b; };
  // 一張卡片的文字：標題、說明、公式、口訣各一段
  const lines = box => { const out = []; for (const c of box.children) { if (c.matches('dl')) for (const d of c.children) out.push({ p: trim([...runs(d.children[0], { b: true }), { t: '　' }, ...runs(d.children[1])]) }); else if (c.matches('p.alg')) out.push(...alg(c)); else out.push(para(c, c.matches('b') ? 'name' : c.matches('code') ? 'code' : c.matches('small') ? 'small' : c.matches('.say') ? 'say' : c.matches('.tip') ? 'tip' : undefined)); if (c.matches('b')) out.at(-1).p.forEach(r => { r.b = true; }); if (c.matches('code')) out.at(-1).p.forEach(r => { r.b = r.code = true; }); } return out; };
  const alg = el => { const say = [...el.children].find(c => c.matches('.say') || c.matches('span')), main = [...el.children].filter(c => c !== say); return [{ p: trim(main.flatMap((c, i) => [...(i ? [{ t: '　' }] : []), ...runs(c, c.matches('b') ? { b: true } : { b: true, code: true })])), kind: 'alg', more: !!say }, ...(say ? [{ p: trim(runs(say)), kind: 'algsay' }] : [])]; };
  const pic = el => el.querySelector('svg,.top,.ring'), blocks = [];
  const walk = root => { for (const el of root.children) {
    if (el.matches('h2.part')) blocks.push({ ...para(el), h: 1 });
    else if (el.matches('h2')) blocks.push(title(el, 2));
    else if (el.matches('h3')) blocks.push({ ...para(el), h: 3 });
    else if (el.matches('h4')) { const b = para(el); if (b.p[0]) b.p[0].t += '　'; blocks.push({ ...b, h: 4 }); }
    else if (el.matches('.points,.refs,.papers')) [...el.children].forEach((li, i) => { const b = para(li); b.p.unshift({ t: el.matches('ol') ? `${i + 1}. ` : '• ' }); if (el.matches('.papers')) b.p = b.p.flatMap((r, k) => k > 1 ? [{ t: '　' }, r] : [r]); blocks.push(b); });
    else if (el.matches('.proof-text>b')) blocks.push({ ...para(el), p: [{ t: el.textContent, b: true }] });
    else if (el.matches('p.alg')) blocks.push(...alg(el));
    else if (el.matches('p')) blocks.push(para(el, el.matches('.goal') ? 'goal' : el.matches('.note') ? 'note' : undefined));
    else if (el.matches('ul.cards')) { const cols = el.matches('.three') ? 3 : 2, last = blocks.at(-1), cells = [...el.children].map(li => ({ img: img(pic(li)), text: lines(li.lastElementChild) })); if (last?.cards && last.cols === cols) last.cards.push(cells); else blocks.push({ cards: [cells], cols }); }
    else if (el.matches('.turns')) { const f = [...el.children].map(x => ({ img: img(pic(x)), text: lines(x.querySelector('figcaption')) })), out = []; while (f.length) out.push(f.splice(0, 4)); blocks.push({ cards: out, cols: 4, plain: true }); }
    else if (el.matches('.shot')) blocks.push({ cards: [[{ img: img(pic(el)), text: (c => { const b = c.querySelector('b'), first = para(b, 'name'); first.p.forEach(r => { r.b = true; }); b.remove(); return [first, para(c)]; })(el.querySelector('figcaption').cloneNode(true)) }]], cols: 1, plain: true });
    else if (el.matches('.side')) blocks.push({ cards: [[{ img: img(pic(el)), text: [para(el.lastElementChild)] }]], cols: 1, plain: true });
    else if (el.matches('ol.sheet')) for (const li of el.children) { blocks.push(title(li.querySelector('h3'), 3)); const w = li.querySelector('.when'); blocks.push({ cards: [[{ img: img(pic(w)), text: lines(w.lastElementChild).filter(x => !/^alg/.test(x.kind || '')) }]], cols: 1, plain: true }); blocks.push(...alg(w.querySelector('.alg'))); for (const t of li.querySelectorAll(':scope>.tip')) blocks.push(para(t)); }
    else if (el.matches('ol.steps')) for (const li of el.children) blocks.push({ p: trim(runs(li).flatMap(r => r.b ? [r, { t: '　' }] : [r])) });
    else if (el.matches('table')) blocks.push({ table: [...el.rows].map(r => [...r.cells].map(c => trim(runs(c, c.matches('th') ? { b: true } : {})))), head: !!el.tHead });
    else walk(el);
  } };
  const pieces = [...document.querySelectorAll('.piece')].map(p => { blocks.length = 0; walk(p); return blocks.slice(); });
  return { pieces, hold: document.querySelector('header div p:last-child').textContent, foot: document.querySelector('footer').textContent };
}

/* ── 寫成 Word ── */
const FONT = { ascii: 'Arial', hAnsi: 'Arial', cs: 'Arial', eastAsia: 'Microsoft JhengHei' }, INK = '22101A', RED = 'B32A62', PINK = 'FBD9E6', LINE = 'CDB9C2', WIDTH = 10432; // A4 扣掉左右各 13 公釐
const none = { style: D.BorderStyle.NONE, size: 0, color: 'auto' }, thin = { style: D.BorderStyle.SINGLE, size: 4, color: LINE };
const text = (r, size) => r.br ? new D.TextRun({ break: 1 }) : new D.TextRun({ text: r.t, bold: r.b, superScript: r.sup, subScript: r.sub, size, font: r.tick ? { ascii: 'Segoe UI Symbol', hAnsi: 'Segoe UI Symbol', eastAsia: 'Segoe UI Symbol' } : undefined });
const SIZE = { small: 17, note: 18, alg: 24, algsay: 22 };
function paragraph(b, cell, next, newPage) {
  const k = b.kind, box = k === 'alg' || k === 'algsay', size = SIZE[k] || (cell ? (k === 'code' ? 20 : 19) : undefined);
  return new D.Paragraph({ children: b.p.map(r => text(k === 'goal' ? { ...r, b: true } : r, size)), heading: b.h && D.HeadingLevel['HEADING_' + b.h], shading: box ? { type: D.ShadingType.CLEAR, fill: PINK, color: 'auto' } : undefined, indent: box ? { left: 113, right: 113 } : undefined,
    keepNext: !!b.h || k === 'goal' || k === 'note' || !!b.more || !!next, keepLines: true, pageBreakBefore: newPage, spacing: cell || b.h ? undefined : { after: k === 'alg' && b.more ? 0 : 100 }, ...(cell ? { spacing: { before: 0, after: 0, line: 264, lineRule: D.LineRuleType.AUTO } } : {}) });
}
function cards(b, shots) {
  const each = Math.floor(WIDTH / b.cols), most = Math.max(...b.cards.flat().map(c => c.img.w)), pic = Math.round(most * 15) + 170, widths = Array.from({ length: b.cols }, () => [pic, each - pic]).flat(), side = b.plain ? none : thin;
  const cell = (children, width, borders) => new D.TableCell({ children, width: { size: width, type: D.WidthType.DXA }, verticalAlign: D.VerticalAlign.CENTER, margins: { top: 70, bottom: 70, left: 85, right: 60 }, borders });
  return new D.Table({ width: { size: each * b.cols, type: D.WidthType.DXA }, columnWidths: widths, layout: D.TableLayoutType.FIXED, rows: b.cards.map(row => new D.TableRow({ cantSplit: true, children: Array.from({ length: b.cols }, (_, i) => { const c = row[i];
    if (!c) return [pic, each - pic].map(w => cell([new D.Paragraph({})], w, { top: none, bottom: none, left: none, right: none }));
    const t = c.text.find(x => x.p.length), alt = (t?.p || []).map(r => r.t || '').join('').replace('☐', '').trim();
    return [cell([new D.Paragraph({ spacing: { before: 0, after: 0, line: 240, lineRule: D.LineRuleType.AUTO }, children: [new D.ImageRun({ type: 'png', data: shots[c.img.img], transformation: { width: Math.round(c.img.w), height: Math.round(c.img.h) }, altText: { name: `圖 ${c.img.img + 1}`, title: alt, description: `${alt}的圖示` } })] })], pic, { top: side, bottom: side, left: side, right: none }),
      cell(c.text.map(x => paragraph(x, true)), each - pic, { top: side, bottom: side, left: none, right: side })]; }).flat() })) });
}
function table(b) {
  const n = b.table[0].length, first = n > 2 ? Math.round(WIDTH * .2) : Math.round(WIDTH * .35), rest = Math.floor((WIDTH - first) / (n - 1)), widths = [first, ...Array(n - 1).fill(rest)], line = { top: none, left: none, right: none, bottom: thin };
  return new D.Table({ width: { size: widths.reduce((a, x) => a + x), type: D.WidthType.DXA }, columnWidths: widths, rows: b.table.map((r, i) => new D.TableRow({ cantSplit: true, tableHeader: b.head && !i, children: r.map((c, k) => new D.TableCell({ width: { size: widths[k], type: D.WidthType.DXA }, borders: line, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [new D.Paragraph({ keepNext: i < b.table.length - 1, alignment: k && n > 2 ? D.AlignmentType.CENTER : undefined, spacing: { before: 0, after: 0 }, children: c.map(x => text(x, 19)) })] })) })) });
}
function word(job, { pieces, hold, foot }, shots) {
  const gap = () => new D.Paragraph({ spacing: { before: 0, after: 0, line: 120, lineRule: D.LineRuleType.EXACT }, children: [] }), children = [
    new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: [new D.TextRun('魔術方塊講義')] }),
    new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: WIDTH }], children: [new D.TextRun('呂可名、呂仁園　編著'), new D.TextRun({ children: [new D.Tab(), '姓名 ＿＿＿＿＿＿＿＿＿＿'] })] }),
    new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: WIDTH }], border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: INK, space: 6 } }, spacing: { after: 200 }, children: [new D.TextRun(hold), new D.TextRun({ children: [new D.Tab(), '日期 ＿＿＿＿＿＿＿＿＿＿'] })] })];
  pieces.forEach((blocks, n) => blocks.forEach((b, i) => {
    if (b.cards || b.table) children.push(b.cards ? cards(b, shots) : table(b), ...(i < blocks.length - 1 ? [gap()] : [])); // 換頁前不加空行，免得多出一張白紙
    else { children.push(paragraph(b, false, false, !!n && !i)); }
  }));
  children.push(new D.Paragraph({ spacing: { before: 240 }, border: { top: { ...thin, space: 6 } }, children: [new D.TextRun({ text: foot, size: 17 })] }));
  const head = (size, color, before, after) => ({ run: { font: FONT, size, bold: true, color }, paragraph: { spacing: { before, after }, keepNext: true } });
  return new D.Document({ creator: '呂可名、呂仁園', title: `魔術方塊講義：${job.name}`, styles: { default: { document: { run: { font: FONT, size: 21, color: INK, language: { value: 'en-US', eastAsia: 'zh-TW' } }, paragraph: { spacing: { line: 300, lineRule: D.LineRuleType.AUTO, after: 100 } } }, title: head(46, INK, 0, 80), heading1: head(36, INK, 0, 120), heading2: head(29, RED, 260, 60), heading3: head(24, INK, 180, 80), heading4: { ...head(22, RED, 120, 40), run: { ...head(22, RED, 120, 40).run, italics: false } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 794, bottom: 850, left: 737, right: 737, footer: 400 } } }, footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ children: [D.PageNumber.CURRENT], size: 18 })] })] }) }, children }] });
}

(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 3 }), app = await ctx.newPage();
  await app.goto('file://' + path.join(ROOT, 'index.html')); fs.mkdirSync(OUT, { recursive: true });
  // 圖由網頁的程式畫：按一次「開啟講義」，把畫圖的工具留下來，再依序產生每份講義
  const htmls = await app.evaluate(jobs => { window.open = () => null; const build = Handout.build; let view; Handout.build = (o, v) => { view = v; return build(o, v); };
    document.querySelector('[data-print]').click(); document.getElementById('printgo').click(); return jobs.map(parts => build({ parts, chant: true }, view)); }, Object.values(JOBS).map(j => j.parts));
  await Promise.all(Object.entries(JOBS).map(async ([id, job], n) => {
    const html = htmls[n];
    const page = await ctx.newPage(); await page.setContent(html, { waitUntil: 'load' }).catch(() => {}); await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: path.join(OUT, id + '.pdf'), preferCSSPageSize: true, printBackground: true });
    await page.addStyleTag({ content: '#tools{display:none}html,body{background:transparent!important}' });
    const model = await page.evaluate(readPage), shots = [];
    for (const el of await page.$$('[data-shot]')) shots[+await el.getAttribute('data-shot')] = await el.screenshot({ omitBackground: true, animations: 'disabled' });
    fs.writeFileSync(path.join(OUT, id + '.docx'), await D.Packer.toBuffer(word(job, model, shots))); try { require('child_process').execFileSync('zip', ['-qd', path.join(OUT, id + '.docx'), '*/'], { stdio: 'ignore' }); } catch {} // 拿掉壓縮檔裡的資料夾項目，有些線上版 Word 不接受
    console.log(job.name, shots.length, '張圖'); await page.close();
  }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
