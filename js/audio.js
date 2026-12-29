/* audio.js　鋼琴的聲音
   取樣在 samples.js。每個音找最近的取樣，再用播放速度調到正確音高。
   聲音分組（rh 右手、lh 左手、mel 旋律），換和弦時可以只放掉其中一組，像換踏板。 */
const Audio2 = (() => {
  const AC = window.AudioContext || window.webkitAudioContext, buf = {}, live = [];
  let ac, out, wet, ready;
  function boot() {
    if (ac) return ready;
    ac = new AC({ latencyHint: 'interactive' });
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; out.connect(ac.destination);
    /* 房間的殘響：一段越來越小聲的噪音 */
    const n = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += .35 * ((Math.random() * 2 - 1) - y); d[i] = y * (1 - i / n) ** 3; } }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .22; wet.connect(cv).connect(out);
    ready = Promise.all(Object.entries(window.SAMPLES || {}).map(([m, b64]) => {
      const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      return new Promise(r => ac.decodeAudioData(a.buffer, b => { buf[m] = b; r(); }, r));
    }));
    return ready;
  }
  /* 瀏覽器規定：要有人按過鍵或點過畫面，才可以出聲 */
  const wake = () => { boot(); if (ac.state !== 'running') ac.resume().catch(() => {}); };
  const now = () => ac ? ac.currentTime : 0;
  function play(m, when = 0, vel = .7, group = 'rh') {
    if (!ac) boot();
    const keys = Object.keys(buf); if (!keys.length) { ready.then(() => keys.length || play(m, 0, vel, group)); return; }
    const near = keys.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a), t = Math.max(when, ac.currentTime);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = buf[near]; s.playbackRate.value = 2 ** ((m - near) / 12);
    f.type = 'lowpass'; f.frequency.value = 900 + 7000 * vel * vel; g.gain.value = vel * vel * 1.5;
    s.connect(f).connect(g); g.connect(out); g.connect(wet); s.start(t);
    const o = { s, g, group, t }; live.push(o); s.onended = () => live.splice(live.indexOf(o), 1);
  }
  function damp(group, when = 0, fade = .28) {
    if (!ac) return; const t = Math.max(when, ac.currentTime);
    live.filter(o => o.group === group && o.t < t + .001 || o.group === group && !when).forEach(o => { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); try { o.s.stop(Math.max(t, o.t) + fade * 2); } catch (e) {} });
  }
  /* 預備拍的木頭聲 */
  function tick(when, hi) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hi ? 1500 : 1100, when); o.frequency.exponentialRampToValueAtTime(500, when + .04); g.gain.setValueAtTime(.16, when); g.gain.exponentialRampToValueAtTime(.0005, when + .07); o.connect(g).connect(out); o.start(when); o.stop(when + .08); }
  return { boot, wake, now, play, damp, tick, get on() { return !!ac && ac.state === 'running'; } };
})();
