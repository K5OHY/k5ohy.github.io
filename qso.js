/* The Morse code in the home page picture: a short contact (QSO) between Tim, K5OHY, and a made-up station.
   One clock drives it all: the key, the dots and dashes crossing the sky, the words under the headline and the sound.
   To change what they say, edit QSO below. T is Tim, D is the distant station. "=" is the Morse break sign and "*" is SK (end of contact). */
(() => {
  const QSO = [
    ['T', 'CQ CQ POTA DE K5OHY K5OHY K'],
    ['D', 'K5OHY DE W1QRO K'],   // suffixes QRA to QUZ are never issued in the US, so this can't be anyone's call. QRO means "high power".
    ['T', 'W1QRO DE K5OHY GE UR 599 599 = NAME TIM = QTH BIG SPRING TX US-2989 = HW? K'],
    ['D', 'R R FB TIM UR 579 = ANT LOG PERIODIC = WHAT IS UR ANT? K'],
    ['T', 'R = 44 FT PORTABLE DOUBLET UP 30 FT = 17 FT WHIPS ES LADDER LINE = ON THE BLUFF K'],
    ['D', 'WOW BIG SIG FROM BIG SPRING = HW IS THE VIEW? K'],
    ['T', 'SUNSET ES WINDMILLS = SAT ON A CACTUS = GOT THE POINT HI HI K'],
    ['D', 'HI HI = TNX QSO 73 TIM DE W1QRO * E E'],
    ['T', '73 ES GUD DX DE K5OHY * E E'],
  ];
  const EGGS = { cactus: 'OUCH', tent: 'ZZZ ZZZ QRX COFFEE', tower: 'WHAT HATH GOD WROUGHT' };
  const CODE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
    N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
    0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
    '?': '..--..', '=': '-...-', '-': '-....-', '*': '...-.-' };
  const UNIT = 0.06;    // seconds for one dot: 20 words a minute
  const SPEED = 6.5 / UNIT;   // how fast the signal crosses the picture, so that one dot is 6.5 units long

  const $ = id => document.getElementById(id);
  const arc = $('arc'), arm = $('arm'), lamp = $('lamp'), who = $('qso-who'), text = $('qso-text'), listen = $('qso-listen'), pause = $('qso-pause');
  if (!arc || !listen) return;
  const length = arc.getTotalLength(), travel = length / SPEED;

  // Turn the words into key-down times
  function key(from, words, start) {
    const downs = [], letters = [];
    let t = start;
    for (const c of words) {
      if (c === ' ') { letters.push([t, ' ']); t += 4 * UNIT; continue; }   // 3 already passed after the letter: 7 in all
      for (const e of CODE[c]) { const d = (e === '-' ? 3 : 1) * UNIT; downs.push([t, t + d]); t += d + UNIT; }
      t += 2 * UNIT;
      letters.push([t - 3 * UNIT, c === '*' ? 'SK' : c]);
    }
    return { from, start, end: t, downs, letters };
  }
  function build(lines) {
    let t = 0.8;
    return lines.map(([from, words]) => { const o = key(from, words, t); t = o.end + travel + 0.7; return o; });
  }
  let show = build(QSO), now = 0, last = 0, running = true, sound = null, booked = 0;

  function play(lines) { show = build(lines); now = 0; booked = 0; quiet(); }

  // The dots and dashes on their way. The first one sent is always in front.
  function drawSky() {
    const on = [];
    for (const o of show) {
      if (now < o.start || now > o.end + travel) continue;
      for (const [a, b] of o.downs) {
        const head = Math.min((now - a) * SPEED, length), tail = Math.max((now - b) * SPEED + 4.5, 0);
        if (head <= 0 || tail >= length) continue;
        const l = Math.max(head - tail, 0.1);
        on.push(o.from === 'T' ? [tail, l] : [length - head, l]);
      }
      arc.setAttribute('stroke', o.from === 'T' ? '#ffe3b8' : '#9fe0cf');
    }
    on.sort((a, b) => a[0] - b[0]);
    let at = 0; const dash = [0];
    for (const [s, l] of on) { dash.push(Math.max(s - at, 0).toFixed(1), l.toFixed(1)); at = s + l; }
    dash.push(length * 2);
    arc.setAttribute('stroke-dasharray', dash.join(' '));
  }
  let shown = '';
  function draw() {
    drawSky();
    const o = show.findLast(o => now >= o.start) || show[0];
    const down = o.downs.some(([a, b]) => now >= a && now < b);
    arm.setAttribute('transform', o.from === 'T' && down ? 'translate(0 2.5)' : '');
    lamp.setAttribute('fill', down ? '#ffe3b8' : '#e8834a');
    const said = o.letters.filter(([t]) => now >= t).map(([, c]) => c).join('');
    if (said + o.from !== shown) {
      shown = said + o.from;
      who.textContent = o.from === 'T' ? 'K5OHY' : 'W1QRO';
      who.style.color = o.from === 'T' ? '#f2a978' : '#9fe0cf';
      text.textContent = said;
      text.parentNode.scrollTop = 1e5;   // keep the newest words in view
    }
  }

  // Sound: book each tone a moment ahead on the audio clock
  function quiet() { if (sound) { sound.gain.gain.cancelScheduledValues(0); sound.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.005); } }
  function book() {
    const { ctx, gain, tone } = sound, until = now + 0.25;
    for (const o of show) for (const [a, b] of o.downs) {
      if (a < Math.max(booked, now) || a >= until) continue;
      const at = ctx.currentTime + a - now, off = at + b - a, level = o.from === 'T' ? 0.13 : 0.07;
      tone.frequency.setValueAtTime(o.from === 'T' ? 600 : 680, at);
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(level, at + 0.005);
      gain.gain.setValueAtTime(level, off - 0.005); gain.gain.linearRampToValueAtTime(0, off);
    }
    booked = until;
  }
  function step(ms) {
    const dt = Math.min((ms - last) / 1000, 0.1); last = ms;
    if (running && !document.hidden) {
      now += dt;
      if (now > show.at(-1).end + travel + 2.5) play(QSO);
      draw();
      if (sound && sound.on) book();
    }
    requestAnimationFrame(step);
  }

  function setRunning(on) {
    running = on; pause.textContent = on ? 'Pause' : 'Play'; booked = 0;
    if (!on) { quiet(); if (sound) setSound(false); }
  }
  function setSound(on) {
    if (on && !sound) {
      const ctx = new (window.AudioContext || window.webkitAudioContext)(), gain = ctx.createGain(), tone = ctx.createOscillator();
      gain.gain.value = 0; tone.connect(gain).connect(ctx.destination); tone.start();
      sound = { ctx, gain, tone };
    }
    sound.on = on; booked = 0;
    if (on) sound.ctx.resume(); else quiet();
    listen.setAttribute('aria-pressed', on);
    listen.textContent = on ? 'Sound off' : 'Listen';
  }
  listen.onclick = () => {
    const on = !(sound && sound.on);
    if (on) { setRunning(true); play(QSO); }   // start from the CQ, so that nobody joins in the middle
    setSound(on);
  };
  pause.onclick = () => setRunning(!running);
  document.addEventListener('visibilitychange', () => { booked = 0; if (document.hidden) quiet(); });
  for (const [id, words] of Object.entries(EGGS)) for (const el of document.querySelectorAll('.egg-' + id))
    el.addEventListener('click', () => { setRunning(true); play([[id === 'tower' ? 'D' : 'T', words]]); });

  $('qso').hidden = false;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { setRunning(false); now = show[0].end; draw(); }
  requestAnimationFrame(ms => { last = ms; step(ms); });
  window.qso = { seek: t => { now = t; booked = 0; draw(); }, stop: () => setRunning(false), get show() { return show; } };   // for checking
})();
