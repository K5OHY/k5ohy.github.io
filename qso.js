/* The Morse code in the home page picture: a short contact (QSO) between Tim, K5OHY, and a made-up station.
   One clock drives it all: the key, the dots and dashes crossing the sky, the words under the headline and the sound.
   To change what they say, edit QSO below. T is Tim, D is the distant station. "=" is sent as BT (a pause between thoughts) and "*" as SK (end of contact).
   After the code comes plain English, one piece for each part between the "=" signs. */
(() => {
  const QSO = [
    ['T', 'CQ POTA DE K5OHY K', "Calling anyone from a park. This is K5OHY."],
    ['D', 'W1QRO', "This is W1QRO."],   // suffixes QRA to QUZ are never issued in the US, so this can't be anyone's call. QRO means "high power".
    ['T', 'W1QRO GA SAM UR 5NN BK', "Good afternoon, Sam. You're loud and clear. Back to you."],   // Sam, as in Morse
    ['D', 'R GA TIM FB SIG UR 5NN PLUS = QTH BOSTON MA = ANT HR IS LOG PERIODIC UP 70 FT = KEY IS A 1938 MCELROY = WHAT ANT TODAY? BK',   // Ted McElroy, the champion telegrapher, made his keys in Boston
      "Good afternoon, Tim. Great signal, very loud and clear.", "I'm in Boston, Massachusetts.", "My antenna is a log periodic, 70 feet up.", "My key is a 1938 McElroy.", "What antenna are you using today? Back to you."],
    ['T', 'R R FB ON BUG SOUNDS GREAT SAM = MY KEY IS N0SA M5 = USING MY WHIP DOUBLET UP 28 FT ES 75 W = IM ON EDGE OF 200 FT BLUFF SO IT HELPS MY TAKEOFF BK',
      "Got it. Nice work on the bug, it sounds great, Sam.", "My key is an N0SA M5.", "I'm using my whip doublet, 28 feet up, and 75 watts.", "I'm on the edge of a 200 ft bluff, which helps my takeoff. Over."],
    ['D', 'R FB FB TIM = WHAT DO THEY CALL THE BLUFF? BK', "Got it. Excellent, Tim.", "What do they call the bluff? Back to you."],
    ['T', 'R SCENIC MOUNTAIN = 200 FT IS A MOUNTAIN HERE HI HI BK', "Scenic Mountain.", "200 feet is a mountain here, ha ha! Back to you."],
    ['D', 'R HI HI FB TIM = GUD LUCK ES CU AGN SOON 73 K', "Ha ha! Excellent, Tim.", "Good luck, and see you again soon. Best regards."],
    ['T', 'R TNX 73 ES CUL DE K5OHY E E', "Thanks, best regards, and see you later. From K5OHY. Dit dit!"],
    ['D', 'E E', "Dit dit!"],
  ];
  const EGGS = { cactus: 'OUCH', tower: 'WHAT HATH GOD WROUGHT' };
  const CODE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
    N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
    0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
    '?': '..--..', '.': '.-.-.-', '=': '-...-', '-': '-....-', '*': '...-.-' };
  const UNIT = 0.048;   // seconds for one dot: 25 words a minute
  const SPEED = 6.5 / UNIT;   // how fast the signal crosses the picture, so that one dot is 6.5 units long

  const TURN = 0.6;     // seconds between one of them stopping and the other starting

  const $ = id => document.getElementById(id);
  const arc = $('arc'), arm = $('arm'), lamp = $('lamp'), who = $('qso-who'), text = $('qso-text'), listen = $('qso-listen'), pause = $('qso-pause'), english = $('qso-english'), plain = $('qso-plain');
  if (!arc || !listen) return;
  const phone = matchMedia('(max-width:720px)'), wide = arc.getAttribute('d');   // on a phone the tower stands closer, so the signal takes a shorter hop
  let length, travel;
  const hop = () => {
    for (const line of document.querySelectorAll('.arc')) line.setAttribute('d', phone.matches ? 'M1000 168C1034 122 1078 170 1062 396' : wide);
    length = arc.getTotalLength(); travel = length / SPEED;
  };
  hop(); phone.addEventListener('change', hop);

  // Turn the words into key-down times. Tim's keyer is even. Sam is on a bug: the spring makes quick, perfectly even dits,
  // but every dah and every space is made by hand, so the dahs run long and no two are quite alike.
  function key(from, words, start) {
    const downs = [], letters = [], bug = from === 'D';
    let t = start, seed = words.length;
    const hand = () => (seed = seed * 16807 % 2147483647) / 2147483647;   // the same swing every time
    for (const [n, c] of [...words].entries()) {
      if (c === ' ') { letters.push([t, ' ']); t += 4 * UNIT; continue; }   // 3 already passed after the letter: 7 in all
      const code = CODE[c];
      const roger = bug && c === 'R' && (words[n - 1] || ' ') === ' ' && (words[n + 1] || ' ') === ' ';   // a bug man's roger: di-daaaaah-dit
      for (let i = 0; i < code.length; i++) {
        const dah = code[i] === '-', held = dah && i === code.length - 1 ? 0.8 : 0;   // a bug operator leans on the last dah
        const d = (!bug ? (dah ? 3 : 1) : roger && dah ? 11 : dah ? 3.3 + hand() + held : 0.85) * UNIT;
        downs.push([t, t + d]);
        t += d + (!bug ? 1 : dah ? 0.9 + 0.4 * hand() : 0.85) * UNIT;
      }
      t += (bug ? 1.7 + 0.8 * hand() : 2) * UNIT;
      letters.push([t - 3 * UNIT, c === '*' ? 'SK' : c === '=' ? 'BT' : c]);
    }
    return { from, start, end: t, downs, letters };
  }
  function build(lines) {
    let t = 0.8;
    return lines.map(([from, words, ...plain]) => { const o = key(from, words, t); o.plain = plain; t = o.end + TURN; return o; });
  }
  let show = build(QSO), now = 0, last = 0, running = true, sound = null, booked = 0;

  function play(lines) { show = build(lines); now = 0; booked = 0; quiet(); }

  // The dots and dashes on their way. The first one sent is always in front.
  // Each station has its own line, since an answer can set off while the last words are still on their way.
  const back = arc.cloneNode(); back.removeAttribute('id'); back.setAttribute('stroke', '#9fe0cf'); arc.after(back);
  function drawSky() {
    for (const [from, line] of [['T', arc], ['D', back]]) {
      const on = [];
      for (const o of show) {
        if (o.from !== from || now < o.start || now > o.end + travel) continue;
        for (const [a, b] of o.downs) {
          const head = Math.min((now - a) * SPEED, length), tail = Math.max((now - b) * SPEED + 4.5, 0);
          if (head <= 0 || tail >= length) continue;
          const l = Math.max(head - tail, 0.1);
          on.push(from === 'T' ? [tail, l] : [length - head, l]);
        }
      }
      on.sort((a, b) => a[0] - b[0]);
      let at = 0; const dash = [0];
      for (const [s, l] of on) { dash.push(Math.max(s - at, 0).toFixed(1), l.toFixed(1)); at = s + l; }
      dash.push(length * 2);
      line.setAttribute('stroke-dasharray', dash.join(' '));
    }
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
      plain.textContent = o.plain[said.split('BT ').length - 1] || '';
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
  english.onclick = () => {
    const on = $('qso').classList.toggle('en'); english.setAttribute('aria-pressed', on);
    text.parentNode.scrollTop = 1e5;
  };
  pause.onclick = () => setRunning(!running);
  document.addEventListener('visibilitychange', () => { booked = 0; if (document.hidden) quiet(); });
  for (const [id, words] of Object.entries(EGGS)) for (const el of document.querySelectorAll('.egg-' + id))
    el.addEventListener('click', () => { setRunning(true); play([[id === 'tower' ? 'D' : 'T', words]]); });

  // Click the sun: today's solar numbers from NOAA, which Tim also sends in Morse
  const NOAA = 'https://services.swpc.noaa.gov/', sun = $('sun'), panel = $('solar'), out = $('solar-out');
  const get = (path, as) => fetch(NOAA + path, { signal: AbortSignal.timeout(10000) }).then(r => { if (!r.ok) throw Error(r.status); return r[as](); });
  async function solar() {
    panel.hidden = false; out.textContent = 'Asking NOAA...'; $('solar-close').focus();
    const [days, kps] = await Promise.allSettled([get('text/daily-solar-indices.txt', 'text'), get('products/noaa-planetary-k-index.json', 'json')]);
    // each daily row: year, month, day, solar flux, sunspot number; -999 and the like mean "not measured"
    const rows = days.value ? days.value.split('\n').map(l => l.trim().split(/\s+/)).filter(l => /^\d{4}$/.test(l[0]) && +l[3] > 0 && +l[4] >= 0) : [];
    const day = rows.at(-1), kpRow = kps.value?.at(-1), kp = kpRow ? +kpRow.Kp : NaN;
    if (!day && isNaN(kp)) { out.textContent = "NOAA's numbers didn't load. Try again in a minute."; return; }
    const flux = day ? +day[3] : NaN, spots = day ? +day[4] : NaN, tiles = [], said = [];
    const add = (name, code, v) => { if (!isNaN(v)) { tiles.push(`<div><b>${v}</b>${name}</div>`); said.push([`${code} ${v}`, `${name}: ${v}.`]); } };
    add('Sunspots', 'SSN', spots); add('Solar flux', 'SFI', flux); add('Kp index', 'KP', isNaN(kp) ? NaN : kp.toFixed(1));
    const bands = isNaN(flux) ? '' : flux < 90 ? 'Low flux: 20 and 17 m are good bets by day, and 40 m at night. The higher bands may be tough today, but check live WSPR reports for openings.'
      : flux < 130 ? 'Fair flux: 20 and 17 m are good bets by day, and 15 m is worth a listen. Check live WSPR reports for openings higher up.'
      : 'High flux: 10, 12 and 15 m are worth a try by day. Check live WSPR reports to see what is open.';
    const field = isNaN(kp) ? '' : kp < 4 ? 'The magnetic field is calm.' : kp < 5 ? 'The magnetic field is unsettled.' : 'There is a geomagnetic storm, so expect rough paths near the poles.';
    // NOAA gives the start of each 3 hour Kp period, in UTC
    const from = new Date(kpRow ? String(kpRow.time_tag).replace(' ', 'T').replace(/Z?$/, 'Z') : NaN), hour = d => d.toLocaleTimeString([], { hour: 'numeric' });
    const when = isNaN(from) ? '' : `. Kp for ${from.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${hour(from)} to ${hour(new Date(+from + 108e5))} your time`;
    out.innerHTML = `<div class="nums">${tiles.join('')}</div><p>${bands} ${field}</p><p>Solar Cycle 25 is past its peak and winding down.</p><small>NOAA${day ? `, sunspots and flux for ${new Date(Date.UTC(day[0], day[1] - 1, day[2])).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}` : ''}${when}.</small>`;
    setRunning(true); play([['T', said.map(x => x[0]).join(' = '), ...said.map(x => x[1])]]);
  }
  sun.addEventListener('click', solar);
  sun.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); solar(); } });
  const shut = () => { panel.hidden = true; sun.focus({ preventScroll: true }); };
  $('solar-close').onclick = shut;
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });

  $('qso').hidden = false;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { setRunning(false); now = show[0].end; draw(); }
  requestAnimationFrame(ms => { last = ms; step(ms); });
  window.qso = { seek: t => { now = t; booked = 0; draw(); }, stop: () => setRunning(false), get show() { return show; } };   // for checking
})();
