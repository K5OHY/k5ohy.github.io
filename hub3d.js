/* The 3D printed whip hub on the home page: a see-through model that turns by itself, or by dragging it.
   img/whip-hub.bin is made from the hub's own CAD file. It holds, in 1/100 mm: the hub (points, faces, edges),
   the two brass inserts, and the two wires, where each point also knows how far along the wire it is.
   Until it is loaded, or where WebGL 2 is missing, the still picture stays in place. */
(() => {
  const canvas = document.getElementById('hub3d'); if (!canvas) return;
  const picture = canvas.previousElementSibling, link = canvas.closest('.card').querySelector('.open');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const TURN = 16, PULSE = 14;   // seconds for one turn; how fast the signal runs, in mm a second
  const UNIT = 1.3;              // length of one dot in the wire, in mm

  // K5OHY in dots and dashes, as a row of on and off units
  const morse = ['-.-', '.....', '---', '....', '-.--'].map(c => [...c].map(e => e === '-' ? '111' : '1').join('0')).join('000') + '0000000';

  const VERTEX = `#version 300 es
    in vec4 at; in vec3 n; uniform mat3 turn; uniform vec2 zoom; uniform float fat; out vec3 N; out float along, depth;
    void main() { vec3 p = turn * (at.xyz * .01 + n * fat); N = turn * n; along = at.w * .01; depth = p.z;
      gl_Position = vec4(p.xy * zoom, -p.z * .5, 300. - p.z); }`;
  const FRAGMENT = `#version 300 es
    precision highp float; in vec3 N; in float along, depth; uniform int part; uniform float shift; uniform sampler2D code; out vec4 color;
    void main() {
      float near = clamp(.5 + depth / 90., 0., 1.);
      if (part == 0) { color = vec4(.93, .88, .76, 1.) * mix(.18, .72, near); return; }           // edges
      if (part == 1) { color = vec4(.16, .30, .25, 1.) * .10; return; }                             // plastic
      vec3 m = normalize(N); if (!gl_FrontFacing) m = -m;
      if (part == 2) {                                                                              // brass
        vec3 r = reflect(vec3(0, 0, -1), m); float light = .5 + .5 * r.y;
        float shine = smoothstep(.55, .95, light) * .75 + smoothstep(.1, .0, abs(r.x - .35)) * .35 + .12 + .38 * light;
        color = vec4(mix(vec3(.38, .22, .05), vec3(1., .84, .38), clamp(shine, 0., 1.)), 1.) * mix(.72, 1.08, near); color.a = 1.; return;
      }
      float on = texture(code, vec2((along - shift) / ${(UNIT * morse.length).toFixed(2)}, .5)).r;
      if (part == 3) { color = vec4(mix(vec3(.93, .47, .18) * (.65 + .45 * m.y * .5 + .2), vec3(1., .96, .84), on), 1.); return; }   // wire
      color = vec4(1., .55, .22, 0.) * .07 * pow(abs(m.z), 1.5);                                          // its glow
    }`;

  let gl, parts, uniforms, yaw = -0.5, pitch = 0.2, push = 0, held = null, seen = false, last = 0, shift = 0, asked = false;

  function build(data) {
    gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true }); if (!gl) return false;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.bindAttribLocation(program, 0, 'at'); gl.bindAttribLocation(program, 1, 'n'); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    uniforms = Object.fromEntries(['turn', 'zoom', 'fat', 'part', 'shift'].map(u => [u, gl.getUniformLocation(program, u)]));
    const [hubPoints, hubFaces, hubEdges, brassPoints, brassFaces, wirePoints, wireFaces] = new Uint32Array(data, 0, 7);
    let at = 32; const take = bytes => { const a = new Uint8Array(data, at, bytes); at += bytes + (-bytes & 3); return a; };
    const load = (points, normals, ...lists) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const put = (target, bytes) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, bytes, gl.STATIC_DRAW); };
      put(gl.ARRAY_BUFFER, take(points * 8)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 0, 0);
      if (normals) { put(gl.ARRAY_BUFFER, take(points * 4)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0); }
      const all = lists.map(([count, corners]) => [take(count * corners * 2), count * corners]);
      put(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(all.flatMap(([b]) => [...b])));
      let from = 0; return { vao, lists: all.map(([b, count]) => { const l = { count, from }; from += b.length; return l; }) };
    };
    parts = { hub: load(hubPoints, false, [hubFaces, 3], [hubEdges, 2]), brass: load(brassPoints, true, [brassFaces, 3]), wire: load(wirePoints, true, [wireFaces, 3]) };
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64 * 16, 1, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from({ length: 1024 }, (_, i) => morse[Math.floor(i / 1024 * morse.length)] === '1' ? 255 : 0));
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    gl.enable(gl.DEPTH_TEST);
    return true;
  }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, sharp = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const fit = 300 * Math.min(2 / 104 , 2 / 78 * h / w), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    gl.uniformMatrix3fv(uniforms.turn, false, [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]);
    gl.uniform2f(uniforms.zoom, fit, fit * w / h); gl.uniform1f(uniforms.shift, shift);
    const show = (part, what, list, mode, fat) => { gl.uniform1i(uniforms.part, part); gl.uniform1f(uniforms.fat, fat); gl.bindVertexArray(what.vao); gl.drawElements(mode, what.lists[list].count, gl.UNSIGNED_SHORT, what.lists[list].from); };
    gl.disable(gl.BLEND); show(2, parts.brass, 0, gl.TRIANGLES, 0); show(3, parts.wire, 0, gl.TRIANGLES, 0.1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    show(1, parts.hub, 0, gl.TRIANGLES, 0); show(0, parts.hub, 1, gl.LINES, 0);
    for (const fat of [0.4, 0.8, 1.2, 1.6]) show(4, parts.wire, 0, gl.TRIANGLES, fat);
  }
  function step(ms) {
    if (!seen || document.hidden) { last = 0; return; }
    const dt = last ? Math.min((ms - last) / 1000, 0.1) : 0; last = ms;
    if (!still) { shift += dt * PULSE; if (!held) { yaw += dt * (2 * Math.PI / TURN + push); push *= Math.exp(-dt * 2.5); pitch += (0.2 - pitch) * Math.min(1, dt * 0.8); } }
    draw(); requestAnimationFrame(step);
  }
  const wake = () => { if (parts && seen && !document.hidden && !last) { last = performance.now(); requestAnimationFrame(step); } };

  async function start() {
    asked = true;
    try { if (!build(await (await fetch('img/whip-hub.bin')).arrayBuffer())) return; } catch { return; }
    canvas.hidden = false; picture.style.visibility = 'hidden'; wake();
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !asked) start(); wake(); }, { rootMargin: '300px' }).observe(picture);
  document.addEventListener('visibilitychange', wake);

  // Drag to turn it. A plain click still opens the link, like the rest of the card, and a finger moving up or down scrolls the page.
  canvas.addEventListener('pointerdown', e => { held = { x: e.clientX, y: e.clientY, far: 0, t: e.timeStamp }; push = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y, dt = Math.max(e.timeStamp - held.t, 1) / 1000;
    yaw += dx * 0.01; pitch = Math.max(-0.9, Math.min(1.1, pitch + dy * 0.008)); push = Math.max(-6, Math.min(6, dx * 0.01 / dt));
    held = { x: e.clientX, y: e.clientY, far: held.far + Math.abs(dx) + Math.abs(dy), t: e.timeStamp };
  });
  canvas.addEventListener('pointerup', e => { if (held && held.far < 6) link.click(); if (held && e.timeStamp - held.t > 100) push = 0; held = null; });
  canvas.addEventListener('pointercancel', () => { held = null; push = 0; });
})();
