/* stage.js　畫面
   整頁的網格就是鍵盤：每個音有自己的 x 座標，鍵、弦、點都站在同一條線上。
   面 = 琴鍵和底色　　線 = 正在響的弦　　點 = 你按下的音
   琴鍵掛在上面那條橫桿，按對就落到鍵盤上。跟標題 comp 是同一個動作。 */
const Stage = (() => {
  const cv = document.getElementById('stage'), g = cv.getContext('2d'), kb = document.getElementById('kb'), mini = document.getElementById('mini');
  const COAL = '#1B1816', IVORY = '#EADFC6', PATINA = '#9DB0A3', LAMP = '#E8BC55', isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  /* 四種和弦，四張底色。bg 底　fg 字和弦　w 白鍵　b 黑鍵　dot 圓點　disc 標題的 o */
  const PAL = {
    m: { bg: COAL, fg: IVORY, w: IVORY, b: PATINA, dot: LAMP, disc: LAMP },          /* 小和弦，也是休息時的樣子：煤黑 */
    M: { bg: PATINA, fg: COAL, w: '#F1E8D2', b: COAL, dot: COAL, disc: IVORY },      /* 大和弦：銅霧 */
    T: { bg: '#DDA63A', fg: COAL, w: '#F6EED9', b: COAL, dot: COAL, disc: IVORY },   /* 有張力：黃銅 */
    S: { bg: IVORY, fg: COAL, w: PATINA, b: COAL, dot: COAL, disc: PATINA }          /* sus：象牙 */
  };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* 電腦鍵盤 → 音。中排是白鍵，上排是黑鍵。用 e.code，開著注音輸入法也能彈 */
  const CODE = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76, Quote: 77, BracketRight: 78 };
  const CAP = Object.fromEntries(Object.entries(CODE).map(([c, m]) => [m, { Semicolon: ';', Quote: "'", BracketRight: ']' }[c] || c.slice(3)]));

  let W, H, d, top = 0, base = 0, left = 0, right = 0, u = 40, hi = 79, small = false;
  const K = {};                                   /* 每個音的位置：{x 左緣, w 寬, c 中心, b 是否黑鍵, el 琴鍵元素} */
  const bars = {}, strings = new Map(), dots = [];
  let ceil = false, room = 170, ground = 'm', old = 'm', wipe = 1, origin = 0, painter = null, last = 0, t = 0, touch = false;

  function layout() {
    document.documentElement.classList.toggle('touch', touch || innerWidth < 700); W = innerWidth; H = innerHeight; d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const box = kb.getBoundingClientRect(); small = W < 700; hi = small ? 72 : W < 1000 ? 76 : 79;
    const lw = small ? 0 : .56, n = small ? 8 : W < 1000 ? 10 : 12, gap = small ? 0 : 20;
    u = (box.width - gap) / (14 * lw + n); kb.innerHTML = ''; mini.innerHTML = '';
    /* 右手區（你）：C4 起。左手區（我）：C2–B3，鍵比較窄 */
    const zone = (lo, top_, x0, uw, host, mine, hgt) => {
      let i = 0; const bl = [];
      for (let m = lo; m <= top_; m++) {
        const b = isBlack(m), w = b ? uw * .58 : uw, x = b ? x0 + i * uw - w / 2 : x0 + i * uw; if (!b) i++;
        const el = document.createElement(mine ? 'i' : 'button'); el.className = 'k ' + (b ? 'b' : 'w') + (mine ? ' me' : ''); el.style.cssText = `left:${x}px;width:${b ? w : w + 1.5}px`;
        if (!mine) { el.type = 'button'; el.tabIndex = -1; el.dataset.m = m; el.innerHTML = `<span class="cap">${touch || small ? '' : CAP[m] || ''}</span><span class="nt">${b ? '' : 'C D EF G A B'[m % 12]}</span>`; el.setAttribute('aria-label', Theory.ROOT_M[m % 12] + (m / 12 - 1 | 0)); }
        K[m] = { m, b, x: host === kb ? box.left + x : null, w, c: host === kb ? box.left + x + (b ? w / 2 : uw / 2) : null, el }; if (b) bl.push(el); else host.append(el);
      }
      host.append(...bl); return x0 + i * uw;
    };
    if (small) { zone(36, 59, 0, mini.clientWidth / 14, mini, true); zone(60, 72, 0, u, kb, false); left = box.left; }
    else { const e = zone(36, 59, 0, u * lw, kb, true); zone(60, hi, e + gap, u, kb, false); left = K[60].x; }
    right = box.right; base = (small ? mini : kb).getBoundingClientRect().top;
    document.documentElement.style.setProperty('--col', (small ? box.width : K[60].x - box.left - gap) + 'px');
    document.documentElement.style.setProperty('--split', left + 'px');
    for (let m = 60; m <= 79; m++) if (m <= hi) bars[m] = Object.assign(bars[m] || { y: 0, e: 0, v: 0, ve: 0, ox: 0, ow: 0 }, { m }); else delete bars[m];
    measure();
  }
  /* 手機：文字在上、琴鍵在下，中間才是舞台 */
  function measure() {
    const say = document.getElementById('say').getBoundingClientRect(), head = document.querySelector('header').getBoundingClientRect().bottom;
    top = small ? Math.min(say.bottom + 8, base) : head + 6;
    room = small ? 0 : Math.max(24, Math.min(170, base - say.bottom - 14));      /* 左手的弦不可以碰到上面的字 */
    if (ceil) top = base;
    place();
  }
  const barH = m => (base - top) * (small ? .5 : .36) * (isBlack(m) ? .84 : 1);

  /* 讓指定的鍵從橫桿垂下來。根音垂得最低，越往上疊的音越短 */
  let list = [];
  function hang(v, info = {}, rows) {
    list = rows || v;
    for (const b of Object.values(bars)) {
      const was = b.on && !b.free; if (b.pressed && !v.includes(b.m)) b.gone = true; b.on = v.includes(b.m); if (b.on) b.gone = false;
      b.pressed = b.free = false; b.info = b.on ? info[b.m] || '' : ''; b.wait = b.on && !was ? (list.length - 1 - list.indexOf(b.m)) * .06 : 0;
    }
    place();
  }
  /* 算每個鍵要垂多長。舞台大小一變就重算 */
  function place() {
    const n = list.length, H = base - top, lo = small ? .44 : .34, up = small ? .86 : .8;
    for (const b of Object.values(bars)) { const i = list.indexOf(b.m); b.te = i < 0 ? top - 12 : top + H * (up - (up - lo) * (n > 1 ? i / (n - 1) : 0)); }
  }
  const park = () => hang([]);
  /* 在琴鍵上畫空心圈：按這裡 */
  const want = v => { for (const m in K) K[m].el.classList.toggle('want', !!Stage.hint && v.includes(+m)); };
  const unpress = () => { for (const b of Object.values(bars)) { b.pressed = false; if (!b.free && !list.includes(b.m)) b.on = false; } };
  const label = o => { for (const m in o) if (bars[m]) bars[m].info = o[m]; };
  /* 從別的地方接手三個鍵（標題飛過來的） */
  const from = (v, r) => v.forEach((m, i) => { const b = bars[m], k = K[m]; if (b && r[i]) Object.assign(b, { y: r[i].y, e: r[i].e, v: 0, ve: 0, ox: r[i].x - k.x, ow: r[i].w - k.w, wait: 0 }); });
  const fadeOld = s => dots.forEach(o => { if (o.age > s && !o.die) o.die = o.age + .16; });
  const wave = (labels = []) => { for (const b of Object.values(bars)) { b.free = true; b.on = true; b.pressed = b.gone = false; b.info = ''; b.key = labels.includes(b.m); } };

  function press(m, good = true, py = null) {
    const k = K[m]; if (!k) return; const b = bars[m];
    /* 你按了別的轉位：掛著的那個鍵直接換到你按的位置 */
    let hung = b && b.on && !b.free;
    if (good && b && !b.on) { const o = Object.values(bars).find(x => x.on && !x.free && !x.pressed && x.m % 12 === m % 12); if (o) { hung = true; Object.assign(b, { on: true, free: false, gone: false, y: o.y, e: o.e, v: 0, ve: 0, info: o.info, wait: 0, ox: K[o.m].x - k.x }); list = list.map(x => x === o.m ? m : x); Object.assign(o, { on: false, y: top - 12, e: top - 12, info: '' }); place(); } }
    if (k.c != null && m >= 60 && !ceil) {
      const r = Math.min(u * .4, 34), rest = Math.max(top + r + 14, b ? base - barH(m) - r - 12 : base), y = py != null ? py : hung ? (b.e - r < top + r + 60 || Math.abs(b.ox) > 1 ? top + r + 14 + (rest - top - r - 14) * (.8 - .36 * Math.max(0, list.indexOf(m))) : Math.max(top + r + 14, Math.min(b.e - r, rest))) : top + (base - top) * (.25 + .5 * ((m * 7 % 11) / 11));
      if (py != null || hung || !good) dots.push({ m, f: (y - top) / Math.max(1, base - top), r, over: py != null, hollow: !good, die: good ? 0 : .8, age: 0 });
      if (b && good && py == null) { if (!b.on || b.free) Object.assign(b, { on: true, free: false, gone: false, info: '', wait: 0, ...(b.free ? {} : { y: top - 12, e: top, v: 0, ve: 0 }) }); b.pressed = true; }
    }
    pluck(m); k.el.classList.add(good ? 'on' : 'off'); if (!good) setTimeout(() => k.el.classList.remove('off'), 700);
  }
  const pluck = (m, amp = 1) => { const k = K[m]; if (k && k.c != null) strings.set(m, { t: 0, amp }); };
  /* 我的左手 */
  function mine(m) {
    const k = K[m]; if (!k) return; k.el.classList.add('on'); clearTimeout(k.off); k.off = setTimeout(() => k.el.classList.remove('on'), 520);
    if (k.c != null && !ceil) { pluck(m, .8); dots.push({ m, f: 1 - (Math.min(room * .55, 70) - (m % 5 - 2) * room * .05) / Math.max(1, base - top), r: Math.max(Math.min(k.w * .42, room * .3), 7), die: .9, age: 0 }); }
  }
  const release = m => K[m] && K[m].el.classList.remove('on');
  function clear() { dots.forEach(o => o.die = o.die || o.age + .16); for (const m in K) if (m >= 60) K[m].el.classList.remove('on'); }

  /* 換底色：從左手根音那個鍵開始，像琴鍵一條一條落下 */
  function paint(fam, m = 48) {
    if (fam === ground) return; old = wipe < 1 ? old : ground; ground = fam; wipe = still ? 1 : 0; origin = K[m] && K[m].c != null ? K[m].c : W * .2;
    document.documentElement.dataset.g = fam; document.querySelector('meta[name=theme-color]').content = PAL[fam].bg;
  }

  const C = () => PAL[ground];
  /* 印刷的缺墨：把底色的小點蓋回圖形上。底色自己看不出來，只有字和琴鍵會有磨損 */
  let tile, tone = {}; { const src = getComputedStyle(document.documentElement).getPropertyValue('--worn').match(/url\(["']?(.*?)["']?\)/); if (src) { tile = new Image(); tile.onload = () => tone = {}; tile.src = src[1]; } }
  function worn(x, y, w, h, on = g, fam = ground) {
    if (!tile || !tile.complete || !tile.width) return;
    if (!tone[fam]) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = tile.width; q.fillStyle = PAL[fam].bg; q.fillRect(0, 0, c.width, c.width); q.globalCompositeOperation = 'destination-out'; q.drawImage(tile, 0, 0); tone[fam] = c; }
    on.save(); on.beginPath(); on.rect(x, y, w, h); on.clip(); on.fillStyle = on.createPattern(tone[fam], 'repeat'); on.fillRect(x, y, w, h); on.restore();
  }
  function rect(x, y, w, h, black) { if (h < 2) return; g.fillStyle = black ? C().b : C().w; g.fillRect(x, y, w, h); }
  /* 畫在琴鍵上的東西，用跟琴鍵相反的顏色 */
  const over = black => black && C().b === COAL ? IVORY : COAL;
  function circle(x, y, r, hollow, col) { g.beginPath(); g.arc(x, y, Math.max(r, 0), 0, 7); if (hollow) { g.strokeStyle = col || C().fg; g.lineWidth = 3; g.stroke(); } else { g.fillStyle = col || C().dot; g.fill(); } }

  function frame(now) {
    const dt = Math.min((now - last) / 1000 || 0, .05); last = now; t += dt;
    /* 底色 */
    if (wipe < 1) {
      wipe = Math.min(1, wipe + dt / .5); g.fillStyle = PAL[old].bg; g.fillRect(0, 0, W, H); g.fillStyle = PAL[ground].bg;
      const n = small ? 12 : 26, cw = W / n;
      for (let i = 0; i < n; i++) { const far = Math.abs((i + .5) * cw - origin) / W, p = Math.max(0, Math.min(1, (wipe - far * .45) / .55)), e = 1 - (1 - p) ** 3; g.fillRect(i * cw - .5, 0, cw + 1, H * e); }
    } else { g.fillStyle = PAL[ground].bg; g.fillRect(0, 0, W, H); }
    if (Cover.on && !Cover.out) { Cover.draw(g, dt, t); return requestAnimationFrame(frame); }

    g.save(); g.beginPath(); g.rect(0, top - 2, W, base - top + 2); g.clip();
    /* 弦：低音一條粗的，中音兩條，高音三條，跟真的鋼琴一樣 */
    for (const [m, s] of strings) {
      s.t += dt; const k = K[m]; if (!k || k.c == null || s.t > 3.4) { strings.delete(m); continue; }
      const grow = Math.min(1, s.t / .12), fade = s.t > 2.4 ? 1 - (s.t - 2.4) : 1, full = (m < 60 ? room : base - top) * (1 - (1 - grow) ** 3) * fade;
      const n = m < 45 ? 1 : m < 60 ? 2 : 3, amp = still ? 0 : s.amp * Math.min(k.w * .2, 9) * Math.exp(-1.7 * s.t), f = 5 + (m - 36) * .11;
      g.strokeStyle = C().fg; g.lineWidth = n === 1 ? 3 : 1.5;
      for (let j = 0; j < n; j++) { const x = k.c + (j - (n - 1) / 2) * Math.min(k.w * .22, 10); g.beginPath(); for (let q = 0; q <= 16; q++) { const y = base - full * q / 16; g.lineTo(x + amp * Math.sin(Math.PI * q / 16) * Math.sin(6.283 * f * s.t + j * .7), y); } g.stroke(); }
    }

    painter && painter.back && painter.back(g, dt);

    /* 橫桿：琴鍵都掛在這裡 */
    const tall = base - top; if (tall > 44 && !(painter && painter.bare)) { g.fillStyle = C().fg; g.fillRect(left, top, right - left, 4); }
    /* 鍵。先畫白鍵再畫黑鍵，黑的永遠在上面。y 是上緣，e 是下緣，兩邊各有自己的彈簧 */
    for (const pass of [0, 1]) for (const b of Object.values(bars)) {
      const k = K[b.m]; if (+k.b !== pass || tall < 44) continue; if (b.wait > 0) { b.wait -= dt; continue; }
      const h = barH(b.m); let ty = top - 12, te = b.on ? b.te : top - 12, ks = 130, c = 17;
      if (b.free) { const p = (k.c - left) / (right - left), hov = Math.exp(-(((k.c - mouse.x) / (u * 1.6)) ** 2)) * mouse.on; te = top + tall * ((k.b ? .4 : .5) + (still ? Math.sin(p * 7) : Math.sin(p * 6.2 - t * .8) + .4 * Math.sin(p * 13 + t * .55)) * .2) + hov * 44; ks = 34; c = 9; }
      else if (b.pressed) { te = base; ty = base - h; ks = 400; c = 27; }
      else if (b.gone) { te = base + h + 60; ty = base + 60; ks = 90; c = 14; }
      if (still) { b.y = ty; b.e = te; } else { b.ve += ((te - b.e) * ks - b.ve * c) * dt; b.e += b.ve * dt; b.v += ((ty - b.y) * ks * .8 - b.v * c) * dt; b.y += b.v * dt; if (b.pressed && b.e > base) { b.e = base; b.ve *= -.2; } const f = Math.exp(-9 * dt); b.ox *= f; b.ow *= f; }
      if (b.gone && b.y > base) { b.gone = false; b.y = b.e = top - 12; b.v = b.ve = 0; }
      if (b.e < top + 4 || b.y > base) continue;
      const w = k.w + b.ow - 3, x = k.x + b.ox + 1.5, cx = x + w / 2, size = Math.min(w * .56, 32, tall * .16); rect(x, Math.max(b.y, top), w, b.e - Math.max(b.y, top), k.b);
      if (b.free || b.gone || !b.on) continue; const ink = over(k.b);
      if (Stage.hint && !b.pressed && b.e - top > size * 1.6) text(small || touch ? Theory.ROOT_M[b.m % 12] : CAP[b.m] || '', cx, b.e - size * .55, 600, size, ink, C()[k.b ? 'b' : 'w']);
      if (b.info && tall > 150) text(b.info, cx, b.pressed ? b.y + 28 : b.e - (Stage.hint ? size * 1.75 : 16), 500, Math.min(w * .42, 18), ink, C()[k.b ? 'b' : 'w']);
    }
    /* 點 */
    for (let i = dots.length; i--;) {
      const o = dots[i], k = K[o.m]; o.age += dt; if (!k || k.c == null || o.die && o.age > o.die) { dots.splice(i, 1); continue; } if (tall < 44) continue;
      const p = Math.min(1, o.age / .16), out = o.die ? Math.min(1, Math.max(0, (o.die - o.age) / .16)) : 1, pop = still ? 1 : p < 1 ? 1.15 * p * (2 - p) : 1 + .15 * Math.exp(-14 * (o.age - .16));
      circle(k.c, top + o.f * (base - top), o.r * pop * out, o.hollow, o.over ? over(k.b) : 0);
    }
    painter && painter.front && painter.front(g, dt);
    worn(0, top, W, Math.max(0, base - top)); write(); g.restore(); if (Cover.on) Cover.draw(g, dt, t); requestAnimationFrame(frame);
  }
  /* 琴鍵上的小字最後才寫，才不會被缺墨蓋到 */
  let words = [];
  const text = (s, x, y, w, size, col, bed) => words.push([s, x, y, `${w} ${size}px Jost, Accidental`, col, bed, size]);
  const write = () => { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (const [s, x, y, f, col, bed, z] of words) { g.font = f; if (bed) { const w = g.measureText(s).width + 10; g.fillStyle = bed; g.fillRect(x - w / 2, y - z * .84, w, z * 1.02); } g.fillStyle = col; g.fillText(s, x, y); } words = []; };
  const mouse = { x: -999, on: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.on = e.pointerType === 'mouse' && e.clientY < base ? 1 : 0; });

  return {
    start() { layout(); requestAnimationFrame(frame); }, layout, measure, hang, park, want, unpress, label, from, fadeOld, wave, press, mine, pluck, release, clear, paint, rect, circle, over, worn, text, write, K, CODE, CAP, PAL, isBlack, still, hint: true,
    set ceil(v) { ceil = v; measure(); }, set painter(p) { painter = p; }, get box() { return { top, base, left, right, u, hi, small, W, H }; }, get ground() { return ground; }, get C() { return PAL[ground]; }, get touch() { return touch; }, set touch(v) { touch = v; }
  };
})();
