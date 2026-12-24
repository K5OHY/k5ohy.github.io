/* Holiday dress for the home page. The first theme below whose dates include today (on the visitor's clock) is used, both days included.
   To look at one on any day, add ?theme=christmas to the address, or ?theme=none to see the plain page. It has:
     greeting  what Tim sends on his bug before the usual contact in qso.js
     music     a YouTube video, played quietly while the sound is on. YouTube's rules: the player must be in sight and at least 200 by 200
     hat       drawn on Tim's head (0,0 is between the eyes)
     scene     drawn over the picture (units of the 1440 by 640 scene)
     snow      how many flakes fall */
(() => {
  const bulbs = (() => {   // colored lights along the two whips of the antenna
    const colors = ['#ff5d5d', '#ffd166', '#6fe39a', '#6cc6ff'], out = [];
    const along = (t, a, b, c) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
    for (const side of [-1, 1]) for (let i = 1; i <= 8; i++) {
      const t = i / 8.6, x = along(t, 840, side < 0 ? 796 : 884, side < 0 ? 690 : 990), y = along(t, 261, 194, 180), c = colors[(i + (side > 0)) % 4];
      out.push(`<g class="bulb" style="animation-delay:${-(i * 0.7 % 2.8)}s"><circle cx="${x.toFixed(1)}" cy="${(y + 5).toFixed(1)}" r="7" fill="${c}" opacity=".25"/><circle cx="${x.toFixed(1)}" cy="${(y + 5).toFixed(1)}" r="3" fill="${c}"/></g>`);
    }
    return out.join('');
  })();
  const THEMES = [
    {
      id: 'christmas', from: [12, 1], to: [12, 26],
      greeting: 'MERRY CHRISTMAS ES HAPPY NEW YEAR FROM TIM K5OHY',
      music: { video: 'kUSViUX2fak', title: 'Tim plays The First Noel', volume: 20 },
      snow: 110,
      hat: `<path d="M-22-27C-22-47-11-65 8-66C25-66 36-54 39-37L31-34C28-43 23-47 19-46C21-40 22-33 22-27Z" fill="#c8323a"/>
        <path d="M8-66C25-66 36-54 39-37L31-34C28-43 23-47 19-46C17-53 13-58 5-60Z" fill="#a3242c"/>
        <path d="M-23-29Q0-37 23-29" fill="none" stroke="#f6f4ee" stroke-width="10"/><circle cx="35" cy="-32" r="6.5" fill="#f6f4ee"/>`,
      scene: `<g fill="#f3f6f5"><path d="M664 407L700 401H874L881 411Q876 414 872 409Q866 415 858 409Q846 414 836 408Q822 414 808 408Q792 414 778 408Q760 413 746 408Q730 413 716 408Q700 414 690 409Q676 413 664 407Z"/>
        <path d="M761 366.5Q797 361 833 366.5V369H761Z"/><path d="M704 386.5Q719 383 734 386.5V388H704Z"/><path d="M0 560C140 520 260 540 400 500C500 470 590 424 660 408L664 412C590 432 500 480 400 508C260 548 140 530 0 568Z" opacity=".85"/></g>${bulbs}`,
    },
  ];
  const asked = new URLSearchParams(location.search).get('theme'), now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate();
  const theme = THEMES.find(t => asked ? t.id === asked : day >= t.from[0] * 100 + t.from[1] && day <= t.to[0] * 100 + t.to[1]);
  if (!theme) return;
  window.holiday = theme;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, $ = id => document.getElementById(id);
  document.documentElement.classList.add('theme-' + theme.id);
  $('hat').innerHTML = theme.hat || '';
  $('dress').innerHTML = theme.scene || '';

  // Snow. qso.js calls theme.fall() with the seconds gone by, so Pause stops the snow too.
  const hero = document.querySelector('.hero'), sky = $('snow'), pen = sky.getContext('2d');
  const flakes = Array.from({ length: still ? 0 : theme.snow || 0 }, () => ({ x: Math.random(), y: Math.random(), size: 1 + Math.random() * 2.2, sway: Math.random() * 6.3 }));
  let time = 0;
  theme.fall = dt => {
    if (!flakes.length) return;
    const w = hero.clientWidth, h = hero.clientHeight, sharp = Math.min(devicePixelRatio || 1, 2);
    if (sky.width !== Math.round(w * sharp) || sky.height !== Math.round(h * sharp)) { sky.width = Math.round(w * sharp); sky.height = Math.round(h * sharp); }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0); pen.clearRect(0, 0, w, h); pen.fillStyle = '#fff';
    time += dt;
    for (const f of flakes.slice(0, Math.ceil(flakes.length * Math.min(1, w / 1000)))) {   // fewer on a phone
      f.y += dt * (14 + f.size * 13) / h; if (f.y > 1) { f.y = -0.02; f.x = Math.random(); }
      pen.globalAlpha = 0.35 + f.size * 0.17;
      pen.beginPath(); pen.arc(f.x * w + Math.sin(time * 0.6 + f.sway) * 12, f.y * h, f.size, 0, 7); pen.fill();
    }
  };

  // Music. Nothing comes from YouTube until the visitor presses Listen.
  if (!theme.music) return;
  const box = $('tune'), apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  let player = null, ready = false, wanted = false, shut = false;
  const go = () => { if (!ready) return; if (!wanted) player.pauseVideo(); else if (!apple) player.playVideo(); };
  const gone = () => { shut = true; box.hidden = true; try { player?.destroy(); } catch {} ready = false; };
  $('tune-close').onclick = gone;
  theme.play = on => {
    wanted = on;
    if (shut) return;
    if (!on || player) return go();
    box.hidden = false; $('tune-title').textContent = theme.music.title;
    player = {};   // asked for
    window.onYouTubeIframeAPIReady = () => {
      if (shut) return;
      player = new YT.Player('tune-video', {
        width: 220, height: 200, videoId: theme.music.video, host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0 },
        // iPhones and iPads ignore the volume, so there the visitor starts the music with a tap, or it would drown out the Morse code
        events: { onReady: e => { ready = true; e.target.setVolume(theme.music.volume); go(); }, onError: gone },
      });
    };
    const api = document.createElement('script'); api.src = 'https://www.youtube.com/iframe_api'; api.onerror = gone; document.head.append(api);
  };
})();
