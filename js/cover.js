/* cover.js　標題 comp
   o 是一個實心的圓。m 的三隻腳上面，各有一個琴鍵等著落下：那是你的三個音。p 的腳往下，是低音。 */
const Cover = (() => {
  /* Besley 最粗的字重，2000 單位，y 軸朝上 */
  const D = {
    c: 'M50 500Q50 360 115.0 236.5Q180 113 312.5 36.5Q445 -40 646 -40Q772 -40 879.5 -3.5Q987 33 1062.5 111.5Q1138 190 1169 315Q1174 335 1169.0 340.5Q1164 346 1138 346H942Q919 346 909.5 341.0Q900 336 893 321Q857 244 810.5 205.0Q764 166 690 166Q621 166 584.5 220.5Q548 275 534.0 360.5Q520 446 520 540Q520 654 545.0 734.0Q570 814 616.5 856.0Q663 898 728 898Q770 898 790.0 885.0Q810 872 810 852Q810 835 789.5 818.5Q769 802 748.5 774.5Q728 747 728 696Q728 611 787.5 555.5Q847 500 962 500Q1066 500 1137.0 563.5Q1208 627 1208 744Q1208 831 1145.5 907.5Q1083 984 966.5 1032.0Q850 1080 688 1080Q530 1080 410.5 1032.0Q291 984 211.0 902.5Q131 821 90.5 717.0Q50 613 50 500Z',
    m: 'M55 38Q55 10 67.0 5.0Q79 0 104 0H708Q733 0 739.0 8.5Q745 17 745 40V176Q745 196 740.5 203.0Q736 210 715 210H690Q665 210 660.0 219.5Q655 229 655 254V566Q655 669 681.0 730.5Q707 792 742.0 819.0Q777 846 805 846Q852 846 873.5 816.5Q895 787 895 706V250Q895 229 892.5 219.5Q890 210 868 210H840Q818 210 811.5 203.5Q805 197 805 176V44Q805 16 811.0 8.0Q817 0 844 0H1353Q1385 0 1395.0 7.5Q1405 15 1405 46V184Q1405 202 1398.0 206.0Q1391 210 1372 210H1342Q1323 210 1319.0 223.0Q1315 236 1315 252V566Q1315 669 1341.0 730.5Q1367 792 1402.0 819.0Q1437 846 1465 846Q1512 846 1533.5 816.5Q1555 787 1555 706V248Q1555 226 1550.5 218.0Q1546 210 1524 210H1496Q1474 210 1469.5 197.5Q1465 185 1465 162V44Q1465 15 1475.0 7.5Q1485 0 1516 0H2110Q2143 0 2149.0 11.5Q2155 23 2155 56V168Q2155 196 2145.5 203.0Q2136 210 2110 210H2020Q1992 210 1983.5 215.5Q1975 221 1975 248V738Q1975 899 1881.0 989.5Q1787 1080 1611 1080Q1509 1080 1438.0 1047.5Q1367 1015 1320 962Q1294 933 1278.0 926.5Q1262 920 1237 957Q1199 1014 1128.5 1047.0Q1058 1080 951 1080Q844 1080 771.5 1040.0Q699 1000 657 943Q641 921 631.5 916.5Q622 912 618.5 925.0Q615 938 615 968V1004Q615 1030 604.0 1035.0Q593 1040 567 1040H104Q75 1040 65.0 1031.0Q55 1022 55 991V870Q55 841 67.5 835.5Q80 830 109 830H184Q217 830 226.0 823.0Q235 816 235 784V250Q235 227 231.0 218.5Q227 210 204 210H88Q65 210 60.0 198.5Q55 187 55 166Z',
    p: 'M645 522Q645 616 668.0 687.0Q691 758 730.5 798.0Q770 838 821 838Q865 838 901.5 798.0Q938 758 959.5 687.0Q981 616 981 522Q981 428 959.5 357.0Q938 286 901.5 246.0Q865 206 821 206Q770 206 730.5 246.0Q691 286 668.0 357.0Q645 428 645 522ZM45 882Q45 847 54.0 838.5Q63 830 100 830H170Q204 830 214.5 821.5Q225 813 225 778V-257Q225 -291 217.0 -300.5Q209 -310 176 -310H82Q58 -310 51.5 -317.5Q45 -325 45 -348V-476Q45 -504 52.5 -512.0Q60 -520 90 -520H776Q807 -520 816.0 -514.0Q825 -508 825 -478V-342Q825 -321 817.5 -315.5Q810 -310 790 -310H694Q660 -310 652.5 -300.0Q645 -290 645 -258V26Q645 100 654.5 100.5Q664 101 686 74Q728 22 794.0 -8.0Q860 -38 957 -38Q1086 -38 1191.0 27.0Q1296 92 1358.5 217.0Q1421 342 1421 522Q1421 702 1364.0 826.5Q1307 951 1206.5 1015.5Q1106 1080 977 1080Q866 1080 794.0 1046.5Q722 1013 678 954Q662 931 653.5 929.5Q645 928 645 950V1004Q645 1027 633.0 1033.5Q621 1040 600 1040H94Q65 1040 55.0 1033.0Q45 1026 45 995Z'
  };
  const AT = { c: 0, o: 1850, m: 2462, p: 4601 }, WIDE = 5972, STEM = [[235, 380], [895, 420], [1555, 420]], glyph = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, new Path2D(d)]));

  /* 靜態的字：logo 和海報用 */
  function word(g, x, y, s, ink, disc, keys = [.95, .42, .75], tail = .62) {
    const X = x - 50 * s; g.fillStyle = ink;
    for (const k of 'cm') { g.save(); g.translate(X + AT[k] * s, y); g.scale(s, -s); g.fill(glyph[k]); g.restore(); }
    leg(g, X, y, s, y + 1080 * s * tail); g.fillStyle = disc; g.beginPath(); g.arc(X + AT.o * s, y - 520 * s, 604 * s, 0, 7); g.fill(); g.fillStyle = ink;
    STEM.forEach(([a, w], i) => g.fillRect(X + (AT.m + a) * s, y - 1160 * s - keys[i] * 1080 * s, w * s, keys[i] * 1080 * s));
  }
  function leg(g, X, y, s, end) {      /* p 去掉腳上的襯線，直接往下長 */
    const px = X + AT.p * s; g.save(); g.beginPath(); g.rect(px, y - 1200 * s, 1500 * s, 1300 * s); g.clip(); g.translate(px, y); g.scale(s, -s); g.fill(glyph.p); g.restore(); if (end > y) g.fillRect(px + 225 * s, y + 20 * s, 420 * s, end - y - 20 * s);
  }
  const logo = h => {
    const s = h / 1080, k = [.95, .42, .75], r = (x, y, w, a) => `<rect x="${x}" y="${y}" width="${w}" height="${a}"/>`;
    return `<svg viewBox="50 -2190 ${WIDE} 2860" height="${(h * 2.65).toFixed(1)}" aria-hidden="true"><g fill="currentColor"><g transform="scale(1 -1)"><path d="${D.c}"/><path transform="translate(${AT.m} 0)" d="${D.m}"/><path transform="translate(${AT.p} 0)" clip-path="url(#cut)" d="${D.p}"/></g><clipPath id="cut"><path d="M0-100h1500v1300H0z"/></clipPath>${r(AT.p + 225, -20, 420, 690)}${STEM.map(([a, w], i) => r(AT.m + a, -1160 - k[i] * 1030, w, k[i] * 1030)).join('')}</g><circle cx="${AT.o}" cy="-520" r="604" fill="var(--disc)"/></svg>`;
  };

  /* ── 開場畫面 ── */
  const box = document.getElementById('cover'), IDLE = [.8, .44, .63]; let on = false, out = -1, L = {}, keys = [], beat = 0, jolt = 0;
  function geo() {
    const b = Stage.box, edge = parseFloat(getComputedStyle(document.querySelector('header')).marginLeft), head = document.querySelector('header').getBoundingClientRect().bottom, nav = document.querySelector('nav').getBoundingClientRect().left;
    const s = Math.min((b.W - 2 * edge) / WIDE, b.small ? 1 : b.base * .285 / 1080, b.W > b.H * 1.15 ? (b.W - 2 * edge - 260) / 5196 : 1), X = edge - 50 * s, y = b.small ? head + (b.base - head) * (b.H < 700 ? .38 : .44) : b.base * .575, k3 = X + (AT.m + 1975) * s;
    L = { s, X, y, edge, top: b.small || k3 + 14 > nav ? head + (b.small ? 0 : 4) : 0, m: y - 1080 * s, base: b.base, gap: Math.max(6, 54 * s) };
    const legL = X + (AT.p + 225) * s, legR = X + (AT.p + 645) * s, side = b.W - edge - legR - 40;
    box.style.setProperty('--y', y + 'px'); box.style.setProperty('--gap', Math.max(22, 1080 * s * .2) + 'px'); box.style.setProperty('--legl', legL - edge - 18 + 'px'); box.style.setProperty('--legr', legR + 40 + 'px'); box.classList.toggle('stack', side < 215);
    const tag = box.querySelector('.tag'); tag.style.fontSize = '100px'; const w = tag.scrollWidth, want = Math.max(2404 * s, Math.min(legL - edge - 18, b.small ? 268 : 330)); tag.style.fontSize = Math.min(100 * want / w, 60) + 'px';
  }
  function show() { on = true; out = -1; keys = IDLE.map(p => ({ p: 0, v: 0, land: false })); box.hidden = false; box.classList.remove('off'); geo(); }
  function hide() { on = false; box.hidden = true; }
  const drop = i => { if (on && out < 0 && keys[i] && !keys[i].land) { keys[i].land = true; keys[i].v += 1.5; } beat = 1; };
  const lift = () => keys.forEach(k => { k.land = false; });
  const rect = i => { const [a, w] = STEM[i], h = (L.m - L.gap - L.top) * keys[i].p; return { x: L.X + (AT.m + a) * L.s, w: w * L.s, y: L.top, e: L.top + h }; };
  /* 三個鍵都到了：字往下掉，鍵飛到你按的地方 */
  const exit = () => { out = 0; box.classList.add('off'); setTimeout(() => { if (out >= 0) box.hidden = true; }, 220); return [0, 1, 2].map(rect); };
  function draw(g, dt, t) {
    const C = Stage.C, still = Stage.still; if (out >= 0) out += dt; if (out > .9) { on = false; return; } beat *= Math.exp(-6 * dt); jolt *= Math.exp(-11 * dt);
    const fall = i => { const q = Math.max(0, out - i * .05); return out < 0 ? jolt * 7 : 3.6 * L.base * q * q; }, tilt = i => out < 0 ? 0 : [-.16, .1, -.07, .13][i] * Math.min(1, out * 2);
    g.save(); g.beginPath(); g.rect(0, 0, Stage.box.W, L.base); g.clip();
    const put = (k, i, cx) => { const dy = fall(i), a = tilt(i); g.save(); g.translate(cx, L.y - 540 * L.s + dy); g.rotate(a); g.translate(-cx, -(L.y - 540 * L.s)); g.fillStyle = C.fg;
      if (k === 'o') { g.fillStyle = C.disc; g.beginPath(); g.arc(cx, L.y - 520 * L.s, 604 * L.s * (1 + beat * .05), 0, 7); g.fill(); } else if (k === 'p') leg(g, L.X, L.y, L.s, out < 0 ? L.base : L.y + 900 * L.s); else { g.translate(L.X + AT[k] * L.s, L.y); g.scale(L.s, -L.s); g.fill(glyph[k]); } g.restore(); };
    put('c', 0, L.X + 630 * L.s); put('o', 1, L.X + AT.o * L.s); put('m', 2, L.X + (AT.m + 1105) * L.s); put('p', 3, L.X + (AT.p + 700) * L.s);
    if (out < 0) keys.forEach((k, i) => {
      const to = k.land ? 1 : IDLE[i] + (still ? 0 : .035 * Math.sin(t * .9 + i * 2.1)); if (still) k.p = to; else { k.v += ((to - k.p) * (k.land ? 260 : 46) - k.v * (k.land ? 17 : 9)) * dt; k.p += k.v * dt; if (k.land && k.p > 1) { if (k.v > .8) jolt = 1; k.p = 1; k.v *= -.22; } }
      const r = rect(i); g.fillStyle = C.fg; g.fillRect(r.x, r.y, r.w, r.e - r.y); if (Stage.hint) { const z = Math.max(16, Math.min(r.w * .46, 40)); Stage.text((Stage.touch || Stage.box.small ? 'CEG' : 'ADG')[i], r.x + r.w / 2, r.e - z * .55, 600, z, C.bg, C.fg); }
    });
    Stage.worn(0, 0, Stage.box.W, L.base); Stage.write(); g.restore();
  }
  /* 直接點那三個落下的鍵也可以 */
  const under = (x, y) => on && out < 0 ? keys.findIndex((k, i) => { const r = rect(i); return x > r.x - 6 && x < r.x + r.w + 6 && y > r.y && y < L.m; }) : -1;
  return { show, hide, drop, lift, exit, draw, geo, logo, word, under, get on() { return on; }, get out() { return out >= 0; } };
})();
