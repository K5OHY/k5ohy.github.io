/* The top bar shared by all of K5OHY's apps. Change a name, an address or the order here and every app follows
   (within about ten minutes, while browsers keep their saved copy). FarField Lab runs on Streamlit and has its
   own copy, in its apps_bar.py. To put the bar on a page, paste these two lines right after <body>, with the app's
   id from the list below:

   <div id="k5ohy-bar" data-app="pota" style="height:40px;background:#0b1412"><a href="https://k5ohy.github.io/" style="color:#ece6d9;font:700 17px/40px system-ui;padding:0 16px">K5OHY</a></div>
   <script async src="https://k5ohy.github.io/bar.js"></script>

   The bar lives in a shadow root, so it and the app's own styles cannot affect each other.
   The script also counts visits. A page that has the script but not the div gets no bar, only the count: the smaller tools do that. */
(() => {
  /* Count the visit at https://k5ohy.goatcounter.com (no cookies). Only the page, its title, the site that sent the visitor and
     the screen size are sent, never what follows ? or #, which can hold a place someone typed in. Antenna Bench counts itself. */
  const LIVE = { 'k5ohy.github.io': '', 'hfta-lab.web.app': '/hf-terrain-lab' }, site = LIVE[location.hostname];
  const host = document.getElementById('k5ohy-bar');
  if (site !== undefined && host?.dataset.app !== 'bench' && !navigator.webdriver) {
    new Image().src = 'https://k5ohy.goatcounter.com/count?' + new URLSearchParams({
      p: site + location.pathname,
      t: document.title,
      r: document.referrer.split(/[?#]/)[0],
      s: [screen.width, screen.height, devicePixelRatio || 1].join(),
      rnd: Math.random().toString(36).slice(2, 8),
    });
  }

  const APPS = [ // id, name, extra words shown when there is room, address
    ['bench', 'Antenna Bench', '', 'https://k5ohy.github.io/antenna-bench/'],
    ['farfield', 'FarField', ' Lab', 'https://farfieldlab.streamlit.app/'],
    ['hfta', 'HF Terrain', ' Lab', 'https://hfta-lab.web.app/'],
    ['pota', 'POTA', ' Terrain', 'https://k5ohy.github.io/pota-terrain/'],
  ];
  if (!host || host.shadowRoot) return;
  const here = host.dataset.app;
  const link = ([id, name, more, url]) =>
    `<a href="${url}"${id === here ? ' aria-current="page"' : ''}>${name}${more && `<span>${more}</span>`}</a>`;
  host.attachShadow({ mode: 'open' }).innerHTML = `<style>
    nav{display:flex;height:40px;box-sizing:border-box;padding:0 max(8px,calc((100vw - 1500px)/2));overflow-x:auto;scrollbar-width:none;
      background:#0b1412;border-bottom:1px solid #2b3f38;font:500 15px/39px Barlow,system-ui,"Segoe UI",sans-serif}
    a{flex:none;padding:0 12px;color:#ece6d9;text-decoration:none;white-space:nowrap}
    a:hover{background:#1b2c27;color:#f2a978}
    a:focus-visible{outline:2px solid #f2a978;outline-offset:-2px}
    a[aria-current]{color:#f2a978;box-shadow:inset 0 -3px #e8834a}
    .home{margin-right:auto;font-weight:700;font-size:17px}
    @media(max-width:600px){span{display:none}nav{padding:0 3px}a{padding:0 5px;font-size:13.5px}.home{font-size:16px}}
    @media(max-width:350px){nav{padding:0}a{padding:0 4px;font-size:12px}.home{font-size:14px}}
    @media print{nav{display:none}}
  </style><nav aria-label="K5OHY apps"><a class="home" href="https://k5ohy.github.io/"${here === 'home' ? ' aria-current="page"' : ''}>K5OHY</a>${APPS.map(link).join('')}</nav>`;
})();
