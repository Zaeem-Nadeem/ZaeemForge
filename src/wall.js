// The pin wall. One canvas that stays put while pages change underneath it.
// <body data-wall="scroll"> follows the page's sections. data-wall="<scene name>" holds one scene.
import { V_QUAD, F_HEIGHT, F_LIGHT, V_PIN, F_PIN, look } from './shaders.js';
import { SCENES, between, ease } from './scenes.js';

const FOV = 0.62;
const AIR = [0.955, 0.957, 0.962];
const FX = 64, FY = 40; // the sheet of springs that hands press into
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sceneIndex = (name) => Math.max(0, SCENES.findIndex((s) => s.name === name));

const cv = document.getElementById('wall');
const gl = cv?.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
const giveUp = () => document.documentElement.classList.add('no-wall');

const loadImage = (src) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = no;
  i.src = src;
});

function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'The wall did not link');
  const u = {};
  for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) {
    const { name } = gl.getActiveUniform(p, i);
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

function texture(filter, fill) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  fill();
  return t;
}
const upload = (image) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

function numbers(prog, values) {
  gl.useProgram(prog.p);
  for (const name in values) {
    const at = prog.u[name], v = values[name];
    if (!at) continue;
    if (v.length === 16) gl.uniformMatrix4fv(at, false, v);
    else if (v.length === 4) gl.uniform4fv(at, v);
    else if (v.length === 3) gl.uniform3fv(at, v);
    else if (v.length === 2) gl.uniform2fv(at, v);
    else gl.uniform1f(at, v);
  }
}
function images(prog, textures) {
  gl.useProgram(prog.p);
  Object.entries(textures).forEach(([name, t], i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(prog.u[name], i);
  });
  gl.activeTexture(gl.TEXTURE0);
}

async function start() {
  const [maps, tone] = await Promise.all([loadImage(cv.dataset.maps), loadImage(cv.dataset.tone)]);
  try { await document.fonts.load('800 40px "Host Grotesk Variable"'); } catch { /* the fallback font will do */ }

  const heights = program(V_QUAD, F_HEIGHT), lights = program(V_QUAD, F_LIGHT), pins = program(V_PIN, F_PIN);
  const tMaps = texture(gl.LINEAR, () => upload(maps));
  const tTone = texture(gl.LINEAR, () => upload(tone));

  // Words are drawn on a small canvas and read by the height shader.
  const wordCanvas = Object.assign(document.createElement('canvas'), { width: 512, height: 256 });
  const ink = wordCanvas.getContext('2d');
  const tWord = texture(gl.LINEAR, () => upload(wordCanvas));
  let written = '';
  function write(word) {
    written = word;
    ink.fillStyle = '#000';
    ink.fillRect(0, 0, 512, 256);
    ink.fillStyle = '#fff';
    ink.textAlign = 'center';
    let size = 236;
    do {
      size -= 4;
      ink.font = `800 ${size}px "Host Grotesk Variable", Arial, sans-serif`;
    } while (size > 30 && ink.measureText(word).width > 488);
    const m = ink.measureText(word);
    ink.fillText(word, 256, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    gl.bindTexture(gl.TEXTURE_2D, tWord);
    upload(wordCanvas);
  }

  const push = new Float32Array(FX * FY), speed = new Float32Array(FX * FY);
  const tField = texture(gl.LINEAR, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FX, FY, 0, gl.RED, gl.FLOAT, push));

  // On a slow graphics card give up sharpness first, and only then use fewer pins.
  const LEVELS = [[1, 1], [0.8, 1], [0.66, 1], [0.66, 0.86], [0.6, 0.74]]; // [sharpness, pins]
  let level = 0;
  try { level = Math.min(LEVELS.length - 1, +sessionStorage.getItem('wall') || 0); } catch { /* storage is off */ }
  let W, H, pin, NX, NY, dist, tHigh, tLight, tBounce, fHigh, fLight;
  function size() {
    W = innerWidth;
    H = innerHeight;
    const [sharp, many] = LEVELS[level];
    pin = (W < 760 ? W / 86 : Math.max(6.4, W / 206)) / many;
    const full = Math.min(devicePixelRatio || 1, 2, Math.sqrt((W < 760 ? 1.5e6 : 3.4e6) / (W * H)));
    const dpr = Math.max(Math.min(1, full), full * sharp);
    cv.width = W * dpr;
    cv.height = H * dpr;
    dist = H / pin / 2 / Math.tan(FOV / 2);
    const nx = (((W / pin) * 1.28) >> 1) * 2, ny = (((H / pin) * 1.28) >> 1) * 2;
    if (nx === NX && ny === NY) return;
    NX = nx;
    NY = ny;
    for (const t of [tHigh, tLight, tBounce]) if (t) gl.deleteTexture(t);
    const target = () => texture(gl.NEAREST, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NX, NY, 0, gl.RGBA, gl.UNSIGNED_BYTE, null));
    tHigh = target();
    tLight = target();
    tBounce = target();
    fHigh ||= gl.createFramebuffer();
    fLight ||= gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fHigh);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tHigh, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fLight);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tLight, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tBounce, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }

  // Which page are we on, and what should the wall do there?
  let sections = [], sheet = null, scrolls = false, P = 0, trip = null, zoom = 1, zoomTo = 1, settled = false;
  let say = 1, sayTo = 1, next = null, after = null;
  const where = () => {
    let p = 0;
    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i].offsetTop, b = sections[i + 1].offsetTop;
      if (scrollY >= a) p = i + Math.min(1, (scrollY - a) / (b - a));
    }
    return p;
  };
  function spell(word) {
    word = (word || 'HELLO').toUpperCase();
    if (word === written && next === null) return;
    next = word;
    sayTo = 0;
  }
  function arrive() {
    const { wall = 'scroll', word } = document.body.dataset;
    const from = trip ? trip.b : Math.round(P);
    scrolls = wall === 'scroll';
    sections = scrolls ? [...document.querySelectorAll('main > section')] : [];
    sheet = document.querySelector('.sheet');
    const to = scrolls ? Math.round(where()) : sceneIndex(wall);
    P = scrolls && !settled ? where() : to;
    zoomTo = scrolls ? 1 : SCENES[to].near;
    if (!settled) zoom = zoomTo;
    trip = settled && from !== to && !still ? { a: from, b: to, t0: performance.now() } : null;
    const text = (word || 'HELLO').toUpperCase();
    after = null;
    if (settled && SCENES[from].name === 'word') {
      if (trip) after = text; // let the old word sink first
      else spell(text);
    } else { write(text); next = null; sayTo = 1; }
    settled = true;

    const box = document.getElementById('word');
    box?.addEventListener('input', () => spell(box.value.trim()));
    document.getElementById('say')?.addEventListener('submit', (e) => { e.preventDefault(); box.blur(); });
    for (const el of document.querySelectorAll('[data-spell]')) {
      const on = () => spell(el.dataset.spell), off = () => spell(word);
      el.addEventListener('pointerenter', on);
      el.addEventListener('focusin', on);
      el.addEventListener('pointerleave', off);
      el.addEventListener('focusout', off);
    }
  }

  let px = 0.5, py = 0.5, sx = 0.5, sy = 0.5, hand = null, press = 0;
  const move = (e) => {
    px = e.clientX / W;
    py = e.clientY / H;
    hand = { x: px, y: py };
    press = 1;
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  addEventListener('touchmove', (e) => move(e.touches[0]), { passive: true });
  document.addEventListener('pointerleave', () => { hand = null; });

  let cam = { yaw: 0, pitch: 0, eye: [0, 0, 1] };
  // From a point on the screen to a place on the wall.
  function hit() {
    const t = Math.tan(FOV / 2), { yaw: a, pitch: b, eye: e } = cam;
    const z = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    const r = [Math.cos(a), 0, -Math.sin(a)];
    const u = [z[1] * r[2], z[2] * r[0] - z[0] * r[2], -z[1] * r[0]];
    const x = ((hand.x * 2 - 1) * t * W) / H, y = (1 - hand.y * 2) * t;
    const d = [0, 1, 2].map((i) => -z[i] + r[i] * x + u[i] * y), k = (6 - e[2]) / d[2];
    return [e[0] + d[0] * k, e[1] + d[1] * k];
  }
  function springs(dt) {
    if (hand && press > 0.02) {
      const kx = FX / NX, ky = FY / NY, [hx, hy] = hit(), R = W < 760 ? 7 : 9;
      const cx = (hx / NX + 0.5) * FX, cy = (hy / NY + 0.5) * FY;
      for (let y = 0; y < FY; y++) for (let x = 0; x < FX; x++) {
        const a = (x + 0.5 - cx) / kx, b = (y + 0.5 - cy) / ky, g = Math.exp(-(a * a + b * b) / (R * R));
        if (g > 0.01) speed[y * FX + x] += (-9 * g - push[y * FX + x] * g) * dt * 70 * press;
      }
      press *= Math.exp(-dt * (W < 760 ? 5 : 2.2));
    }
    for (let y = 0; y < FY; y++) for (let x = 0; x < FX; x++) {
      const i = y * FX + x, c = push[i];
      const around = (x ? push[i - 1] : 0) + (x < FX - 1 ? push[i + 1] : 0) + (y ? push[i - FX] : 0) + (y < FY - 1 ? push[i + FX] : 0) - 4 * c;
      speed[i] += (around * 150 - c * 34) * dt;
    }
    const drag = Math.exp(-dt * 3.4);
    for (let i = 0; i < push.length; i++) {
      speed[i] *= drag;
      push[i] = Math.max(-10, Math.min(9, push[i] + speed[i] * dt));
    }
    gl.bindTexture(gl.TEXTURE_2D, tField);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FX, FY, gl.RED, gl.FLOAT, push);
  }

  let clock = 2.4, last = performance.now(), before = last, spent = 0, late = 0, frames = 0, warm = false;
  const born = last;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const paused = document.documentElement.classList.contains('paused');
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (sheet && sheet.getBoundingClientRect().top <= 0) return; // nothing of the wall is showing
    if (!still && !paused) clock += dt;

    // Judge speed over 60 frames at a time, and ignore long gaps: those are the tab, not the card.
    const gap = now - before;
    before = now;
    if (gap < 100) { spent += gap; if (gap > 24) late++; frames++; }
    if (frames === 60) {
      if (warm && level < LEVELS.length - 1 && (late > 24 || spent / 60 > 23)) {
        level++;
        size();
        try { sessionStorage.setItem('wall', level); } catch { /* fine */ }
      }
      warm = true; // the first second is spent compiling shaders
      frames = late = spent = 0;
    }

    let s;
    if (trip) {
      const f = (now - trip.t0) / 1500;
      s = between(trip.a, trip.b, f, W, H, pin);
      if (f >= 1) { trip = null; if (after) { write(after); after = next = null; sayTo = 1; } }
    } else {
      if (scrolls) {
        const to = where();
        P = still ? to : P + (to - P) * (1 - Math.exp(-dt * 7));
        if (Math.abs(to - P) < 0.0004) P = to;
      }
      const i = Math.min(Math.floor(P), SCENES.length - 1);
      s = between(i, Math.min(i + 1, SCENES.length - 1), P - i, W, H, pin);
    }
    zoom += (zoomTo - zoom) * (still ? 1 : 1 - Math.exp(-dt * 2.6));
    sx += (px - sx) * (1 - Math.exp(-dt * 3));
    sy += (py - sy) * (1 - Math.exp(-dt * 3));
    if (next !== null && say < 0.03) { write(next); next = null; sayTo = 1; }
    say += (sayTo - say) * (still ? 1 : 1 - Math.exp(-dt * (sayTo ? 6 : 16)));
    if (!still) springs(dt);

    const grow = still ? 1 : ease((now - born - 250) / 2300);
    const sway = still || paused ? 0 : Math.sin(clock * 0.42) * 0.025;
    const lean = still ? 0 : 1;
    const yaw = s.yaw + (sx - 0.5) * 0.26 * lean + sway, pitch = s.pitch - (sy - 0.5) * 0.18 * lean, far = dist * zoom;
    const eye = [Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far];
    const grid = [NX, NY];
    cam = { yaw, pitch, eye };

    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, NX, NY);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fHigh);
    images(heights, { maps: tMaps, field: tField, words: tWord, tone: tTone });
    numbers(heights, {
      grid, time: clock, wake: still ? 0 : 1, amp: s.amp, rectA: s.rectA, rectB: s.rectB, say, fold: [s.fold, 0],
      // On the first visit the wall starts flat and the scene grows out of it.
      ...(grow < 1 && s.mixT === 0 ? { kind: [0, s.kind[0]], mixT: grow, rectB: s.rectA } : { kind: s.kind, mixT: s.mixT }),
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fLight);
    images(lights, { high: tHigh });
    numbers(lights, { grid, sun: [-0.62, 0.66, 0.62] });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(...AIR.map((x) => x ** 0.95), 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    images(pins, { high: tHigh, light: tLight, bounce: tBounce });
    numbers(pins, {
      grid, cam: look(yaw, pitch, far, FOV, W / H), eye, air: AIR, cap: [1, 1, 1], px: (pin * cv.width) / W,
      P1: [0.07, 0.17, 0.92], P2: [1, 0.24, 0.05], P3: [1, 0.72, 0.03], P4: [0, 0.48, 0.36],
    });
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, NX * NY);
  }

  gl.bindVertexArray(gl.createVertexArray());
  size();
  arrive();
  addEventListener('resize', size);
  document.addEventListener('astro:page-load', arrive);
  cv.addEventListener('webglcontextlost', giveUp);
  requestAnimationFrame(frame);
}

if (gl) start().catch((e) => { console.error(e); giveUp(); });
else giveUp();
