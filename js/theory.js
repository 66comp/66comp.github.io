/* theory.js　和弦的規則
   一個和弦 = 根音 + 一組級數。28 種類型 × 12 個根音 = 336 個。
   分工：左手彈根音；三和弦由右手彈完整三個音，四個音以上的和弦右手不再彈根音。 */
const Theory = (() => {
  /* 級數 → [離根音幾個半音, 第幾個字母]。第二個數字用來決定音名要寫 D♯ 還是 E♭ */
  const DEG = {
    '1': [0, 1], '2': [2, 2], '9': [2, 2], '♭9': [1, 2], '♯9': [3, 2], '♭3': [3, 3], '3': [4, 3], '4': [5, 4], '11': [5, 4], '♯11': [6, 4],
    '♭5': [6, 5], '5': [7, 5], '♯5': [8, 5], '6': [9, 6], '13': [9, 6], '♭13': [8, 6], '°7': [9, 7], '♭7': [10, 7], '7': [11, 7]
  };
  /* id, 代號, 中文, 家族, 全部的音, 右手的音, 一句感覺
     家族決定底色：M 大（冰）　m 小（灰褐）　S 懸（紙）　T 張力（橘） */
  const T = [
    ['maj', '', '大三和弦', 'M', '1 3 5', '1 3 5', '站穩了'],
    ['m', 'm', '小三和弦', 'm', '1 ♭3 5', '1 ♭3 5', '光暗下來'],
    ['sus4', 'sus4', '掛四和弦', 'S', '1 4 5', '1 4 5', '停在門口'],
    ['sus2', 'sus2', '掛二和弦', 'S', '1 2 5', '1 2 5', '沒有表情，很空曠'],
    ['dim', 'dim', '減三和弦', 'T', '1 ♭3 ♭5', '1 ♭3 ♭5', '縮起肩膀'],
    ['aug', 'aug', '增三和弦', 'T', '1 3 ♯5', '1 3 ♯5', '腳離開地面'],
    ['6', '6', '大六和弦', 'M', '1 3 5 6', '3 5 6', '老電影的片尾'],
    ['m6', 'm6', '小六和弦', 'm', '1 ♭3 5 6', '♭3 5 6', '暗裡有一點亮'],
    ['add9', 'add9', '加九和弦', 'M', '1 3 5 9', '9 3 5', '開窗，抒情歌最愛'],
    ['69', '6/9', '六九和弦', 'M', '1 3 5 6 9', '3 5 6 9', '很滿，但不擠'],
    ['maj7', 'maj7', '大七和弦', 'M', '1 3 5 7', '3 5 7', '還沒說完'],
    ['m7', 'm7', '小七和弦', 'm', '1 ♭3 5 ♭7', '♭3 5 ♭7', '柔一點的難過'],
    ['7', '7', '屬七和弦', 'T', '1 3 5 ♭7', '3 5 ♭7', '想回家'],
    ['7sus4', '7sus4', '屬七掛四', 'S', '1 4 5 ♭7', '4 5 ♭7', '深吸一口氣'],
    ['m7b5', 'm7♭5', '半減七和弦', 'T', '1 ♭3 ♭5 ♭7', '♭3 ♭5 ♭7', '往下看的樓梯'],
    ['dim7', 'dim7', '減七和弦', 'T', '1 ♭3 ♭5 °7', '♭3 ♭5 °7', '默片裡的追逐'],
    ['mMaj7', 'mMaj7', '小大七和弦', 'm', '1 ♭3 5 7', '♭3 5 7', '偵探片的最後一格'],
    ['7#5', '7♯5', '屬七升五', 'T', '1 3 ♯5 ♭7', '3 ♯5 ♭7', '踮著腳尖'],
    ['maj9', 'maj9', '大九和弦', 'M', '1 3 5 7 9', '3 5 7 9', '清晨的空氣'],
    ['m9', 'm9', '小九和弦', 'm', '1 ♭3 5 ♭7 9', '♭3 5 ♭7 9', '深夜，車窗'],
    ['9', '9', '屬九和弦', 'T', '1 3 5 ♭7 9', '3 5 ♭7 9', '帶笑意的張力'],
    ['11', '11', '屬十一和弦', 'S', '1 ♭7 9 11', '♭7 9 11', '副歌前的一步'],
    ['m11', 'm11', '小十一和弦', 'm', '1 ♭3 5 ♭7 11', '♭3 11 5 ♭7', '很寬的夜'],
    ['13', '13', '屬十三和弦', 'T', '1 3 ♭7 9 13', '3 ♭7 9 13', '華麗地轉身'],
    ['7b9', '7♭9', '屬七降九', 'T', '1 3 5 ♭7 ♭9', '3 5 ♭7 ♭9', '不安，非解決不可'],
    ['7#9', '7♯9', '屬七升九', 'T', '1 3 5 ♭7 ♯9', '3 5 ♭7 ♯9', '又哭又笑'],
    ['7#11', '7♯11', '屬七升十一', 'T', '1 3 ♭7 ♯11', '3 ♯11 ♭7', '漂浮的霓虹'],
    ['7alt', '7alt', '變化屬和弦', 'T', '1 3 ♭7 ♯9 ♭13', '3 ♭7 ♯9 ♭13', '張力開到最滿']
  ].map(([id, sym, zh, fam, all, rh, feel]) => ({ id, sym, zh, fam, all: all.split(' '), rh: rh.split(' '), feel }));
  const TYPE = Object.fromEntries(T.map(t => [t.id, t]));
  const GROUPS = [['三和弦', 6], ['加音', 4], ['七和弦', 8], ['延伸', 6], ['變化', 4]];

  const LET = 'CDEFGAB', BASE = [0, 2, 4, 5, 7, 9, 11];
  const ROOT_M = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const ROOT_m = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const pcOf = n => (BASE[LET.indexOf(n[0])] + (n.match(/♯/g) || []).length - (n.match(/♭/g) || []).length + 12) % 12;
  /* 從根音的字母往上數，算出正確的音名。雙升雙降改用好讀的寫法 */
  function spell(root, deg) {
    const [semi, step] = DEG[deg], pc = (pcOf(root) + semi) % 12, i = (LET.indexOf(root[0]) + step - 1) % 7;
    let acc = (pc - BASE[i] + 18) % 12 - 6;
    return Math.abs(acc) > 1 ? ROOT_M[pc] : LET[i] + (acc === 1 ? '♯' : acc === -1 ? '♭' : '');
  }
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));

  function chord(root, id) {
    const t = TYPE[id];
    if (typeof root === 'number') root = (/^(m|dim)/.test(id) && !/^maj/.test(id) ? ROOT_m : ROOT_M)[root];
    const pc = pcOf(root), tone = d => ({ deg: d, pc: (pc + DEG[d][0]) % 12, note: spell(root, d) });
    const c = { root, pc, type: t, id: pc + '-' + id, name: root + t.sym, sym: t.sym, fam: t.fam, tones: t.all.map(tone), rh: t.rh.map(tone), lh: 36 + pc };
    c.pcs = c.rh.map(x => x.pc);
    c.as = c.rh.some(x => x.deg === '1') ? null : inside(c);
    return c;
  }
  /* 右手這幾個音，本身是不是一個你認識的和弦？例：Cmaj7 的右手就是 Em */
  function inside(c) {
    const ids = c.pcs.length === 3 ? ['maj', 'm', 'dim', 'aug'] : ['m7', 'maj7', 'm7b5', 'dim7'];
    for (const r of c.rh) for (const id of ids) if (same(TYPE[id].all.map(d => (r.pc + DEG[d][0]) % 12), c.pcs)) return r.note + TYPE[id].sym;
    return null;
  }

  /* 密集排列的所有轉位，落在 lo–hi 之間 */
  function voicings(pcs, lo = 60, hi = 79) {
    const out = [];
    for (let s = lo; s < lo + 12; s++) if (pcs.includes(s % 12)) {
      const v = pcs.map(p => s + (p - s % 12 + 12) % 12).sort((a, b) => a - b);
      if (v[v.length - 1] <= hi) out.push(v);
    }
    return out;
  }
  /* 手要走多遠：每個音到上一個和弦最近的音，距離加總 */
  const travel = (a, b) => b.reduce((s, m) => s + Math.min(...a.map(n => Math.abs(n - m))), 0);
  /* 選離上一個和弦最近的轉位。沒有上一個，就選最靠近鍵盤中段的 */
  function nearest(pcs, prev, lo, hi) {
    const vs = voicings(pcs, lo, hi), mid = lo + 7, avg = v => v.reduce((a, b) => a + b) / v.length;
    return vs.sort((a, b) => prev ? travel(prev, a) + Math.abs(avg(a) - mid) * .12 - travel(prev, b) - Math.abs(avg(b) - mid) * .12 : Math.abs(avg(a) - mid) - Math.abs(avg(b) - mid))[0];
  }

  /* 左手五種彈法。每一項：[第幾拍, 彈哪些音, 力度]。1 根音　5 五音　8 高八度　10 高八度的三音 */
  const PAT = [
    { id: 'block', zh: '柱式', en: 'Block', beats: 4, s: [[0, '1 5', .8], [2, '5 8', .5]] },
    { id: 'arp', zh: '分解', en: 'Broken', beats: 4, s: [[0, '1', .8], [.5, '5', .5], [1, '8', .55], [1.5, '10', .55], [2, '8', .6], [2.5, '5', .45], [3, '8', .5], [3.5, '5', .45]] },
    { id: 'ballad', zh: '抒情', en: 'Ballad', beats: 4, s: [[0, '1', .85], [1.5, '5', .5], [2, '8', .65], [3.5, '5', .5]] },
    { id: 'waltz', zh: '華爾滋', en: 'Waltz', beats: 3, s: [[0, '1', .85], [1, '5 8', .45], [2, '5 8', .45]] },
    { id: 'bossa', zh: 'Bossa', en: 'Bossa Nova', beats: 4, s: [[0, '1', .8], [1.5, '5', .6], [2, '5', .7], [3.5, '1', .6]] }
  ];
  function left(c, step) {
    const find = (...d) => { const x = c.type.all.find(k => d.includes(k)); return x ? DEG[x][0] : null; };
    const fifth = find('5', '♭5', '♯5') ?? 7, third = find('3', '♭3', '4', '2', '11') ?? 12, r = c.lh;
    return step.split(' ').map(k => k === '1' ? r : k === '5' ? r + fifth : k === '8' ? r + 12 : r + 12 + third > 59 ? r + 12 : r + 12 + third);
  }

  /* 華語歌常見的和弦進行。數字是音階的第幾級 */
  const PROG = [
    { id: '4536', d: [4, 5, 3, 6], zh: '抒情副歌' }, { id: '1564', d: [1, 5, 6, 4], zh: '四個和弦走天下' }, { id: 'canon', n: '卡農', d: [1, 5, 6, 3, 4, 1, 4, 5], zh: '一路往下走' },
    { id: '6415', d: [6, 4, 1, 5], zh: '從暗處開始' }, { id: '1645', d: [1, 6, 4, 5], zh: '老情歌' }, { id: '251', d: [2, 5, 1, 1], zh: '爵士的回家路' }
  ].map(p => ({ ...p, n: p.n || p.d.slice(0, p.id.length).join('–') }));
  const LEVEL = [null, { 1: 'maj', 2: 'm', 3: 'm', 4: 'maj', 5: 'maj', 6: 'm' }, { 1: 'maj7', 2: 'm7', 3: 'm7', 4: 'maj7', 5: '7', 6: 'm7' }, { 1: 'maj9', 2: 'm9', 3: 'm7', 4: 'maj9', 5: '11', 6: 'm9' }];
  const STEP = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' };
  const inKey = (key, d, lvl) => chord(spell(ROOT_M[key], STEP[d]), LEVEL[lvl][d]);

  /* 旋律。[音高, 拍數]。都是流傳很久的曲子 */
  const TUNES = [
    { id: 'star', zh: '小星星', from: '法國民謠，十八世紀', b: '60 60 67 67|69 69 67:2|65 65 64 64|62 62 60:2|67 67 65 65|64 64 62:2|67 67 65 65|64 64 62:2|60 60 67 67|69 69 67:2|65 65 64 64|62 62 60:2' },
    { id: 'joy', zh: '快樂頌', from: '貝多芬，1824', b: '64 64 65 67|67 65 64 62|60 60 62 64|64:1.5 62:.5 62:2|64 64 65 67|67 65 64 62|60 60 62 64|62:1.5 60:.5 60:2' },
    { id: 'moli', zh: '茉莉花', from: '江南民歌，清代', b: '64 64:.5 67:.5 69:.5 72:.5 72:.5 69:.5|67 67:.5 69:.5 67:2|64 64:.5 67:.5 69:.5 72:.5 72:.5 69:.5|67 67:.5 69:.5 67:2|67 67 67 64:.5 67:.5|69 69 67:2|64 62:.5 64:.5 67 64:.5 62:.5|60 60:.5 62:.5 60:2' }
  ].map(t => ({ ...t, bars: t.b.split('|').map(b => b.split(' ').map(n => { const [m, d] = n.split(':'); return [+m, +(d || 1)]; })) }));
  /* 旋律音放在這個三和弦上，會變成什麼 */
  function colour(c, pc) {
    const i = (pc - c.pc + 12) % 12, minor = c.type.id === 'm';
    if (c.pcs.includes(pc)) return { ok: true };
    const s = (minor ? { 2: 'm9', 5: 'm11', 9: 'm6', 10: 'm7' } : { 2: 'add9', 9: '6', 10: '7', 11: 'maj7' })[i];
    return c.type.id === 'dim' ? { bad: true } : s ? { ok: true, sym: s } : { bad: true };
  }
  return { DEG, T, TYPE, GROUPS, ROOT_M, chord, voicings, nearest, travel, left, PAT, PROG, inKey, TUNES, colour, same, spell };
})();
if (typeof module !== 'undefined') module.exports = Theory;
