/* app.js　五個頁面
   每一頁是一個物件：enter 進場、check 有人按鍵時檢查、listen 聽、step 上一個／下一個、leave 離場 */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const say = $('#say'), wide = $('#wide'), live = $('#live'), T = Theory, A = Audio2, S = Stage;
  const PCS = a => [...new Set([...a].map(m => m % 12))];
  const esc = s => s.replace(/[♯♭]/g, '<b>$&</b>');
  const nameHTML = c => c.html || `${esc(c.root)}<small>${esc(c.sym)}</small>`;
  const keyName = m => S.touch || S.box.small ? T.ROOT_M[m % 12] : S.CAP[m] || T.ROOT_M[m % 12];
  const kbd = v => v.map(m => `<kbd>${esc(keyName(m)).replace(/<\/?b>/g, '')}</kbd>`).join('');

  /* 記住彈過哪些和弦。只存在這台電腦的瀏覽器裡 */
  const KEY = 'comp.v1'; let done = new Set();
  try { done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) {}
  const mark = c => { done.add(c.id); try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (e) {} };

  /* 和弦名。太長就縮小到放得下；按對的時候字從細變粗，像用力印下去 */
  function fit(el) {
    if (!el) return; el.style.fontSize = ''; const r = document.createRange(); r.selectNodeContents(el); const over = r.getBoundingClientRect().width / (el.parentElement.clientWidth || 1);
    if (over > 1) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) / over * .99 + 'px';
  }
  const stamp = el => { if (!el || S.still) return; el.style.transition = 'none'; el.style.fontWeight = 400; el.offsetWidth; el.style.transition = ''; el.style.fontWeight = ''; };
  function setName(c, pressed) { const el = $('.name', say); if (!el) return; el.innerHTML = nameHTML(c); fit(el); if (pressed) stamp(el); }
  /* 斷行不拆詞：把同一個詞的字用看不見的連接符黏起來，也不讓最後一個字自己一行 */
  const words = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null, WJ = '\u2060';
  function glue(root) {
    if (!words || !root) return; const w = document.createTreeWalker(root, 4), all = []; while (w.nextNode()) all.push(w.currentNode);
    all.forEach(n => { if (n.data.length < 3) return; const p = [...words.segment(n.data.replaceAll(WJ, ''))].map(x => /[\u4e00-\u9fff]/.test(x.segment) ? [...x.segment].join(WJ) : x.segment); const k = p.length - 1; n.data = p.map((x, i) => i >= k - 2 && i < k && /[\u4e00-\u9fff]/.test(x) ? x + WJ : x).join(''); });
  }
  const text = (sel, html) => { const e = $(sel, say); if (e) { e.innerHTML = html; if (e.matches('p')) glue(e); } };
  const draw = (html, cls = '') => { say.className = cls; say.innerHTML = html; $$('p', say).forEach(glue); S.measure(); };

  /* ── 時間表：聲音用音訊時鐘排好，畫面到點才動 ── */
  let queue = [];
  const at = (t, tag, f) => queue.push({ t, tag, f });
  const cut = tag => { queue = queue.filter(q => q.tag !== tag); A.damp(tag); };
  function tick() { const n = A.now(); if (queue.length) { const due = queue.filter(q => q.t <= n); if (due.length) { queue = queue.filter(q => q.t > n); due.sort((a, b) => a.t - b.t).forEach(q => q.f()); } } view && view.tick && view.tick(); requestAnimationFrame(tick); }
  function leftHand(c, pat, spb, t0 = A.now() + .03) {
    for (const [b, k, v] of pat.s) for (const m of T.left(c, k)) { A.play(m, t0 + b * spb, v * .82, 'lh'); at(t0 + b * spb, 'lh', () => S.mine(m)); }
  }
  function sound(v, t0 = 0, vel = .55, roll = .02) { v.forEach((m, i) => A.play(m, (t0 || A.now()) + i * roll, vel, 'rh')); at((t0 || A.now()) + .02, 'rh', () => v.forEach(m => S.pluck(m, .8))); }

  /* ── 輸入：電腦鍵盤、滑鼠、觸控都走這裡 ──
     按下的音會先記著，所以可以一個一個按。便宜的鍵盤同時按三鍵會漏，這樣就沒關係 */
  let view = null; const latch = new Set(), held = new Set(); let forget;
  function on(m) {
    if (held.has(m)) return; A.wake(); held.add(m); clearTimeout(forget);
    view.before && view.before(m);
    const good = view.good ? view.good(m) : true; A.play(m, 0, .74, 'rh'); S.press(m, good, view.dotY && view.dotY(m)); latch.add(m); view.played && view.played(m, good);
    if (!good) setTimeout(() => { latch.delete(m); view.check && view.check(); }, 650);
    view.check && view.check();
  }
  function off(m) {
    held.delete(m); if (held.size) return;
    clearTimeout(forget); forget = setTimeout(() => { latch.clear(); if (!view.keep) { S.clear(); S.unpress(); view.forget && view.forget(); } }, 1700);
  }
  const reset = () => { latch.clear(); clearTimeout(forget); };
  /* 按下的音跟目標一樣嗎 */
  const hit = (c, v, exact) => { const p = PCS(latch); return T.same(p, c.pcs) && (!exact || v.every(m => latch.has(m))); };

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const m = S.CODE[e.code];
    if (m) { e.preventDefault(); if (!e.repeat) on(m); return; }
    const btn = document.activeElement && document.activeElement !== document.body && document.activeElement.matches('button,a');
    if (e.code === 'Space' && !btn && view.listen) { e.preventDefault(); A.wake(); view.listen(); }
    if (/^Arrow(Left|Right)$/.test(e.code) && view.step) { e.preventDefault(); view.step(e.code === 'ArrowRight' ? 1 : -1); }
  });
  addEventListener('keyup', e => { const m = S.CODE[e.code]; if (m) off(m); });
  addEventListener('blur', () => [...held].forEach(off));
  /* 開場時，直接點那三個落下的鍵也可以 */
  addEventListener('pointerdown', e => { const i = Cover.under(e.clientX, e.clientY); if (i >= 0 && !e.target.closest('a,button')) { const m = [60, 64, 67][i]; on(m); setTimeout(() => off(m), 500); } });
  const kb = $('#kb'), ptr = new Map();
  kb.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && !S.touch) { S.touch = true; S.layout(); view.resize && view.resize(); }
    const k = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-m]'); if (!k) return; e.preventDefault(); ptr.set(e.pointerId, +k.dataset.m); on(+k.dataset.m);
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (ptr.has(e.pointerId)) { off(ptr.get(e.pointerId)); ptr.delete(e.pointerId); } });
  /* 滑鼠點過按鈕後把焦點還給頁面，空白鍵才會是「聽一次」 */
  addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail) b.blur(); });

  const info = c => Object.fromEntries(c.rh.map(r => [r.pc, r.deg]));
  const degs = (c, v) => { const i = info(c); return Object.fromEntries(v.map(m => [m, (i[m % 12] || '').replace('°', '♭♭')])); };
  const rows = (c, v) => [...v].sort((a, b) => c.pcs.indexOf(a % 12) - c.pcs.indexOf(b % 12));
  const hang = (c, v) => { S.hang(v, degs(c, v), rows(c, v)); S.want(S.box.small ? v : []); };

  /* ════ 開場：三個音不動，換左手 ════ */
  const WALK = [
    { c: T.chord('C', 'maj'), l: [48, 55], d: ['1', '3', '5'] }, { c: T.chord('A', 'm7'), l: [45, 52], d: ['♭3', '5', '♭7'] },
    { c: { root: 'C', sym: '/F♯', name: 'C/F♯', fam: 'T', html: 'C<small>/F<b>♯</b></small>' }, l: [42, 54], d: ['♯11', '♭7', '♭9'] },
    { c: T.chord('F', 'maj9'), l: [41, 53], d: ['5', '7', '9'] }, { c: T.chord('D', '11'), l: [38, 50], d: ['♭7', '9', '11'] }, { c: T.chord('C', 'maj'), l: [36, 48], d: ['1', '3', '5'] }
  ];
  const Home = {
    enter() { cut('walk'); cut('lh'); reset(); this.i = -1; this.keep = false; S.clear(); S.park(); S.paint('m'); draw(''); S.ceil = true; S.want([]); Cover.show(); live.textContent = `按 ${[60, 64, 67].map(keyName).join('、')} 三個音`; },
    good(m) { return this.i >= 0 || [0, 4, 7].includes(m % 12); },
    played(m, ok) { if (ok && this.i < 0) Cover.drop([0, 4, 7].indexOf(m % 12)); },
    forget() { if (this.i < 0) Cover.lift(); },
    help() { if (this.i >= 0) this.enter(); reset(); [60, 64, 67].forEach((m, i) => setTimeout(() => { if (view === this) { on(m); setTimeout(() => off(m), 900); } }, 160 + i * 340)); },
    /* 三個鍵都落下了：標題散場，鍵飛到你按的位置，左手開始走 */
    check() { if (this.i < 0 && T.same(PCS(latch), [0, 4, 7])) { this.v = [...latch].sort((a, b) => a - b); reset(); this.keep = true; this.i = 0; const t = A.now() + .75; WALK.forEach((w, i) => at(t + i * 2.7, 'walk', () => this.go(i))); at(t + WALK.length * 2.7 + .4, 'walk', () => this.end()); } },
    go(i) {
      this.i = i; const w = WALK[i], t = A.now() + .02, pos = [0, 4, 7]; A.damp('lh'); if (i) { A.damp('rh'); sound(this.v, t, .5); }
      w.l.forEach((m, j) => { A.play(m, t + j * .9, .72 - j * .16, 'lh'); at(t + j * .9, 'lh', () => S.mine(m)); });
      if (!i) { const r = Cover.exit(); S.ceil = false; draw(`<span class="name"></span><h2></h2><p class="info"></p>`, 'run walk'); S.clear(); S.hang(this.v, {}, this.v); S.from(this.v, this.v.map(m => r[pos.indexOf(m % 12)])); this.v.forEach(m => S.press(m)); }
      S.label(Object.fromEntries(this.v.map(m => [m, w.d[pos.indexOf(m % 12)]]))); S.paint(w.c.fam, w.l[0]); setName(w.c, true);
      text('h2', ['我彈 C，這是你認識的 C 和弦。', '左手走到 A，變成小七和弦。', '走到 F♯，開始緊張。', '落在 F，整個打開。', '再到 D，懸在半空。', '回到 C。'][i]);
      text('.info', `你的三個音，現在是 ${w.d.join('、')}`); live.textContent = w.c.name; S.measure();
    },
    end() { draw(`<span class="name"></span><h2>你的三個音沒動過，<wbr>換的是左手。</h2><p>伴奏就是這樣來的：右手抓住顏色，左手決定方向。</p><div class="acts"><a class="btn" href="#lessons">開始課程</a><button class="btn line" data-do="enter">再看一次</button></div>`); setName(WALK[5].c); S.measure(); },
    listen() { this.help(); }, resize() { if (this.i < 0) this.enter(); }, leave() { cut('walk'); Cover.hide(); S.ceil = false; }
  };

  /* ════ 課程：五個階段 ════ */
  const seq = s => s.split(' ').map(x => { const [r, id] = x.split(':'); return T.chord(r, id || 'maj'); });
  const STAGES = [
    { zh: '暖身', en: 'Warm up', h: '先把手叫醒', p: '你已經會三和弦，這裡只是暖身。按哪一個轉位都算對，順序也不拘。', list: seq('C A:m F G E:m D:m G:sus4 G') },
    { zh: '連接', en: 'Stay close', h: '手不要走遠', p: '換和弦時留住共同的音，其他手指只走一兩步。這一關位置也要對，照掛著的鍵按。', list: seq('C G A:m E:m F C F G'), exact: true },
    { zh: '左手', en: 'Same changes, five moods', h: '同一組和弦，五種心情', p: '右手一直是 F、G、Em、Am。我的左手換一種彈法，就像換了一首歌。', list: [0, 1, 2, 3, 4].flatMap(() => seq('F G E:m A:m')), loop: true, group: 4 },
    { zh: '換低音', en: 'Change the floor', h: '你會的和弦，換個地板', p: '右手還是三和弦，放到新的低音上就變成七和弦。Em 放在 C 上，是 Cmaj7。', list: seq('C:maj7 A:m7 F:maj7 D:m7 G:7 E:m7 B:m7b5 G:11') },
    { zh: '延伸', en: 'One more colour', h: '四個音，多一層顏色', p: '九和十三是顏色，降九是張力，用完要回家。低音都在我這裡，右手專心疊上面。', list: seq('D:m9 G:13 C:maj9 A:m9 D:9 G:11 G:7b9 C:maj9') }
  ];
  const Lessons = {
    s: 0, exact: false,
    enter() { S.paint('m'); this.open(this.s); },
    open(s) {
      this.s = s; this.i = -1; this.v = null; this.state = 'play'; const L = STAGES[s]; cut('lh'); reset(); S.clear();
      draw(`<div class="tabs" role="group" aria-label="階段">${STAGES.map((x, i) => `<button type="button" data-do="open" data-v="${i}" aria-pressed="${i === s}">${x.zh}</button>`).join('')}</div>
        <p class="en" lang="en">${L.en}</p><h2>${L.h}</h2><p class="long">${L.p}</p><span class="name"></span><p class="info"></p>
        <div class="foot"><div class="prog" aria-hidden="true">${L.list.map((_, i) => `<i class="${L.group && i && i % L.group === 0 ? 'gap' : ''}"></i>`).join('')}</div>
        <div class="acts"><button class="btn line" data-do="listen">聽一次</button><button class="btn line" data-do="skip">跳過</button></div></div>`);
      this.next(0);
    },
    pat() { return this.s === 2 ? T.PAT[this.i / 4 | 0] : T.PAT[2]; },
    next(i) {
      clearTimeout(this.timer); const L = STAGES[this.s]; if (i < 0) i = 0; if (i >= L.list.length) return this.finish();
      const c = L.list[i], b = S.box; this.i = i; this.c = c; this.pv = this.v; this.v = T.nearest(c.pcs, this.v, 60, b.hi); this.state = 'play'; reset(); S.clear(); hang(c, this.v); setName(c);
      $$('.prog i').forEach((e, j) => { e.classList.toggle('done', j < i); e.classList.toggle('now', j === i); });
      const go = this.pv && L.exact ? T.travel(this.pv, this.v) : 0;
      text('.info', L.loop ? `左手：${this.pat().zh}` : c.as ? `右手就是 ${c.as}，左手 ${c.root}` : L.exact ? go ? `這一步，手只移動 ${go} 個半音` : '從這裡出發' : `${c.type.zh}，${c.type.feel}`);
      live.textContent = `${c.name}，按 ${this.v.map(keyName).join(' ')}`; S.measure();
    },
    good(m) { return this.state !== 'play' || (STAGES[this.s].exact ? this.v.includes(m) : this.c.pcs.includes(m % 12)); },
    before() { if (this.state === 'rest') this.next(this.i + 1); },
    check() {
      const L = STAGES[this.s]; if (this.state !== 'play') return;
      if (!hit(this.c, this.v, L.exact)) { if (L.exact && T.same(PCS(latch), this.c.pcs)) text('.info', '和弦對了，位置再近一點'); return; }
      this.state = 'rest'; say.classList.add('run'); const c = this.c; mark(c); reset(); cut('lh'); S.paint(c.fam, c.lh); setName(c, true); $$('.prog i')[this.i].className += ' done'; live.textContent = `${c.name}，對了`;
      const pat = this.pat(), spb = 60 / (pat.beats === 3 ? 108 : 84), t = A.now() + .04; for (let k = 0; k < (L.loop ? 6 : 1); k++) leftHand(c, pat, spb, t + k * pat.beats * spb);
      this.keep = true; this.timer = setTimeout(() => { this.keep = false; if (view === this && this.state === 'rest') { if (L.loop) { this.next(this.i + 1); } else this.next(this.i + 1); } }, L.loop ? 900 : 1900);
    },
    finish() {
      this.state = 'end'; this.keep = false; cut('lh'); S.clear(); S.want([]); S.wave(); const last = this.s === STAGES.length - 1;
      $$('.prog i').forEach(e => { e.classList.add('done'); e.classList.remove('now'); }); const n = $('.name'); n.innerHTML = String(STAGES[this.s].list.length); n.style.fontSize = '';
      text('.info', '個和弦，都響過了。'); text('.acts', `${last ? '<a class="btn" href="#play">去合奏</a>' : `<button class="btn" data-do="open" data-v="${this.s + 1}">下一階段：${STAGES[this.s + 1].zh}</button>`}<button class="btn line" data-do="open" data-v="${this.s}">再一次</button>`);
    },
    listen() { if (this.state === 'end') return; S.hang(this.v, degs(this.c, this.v), rows(this.c, this.v)); A.damp('rh'); sound(this.v, 0, .6, .09); A.play(this.c.lh, A.now(), .55, 'lh'); S.mine(this.c.lh); },
    hintOn() { if (S.box.small && this.state === 'play') S.want(this.v); },
    skip() { this.next(this.i + 1); }, step(d) { if (this.state !== 'end') this.next(this.i + d); },
    resize() { if (this.state !== 'end') { this.v = null; this.next(this.i); } }, leave() { clearTimeout(this.timer); }
  };

  /* ════ 合奏：鍵往下落，碰到鍵盤就按 ════ */
  const Play = {
    o: { prog: 0, key: 0, bpm: 76, pat: 2, lvl: 1, wait: 1 }, run: null,
    enter() { this.stop(); },
    stop() { this.run = null; cut('lh'); S.painter = null; S.clear(); S.wave(); S.paint('m'); this.menu(); },
    menu() {
      const o = this.o, tab = (k, list) => `<div class="tabs" role="group">${list.map(([v, z]) => `<button type="button" data-do="set" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}">${z}</button>`).join('')}</div>`;
      draw(`<p class="en" lang="en">Pick a tune</p><h2>挑一個進行，<wbr>一起彈。</h2>
        <div class="set"><span>進行</span>${tab('prog', T.PROG.map((p, i) => [i, p.n]))}</div>
        <div class="set"><span>左手</span>${tab('pat', T.PAT.map((p, i) => [i, p.zh]))}</div>
        <div class="set"><span>顏色</span>${tab('lvl', [[1, '三和弦'], [2, '七和弦'], [3, '九和弦']])}</div>
        <div class="set"><span>節拍</span>${tab('wait', [[1, '等我按'], [0, '跟著拍子']])}</div>
        <div class="pair"><div class="set"><span>調</span><div class="num"><button type="button" data-do="nudge" data-k="key" data-v="-1" aria-label="降半音">−</button><output>${T.ROOT_M[o.key]}</output><button type="button" data-do="nudge" data-k="key" data-v="1" aria-label="升半音">+</button></div></div>
          <div class="set"><span>速度</span><div class="num"><button type="button" data-do="nudge" data-k="bpm" data-v="-4" aria-label="慢一點">−</button><output>${o.bpm}</output><button type="button" data-do="nudge" data-k="bpm" data-v="4" aria-label="快一點">+</button></div></div></div>
        <div class="foot start"><p class="info">${T.PROG[o.prog].d.map(d => T.inKey(o.key, d, o.lvl).name).join('　')}</p>
        <div class="acts"><button class="btn" data-do="start">開始</button></div></div><p class="credit">鋼琴音色 <a href="https://archive.org/details/SalamanderGrandPianoV3">Salamander Grand Piano</a>，Alexander&nbsp;Holm，<a href="https://creativecommons.org/licenses/by/3.0/">CC&nbsp;BY&nbsp;3.0</a>，有修改。</p>`, 'scroll');
    },
    set(v, k) { this.o[k] = v; this.menu(); }, nudge(v, k) { this.o[k] = k === 'key' ? (this.o.key + v + 12) % 12 : Math.min(120, Math.max(48, this.o.bpm + v)); this.menu(); },
    start() {
      A.wake(); const o = this.o, p = T.PROG[o.prog], seq = p.d.length < 8 ? [...p.d, ...p.d] : p.d, pat = T.PAT[o.pat]; let pv = null; reset(); S.clear();
      const bars = seq.map(d => { const c = T.inKey(o.key, d, o.lvl), v = T.nearest(c.pcs, pv, 60, S.box.hi); pv = v; return { c, v, hit: null }; });
      this.run = { bars, pat, n: pat.beats, spb: 60 / o.bpm, pos: -pat.beats, next: 0, sched: 0, at: -1, notes: [], lh: [], t0: A.now() + .25, wait: !!o.wait, real: performance.now() };
      if (!o.wait) for (let i = 0; i < pat.beats; i++) A.tick(this.run.t0 + i * this.run.spb, !i);
      draw(`<h2 class="long">${p.n}</h2><span class="name">${o.wait ? '' : ''}</span><p class="info"></p><div class="foot"><div class="prog" aria-hidden="true">${bars.map(() => '<i></i>').join('')}</div><div class="acts"><button class="btn line" data-do="stop">停</button></div></div>`, 'run');
      S.park(); S.painter = { back: g => this.fall(g) }; S.want([]); this.show(0, true); S.measure();
    },
    show(i, first) {
      const r = this.run, b = r.bars[i], nx = r.bars[i + 1]; r.at = i; if (S.box.small) S.want((r.wait && b.hit && nx || b).v); setName(b.c, !first); if (!first) S.paint(b.c.fam, b.c.lh);
      text('.info', nx ? `接著 ${nx.c.name}` : '最後一個'); $$('.prog i').forEach((e, j) => { e.classList.toggle('now', j === i && !r.bars[j].hit); e.classList.toggle('done', r.bars[j].hit != null); }); live.textContent = b.c.name;
    },
    tick() {
      const r = this.run; if (!r || r.end) return; const n = performance.now(), dt = Math.min((n - r.real) / 1000, .1); r.real = n; const total = r.bars.length * r.n;
      if (r.wait) { r.pos += dt / r.spb; const b = r.bars[r.next]; if (b) r.pos = Math.min(r.pos, r.next * r.n); this.check(); }
      else {
        r.pos = (A.now() - r.t0) / r.spb - r.n;
        if (r.sched < r.bars.length && r.pos > r.sched * r.n - .4) { const i = r.sched++; const t = r.t0 + (i + 1) * r.n * r.spb; at(t, 'lh', () => { S.clear(); this.show(i); }); A.damp('lh', t); this.lh(i, t); }
      }
      if (r.pos >= total + (r.wait ? .2 : .5)) this.finish();
    },
    lh(i, t) { const r = this.run, c = r.bars[i].c; leftHand(c, r.pat, r.spb, t); for (const [b, k] of r.pat.s) for (const m of T.left(c, k)) r.lh.push({ i, b, m }); },
    target() { const r = this.run; if (!r || r.end) return null; const i = r.wait ? r.next : Math.floor(r.pos / r.n + .22); const b = r.bars[i]; return b && !b.hit ? { i, ...b, b } : null; },
    good(m) { const t = this.target(); return !t || t.c.pcs.includes(m % 12); },
    dotY(m) { return this.run && !this.run.end ? S.box.base - 34 : null; },
    played(m, ok) { const r = this.run; if (!r || r.end || !ok) return; const t = this.target(); r.notes.push({ i: t ? t.i : Math.max(0, r.at), m, s: performance.now() }); },
    check() {
      const t = this.target(), r = this.run; if (!t || !hit(t.c, t.v) || r.wait && r.pos < t.i * r.n - 1) return;
      t.b.hit = { at: r.wait ? 0 : Math.max(0, r.pos - t.i * r.n) }; mark(t.c); reset(); $$('.prog i')[t.i].className = 'done';
      if (r.wait) { r.pos = t.i * r.n; r.next++; cut('lh'); S.fadeOld(.25); this.show(t.i); this.lh(t.i, A.now() + .03); $$('.prog i')[t.i].className = 'done'; } else setName(t.c, true);
    },
    fall(g) {
      const r = this.run, b = S.box; if (!r) return; if (r.end) return sheet(g, { x: b.small ? b.left : b.left + 4, y: b.top + 6, w: b.right - b.left - (b.small ? 0 : 4), h: b.base - b.top - 34 }, r, S.C);
      const ppb = (b.base - b.top) / (r.n * 1.7);
      for (const pass of [0, 1]) r.bars.forEach((x, i) => { const y1 = b.base - (i * r.n - r.pos) * ppb, h = r.n * ppb - 10; if (y1 < b.top || y1 - h > b.base) return; for (const m of x.v) { const k = S.K[m]; if (!k || +k.b !== pass) continue; S.rect(k.x + 1.5, y1 - h, k.w - 3, h, k.b); if (S.hint && !x.hit && Math.min(y1, b.base) > b.top + 46) S.text(keyName(m), k.c, Math.min(y1, b.base) - 18, 600, Math.min(k.w * .56, 32), S.over(k.b), S.C[k.b ? 'b' : 'w']); } });
    },
    finish() {
      const r = this.run; r.end = true; S.painter = { bare: true, back: g => this.fall(g) }; cut('lh'); reset(); S.clear(); const n = r.bars.filter(b => b.hit).length, o = this.o;
      draw(`<p class="en" lang="en">Take one</p><h2>這是你剛剛彈的。</h2><p>${r.bars.length} 個和弦，你按到 ${n} 個。<span class="long">高低是時間，左右是音高，圓點是你的手。</span></p><span class="name">${T.PROG[o.prog].n}</span><p class="info">${T.ROOT_M[o.key]} 大調，${r.pat.zh}，每分鐘 ${o.bpm} 拍</p><div class="acts"><button class="btn" data-do="start">再一次</button><button class="btn line" data-do="stop">換一個</button><button class="btn line" data-do="save" hidden>存成海報</button></div>`);
      fit($('.name')); S.measure(); saver().then(f => { const b = $('[data-do=save]'); if (f && b) b.hidden = false; });
    },
    async save() { const f = await saver(), c = poster(this.run, this.o); c.toBlob(b => f(b, `PRAEG_Comp_${T.PROG[this.o.prog].id}.png`), 'image/png'); },
    listen() { if (!this.run) this.start(); }, resize() { this.run && !this.run.end ? this.stop() : 0; }, leave() { this.run = null; S.painter = null; }
  };

  /* 把一次演奏畫成一張圖：直的是時間，橫的是音高 */
  function sheet(g, box, r, C) {
    const n = r.bars.length, rh = box.h / n, whole = m => { let i = 0; for (let k = 36; k < m; k++) if (!S.isBlack(k)) i++; return i; };
    const top_ = S.box.hi, L = .5, un = box.w / (14 * L + whole(top_ + 1) - 14 + .4), X = m => m < 60 ? (whole(m) - (S.isBlack(m) ? .0 : -.5)) * un * L : 14 * un * L + .4 * un + (whole(m) - 14 + (S.isBlack(m) ? 0 : .5)) * un;
    r.lh.forEach(o => { const x = box.x + X(o.m), y = box.y + (o.i + o.b / r.n) * rh; g.strokeStyle = C.fg; g.lineWidth = Math.max(1.2, un * .04); for (const j of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + j * un * .1, y); g.lineTo(x + j * un * .1, Math.min(y + rh * 1.2, box.y + box.h)); g.stroke(); } g.beginPath(); g.arc(x, y + un * .16, un * .21, 0, 7); g.fillStyle = C.dot; g.fill(); });
    for (const pass of [0, 1]) r.bars.forEach((b, i) => b.v.forEach(m => { const bl = S.isBlack(m); if (+bl !== pass) return; const w = un * (bl ? .58 : .94); g.fillStyle = bl ? C.b : C.w; g.fillRect(box.x + X(m) - w / 2, box.y + i * rh, w, rh * .9); }));
    const first = {}; r.notes.forEach(o => { if (!r.bars[o.i].hit) return; first[o.i] ??= o.s; const bl = S.isBlack(o.m), on = r.bars[o.i].v.includes(o.m), y = box.y + (o.i + .2 + Math.min(.62, (r.bars[o.i].hit.at || 0) / r.n * .5 + (o.s - first[o.i]) / 1400)) * rh; g.beginPath(); g.arc(box.x + X(o.m), y, Math.min(un * (bl ? .2 : .32), rh * .3), 0, 7); g.fillStyle = on ? S.over(bl) : C.dot; g.fill(); });
  }
  function poster(r, o) {
    const c = document.createElement('canvas'), W = c.width = 1800, H = c.height = 2546, g = c.getContext('2d'), fam = r.bars[r.bars.length - 1].c.fam, C = S.PAL[fam], d = new Date(), p = T.PROG[o.prog];
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); sheet(g, { x: 110, y: 420, w: W - 220, h: 1500 }, r, C); g.textBaseline = 'alphabetic';
    Cover.word(g, 110, 238, .072, C.fg, C.disc); const tx = (s, x, y, f, a = 'left') => { g.fillStyle = C.fg; g.textAlign = a; g.font = f; g.fillText(s, x, y); };
    tx(`${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, W - 110, 204, '500 44px Jost', 'right');
    let z = 360; do { z -= 6; g.font = `900 ${z}px Besley, "Noto Sans TC"`; } while (g.measureText(p.n).width > W - 230); tx(p.n, 100, 2262, g.font);
    tx(r.bars.slice(0, p.d.length).map(b => b.c.name).join('　'), 110, 2360, '600 46px Jost, Accidental, "Noto Sans TC"'); tx(`${T.ROOT_M[o.key]} 大調　${r.pat.zh}　${o.bpm}`, 110, 2432, '300 40px Jost, Accidental, "Noto Sans TC"'); tx('Three notes and the night.', W - 110, 2432, 'italic 450 46px Besley', 'right');
    S.worn(0, 0, W, H, g, fam); return c;
  }
  /* 存檔：在 claude.ai 裡用它的下載功能，自己開檔案時用瀏覽器的 */
  let saveFn; const saver = () => saveFn ??= (async () => {
    if (window.claude && window.claude.use) { const d = await window.claude.use('downloads'); return d ? (b, name) => d.save({ filename: name, data: b }).catch(() => {}) : null; }
    return (b, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  })();

  /* ════ 配和弦：旋律我彈，和弦你選 ════ */
  const DIA = seq('C D:m E:m F G A:m B:dim');
  const Harmonise = {
    t: 0, i: 0, pick: [],
    enter() { S.paint('m'); this.open(this.t); },
    open(t) { this.t = t; this.i = 0; this.pick = []; this.all = false; cut('lh'); cut('mel'); cut('song'); S.clear(); S.park(); this.render(); },
    tune() { return T.TUNES[this.t]; }, bar() { return this.tune().bars[this.i]; },
    /* 這一小節最重要的音：最長的，一樣長就選拍子最重的 */
    main() { const s = {}; let b = 0; this.bar().forEach(([m, d]) => { s[m % 12] = (s[m % 12] || 0) + d + (b === 0 ? .6 : b === 2 ? .3 : 0); b += d; }); return +Object.keys(s).sort((a, b) => s[b] - s[a])[0]; },
    render(msg) {
      this.state = 'pick'; reset(); const u = this.tune(), pc = this.main(), note = T.ROOT_M[pc], set = PCS(this.bar().map(x => x[0]));
      const fits = DIA.filter(c => c.pcs.includes(pc) && c.type.id !== 'dim').sort((a, b) => set.filter(p => b.pcs.includes(p)).length - set.filter(p => a.pcs.includes(p)).length);
      draw(`<div class="tabs" role="group" aria-label="曲子">${T.TUNES.map((x, i) => `<button type="button" data-do="open" data-v="${i}" aria-pressed="${i === this.t}">${x.zh}</button>`).join('')}</div>
        ${this.i ? '' : '<p class="en" lang="en">Your changes</p>'}<h2>${this.i ? `第 ${this.i + 1} 小節，<wbr>旋律靠在 ${note} 上。` : `旋律我來，<wbr>和弦你選。`}</h2>
        <p class="long">${this.i ? msg ? '上一小節：' + msg : '' : `大圓點是這一小節的主音 ${note}。右手彈一個三和弦，裡面有 ${note} 就合得起來。沒有標準答案。`}</p>
        <span class="name">${esc(note).replace(/<\/?b>/g, '')}</span><p class="info">有 ${note} 的和弦</p>
        <div class="foot"><div class="tabs chips" role="group">${fits.map(c => `<button type="button" data-do="peek" data-v="${DIA.indexOf(c)}">${c.name}</button>`).join('')}</div><div class="prog" aria-hidden="true">${u.bars.map((_, i) => `<i class="${i < this.i ? 'done' : i === this.i ? 'now' : ''}"></i>`).join('')}</div>
        <div class="acts"><button class="btn line" data-do="listen">聽旋律</button><button class="btn line" data-do="skip" hidden>留著</button></div></div>`);
      this.pcMain = pc; S.painter = { back: g => this.dots(g) }; S.park(); S.want([]); S.measure(); live.textContent = `第 ${this.i + 1} 小節，主音 ${note}`;
    },
    dots(g) {
      const b = S.box, bar = this.bar(); if (!bar) return; let p = 0; const H = (b.base - b.top) * (this.state === 'pick' ? .86 : .56), total = bar.reduce((a, x) => a + x[1], 0);
      for (const pass of [0, 1]) bar.forEach(([m, d], i) => {
        if (!i) p = 0; const k = S.K[m]; if (!k) return; const main = m % 12 === this.pcMain, r = Math.min(b.u * (main ? .46 : .3), 40, H / total * (main ? .46 : .34)), y = b.top + r + 10 + (H - r * 2 - 20) * (p / total) * 1.15; p += d;
        const on = this.now === i ? 1.22 : 1; if (!pass) { g.strokeStyle = S.C.fg; g.lineWidth = 1.5; for (const j of [-1, 0, 1]) { g.beginPath(); g.moveTo(k.c + j * r * .45, b.top); g.lineTo(k.c + j * r * .45, y); g.stroke(); } return; } S.circle(k.c, y, r * on);
        if (main && r > 13) S.text(T.ROOT_M[m % 12], k.c, y + r * .34, 600, r, S.C.bg);
      });
    },
    melody(t, spb, i = this.i) { let p = 0; this.tune().bars[i].forEach(([m, d], j) => { A.play(m + 12, t + p * spb, .7, 'mel'); at(t + p * spb, 'mel', () => { this.now = j; S.pluck(m, .5); }); p += d; }); at(t + p * spb, 'mel', () => this.now = -1); return p * spb; },
    listen() { if (this.all) return this.replay(); cut('mel'); this.melody(A.now() + .08, 60 / 88); },
    peek(v) { const c = DIA[v]; A.wake(); reset(); S.clear(); const x = T.nearest(c.pcs, null, 60, S.box.hi); S.want(x); sound(x, 0, .5, .06); $$('[data-do=peek]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v)); },
    before() { if (this.state === 'bad') this.state = 'pick'; },
    check() {
      if (this.state !== 'pick' || latch.size < 3) return; const p = PCS(latch); let c = null; for (const id of ['maj', 'm', 'dim']) for (const r of p) { const x = T.chord(r, id); if (!c && T.same(x.pcs, p)) c = x; } if (!c) return;
      reset(); this.last = c; const r = T.colour(c, this.pcMain), note = T.ROOT_M[this.pcMain], shown = r.sym ? T.chord(c.root, r.sym) : c; this.state = r.ok ? 'go' : 'bad'; mark(c); if (r.sym) mark(shown);
      const msg = r.bad ? `${note} 和 ${c.name} 撞在一起。換一個，或故意留著。` : r.sym ? `${c.name} 加上旋律的 ${note}，變成 ${shown.name}。` : `${c.name} 裡面有 ${note}，合得起來。`;
      setName(r.ok ? shown : c, true); text('.info', msg); live.textContent = msg; S.paint(shown.fam, c.lh); cut('lh'); cut('mel'); const spb = 60 / 88, t = A.now() + .12; this.keep = true; leftHand(c, T.PAT[2], spb, t); const len = this.melody(t, spb);
      if (r.ok) { this.pick[this.i] = shown; at(t + len + .1, 'mel', () => { this.keep = false; S.clear(); this.skip(true, msg); }); } else { const b = $('[data-do=skip]'); b && (b.hidden = false); this.pick[this.i] = c; at(t + len, 'mel', () => { this.keep = false; S.clear(); }); }
    },
    skip(v, msg) { cut('lh'); cut('mel'); this.now = -1; this.keep = false; S.clear(); if (!this.pick[this.i]) this.pick[this.i] = DIA[0]; if (this.i < this.tune().bars.length - 1) { this.i++; this.render(msg); S.paint('m'); } else this.finish(); },
    finish() {
      this.all = true; this.state = 'end'; S.painter = null; S.clear(); S.wave(); const u = this.tune();
      draw(`<p class="en" lang="en">Your changes</p><h2>你替《${u.zh}》<wbr>寫了一個伴奏。</h2><p class="info" style="line-height:1.9">${this.pick.map(c => `<span style="white-space:nowrap;display:inline-block;min-width:4.2em">${c.name}</span>`).join('')}</p><span class="name"></span><p>${u.zh}，${u.from}</p><div class="acts"><button class="btn" data-do="replay">從頭聽一次</button><button class="btn line" data-do="open" data-v="${this.t}">重新配</button></div>`); S.measure();
    },
    replay() {
      A.wake(); cut('song'); cut('lh'); cut('mel'); cut('rh'); const spb = 60 / 92; let t = A.now() + .2, pv = null;
      this.pick.forEach((c, i) => { const v = T.nearest(c.pcs, pv, 60, S.box.hi); pv = v; const len = this.tune().bars[i].reduce((a, x) => a + x[1], 0) * spb; at(t, 'song', () => { S.paint(c.fam, c.lh); setName(c, true); hang(c, v); v.forEach(m => S.press(m)); S.measure(); setTimeout(() => S.clear(), len * 700); }); v.forEach(m => A.play(m, t, .42, 'song')); leftHand(c, T.PAT[2], spb, t); let p = 0; this.tune().bars[i].forEach(([m, d]) => { A.play(m + 12, t + p * spb, .72, 'mel'); p += d; }); t += len; });
      at(t + 1, 'song', () => S.wave());
    },
    step(d) { if (this.state === 'end') return; const i = this.i + d; if (i >= 0 && i < this.pick.length + 1 && i < this.tune().bars.length) { this.i = i; cut('mel'); cut('lh'); this.render(); } },
    resize() { if (this.state === 'pick') this.render(); }, leave() { cut('mel'); cut('song'); S.painter = null; this.now = -1; }
  };

  /* ════ 全部：336 個和弦 ════ */
  const All = {
    pc: 0, k: 0, inv: 0,
    cell(pc, i) {
      const c = T.chord(pc, T.T[i].id), bar = c.pcs.map(p => { const b = S.isBlack(p); return `<rect class="${b ? 'b' : 'w'}" x="${p * 8 + 5}" y="${b ? 10 : 24}" width="7.4" height="${b ? 52 : 68}"/>`; }).join('');
      return `<button type="button" class="cell${done.has(c.id) ? ' done' : ''}${[6, 10, 18, 24].includes(i) ? ' g' : ''}" data-do="pick" data-v="${pc * 100 + i}" aria-label="${c.name}${done.has(c.id) ? '，彈過' : ''}" aria-pressed="${pc === this.pc && i === this.k}"><svg viewBox="0 0 106 100" preserveAspectRatio="none" aria-hidden="true">${bar}</svg>${this.phone ? `<em>${c.sym || '大'}</em>` : ''}</button>`;
    },
    enter() { S.painter = null; S.park(); S.ceil = true; S.measure(); draw(''); this.render(); this.pick(this.pc * 100 + this.k, null, true); },
    render() {
      this.phone = S.box.small; wide.hidden = false;
      wide.innerHTML = this.phone ? `<div class="roots">${T.ROOT_M.map((r, i) => `<button type="button" data-do="root" data-v="${i}" aria-pressed="${i === this.pc}">${r}</button>`).join('')}</div><div class="kinds">${T.T.map((_, i) => this.cell(this.pc, i)).join('')}</div><div class="pick"></div>`
        : `<div class="grid"><span></span>${T.T.map(t => `<span>${t.sym || '大'}</span>`).join('')}${T.ROOT_M.map((r, pc) => `<span class="r">${r}</span>${T.T.map((_, i) => this.cell(pc, i)).join('')}`).join('')}</div><div class="pick"></div>`;
    },
    root(v) { this.pc = v; this.render(); this.pick(v * 100 + this.k); },
    pick(v, k, quiet) {
      this.pc = v / 100 | 0; this.k = v % 100; this.inv = 0; const c = this.c = T.chord(this.pc, T.T[this.k].id); this.vs = T.voicings(c.pcs, 60, S.box.hi); this.keep = false; reset(); S.clear(); cut('lh');
      $$('.cell').forEach(e => e.setAttribute('aria-pressed', +e.dataset.v === v)); S.paint(c.fam, c.lh); this.detail(); if (!quiet) { A.wake(); this.listen(); }
    },
    detail() {
      const c = this.c, v = this.vs[this.inv % this.vs.length]; this.v = v;
      $('.pick').innerHTML = `<div><span class="name">${nameHTML(c)}</span></div><div><p class="row"><b>${c.type.zh}</b><span class="long">${c.type.feel}</span><span class="long">彈過 <span id="cnt">${done.size}</span>／336</span></p>
        <p class="row">${c.tones.map(t => `<span><span class="deg">${t.deg.replace('°', '♭♭')}</span><b>${t.note}</b></span>`).join('')}${c.as ? `<span>右手就是 <b>${c.as}</b></span>` : ''}</p>
        <div class="acts" style="margin-top:8px;align-items:center"><span class="row"><span>${kbd(v)}</span></span><button class="btn line" data-do="listen">聽</button><button class="btn line" data-do="turn">換轉位</button></div></div>`;
      fit($('.pick .name')); S.want(v); live.textContent = `${c.name}，${c.type.zh}，按 ${v.map(keyName).join(' ')}`;
    },
    hintOn() { S.want(this.v); },
    turn() { this.inv++; this.detail(); this.listen(); },
    listen() { A.damp('rh'); cut('lh'); const t = A.now() + .04; A.play(this.c.lh, t, .7, 'lh'); at(t, 'lh', () => S.mine(this.c.lh)); this.v.forEach((m, i) => A.play(m, t + .12 + i * .09, .6, 'rh')); },
    good(m) { return this.c.pcs.includes(m % 12); },
    check() { if (!hit(this.c)) return; const c = this.c, e = $(`.cell[data-v="${this.pc * 100 + this.k}"]`); reset(); mark(c); e && e.classList.add('done'); const n = $('#cnt'); if (n) n.textContent = done.size; live.textContent = `${c.name}，對了`; cut('lh'); leftHand(c, T.PAT[2], .7); stamp($('.pick .name')); },
    step(d) { const n = (this.pc * 28 + this.k + d + 336) % 336; if (this.phone && (n / 28 | 0) !== this.pc) { this.pc = n / 28 | 0; this.render(); } this.pick((n / 28 | 0) * 100 + n % 28); },
    resize() { this.render(); this.pick(this.pc * 100 + this.k, null, true); }, leave() { wide.hidden = true; wide.innerHTML = ''; S.ceil = false; }
  };

  /* ── 頁面切換與按鈕 ── */
  const VIEWS = { home: Home, lessons: Lessons, play: Play, harmonise: Harmonise, all: All };
  function route() {
    const id = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'home'; if (view) { view.leave && view.leave(); view.keep = false; } cut('lh'); reset(); S.clear(); S.want([]); S.painter = null;
    document.documentElement.dataset.view = id; $$('nav a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); view = VIEWS[id]; view.enter();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || !view[b.dataset.do]) return; A.wake(); b.dataset.v != null ? view[b.dataset.do](+b.dataset.v, b.dataset.k) : view[b.dataset.do](); });
  $('#hint').onclick = e => { S.hint = !S.hint; e.currentTarget.setAttribute('aria-pressed', S.hint); view.hintOn && view.hintOn(); };
  addEventListener('hashchange', route);
  for (const n of ['pointerup', 'touchend', 'click']) addEventListener(n, A.wake);      /* iPhone 要手指離開才准出聲 */
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { S.layout(); view.resize ? view.resize() : view.enter(); fit($('#say .name')); S.measure(); }, 120); });

  S.touch = matchMedia('(pointer:coarse)').matches;
  (document.fonts ? Promise.race([Promise.all(['900 40px Besley', 'italic 450 40px Besley', '600 20px Jost', '300 20px "Noto Sans TC"', '700 20px "Noto Sans TC"', '800 20px Accidental', '300 20px Accidental'].map(f => document.fonts.load(f, '和Left♯'))), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => { $('.logo').insertAdjacentHTML('afterbegin', Cover.logo(innerWidth < 700 ? 17 : 22)); S.start(); route(); requestAnimationFrame(tick); document.documentElement.classList.add('ready'); });
})();
