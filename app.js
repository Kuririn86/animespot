(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const buzz = n => { try { const u = navigator.userActivation; if (navigator.vibrate && (!u || u.hasBeenActive)) navigator.vibrate(n); } catch (e) {} };

// 语言菜单：点外面或按 Esc 收起
const lang = $('.lang');
document.addEventListener('click', e => { if (lang.open && !lang.contains(e.target)) lang.open = false; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && lang.open) { lang.open = false; $('summary', lang).focus(); } });
if (!$('#data')) return;
const D = JSON.parse($('#data').textContent);
document.addEventListener('dragstart', e => { if (!e.target.closest || !e.target.closest('a')) e.preventDefault(); }); // 不让浏览器把图片拖走
const src = id => `${D.p}img/stamps/${id}.webp`;

/* 首屏：拖动画面，和真实的海岸对齐 */
(() => {
  const hero = $('#hero'), card = $('.card', hero), cue = $('.cue span', hero), again = $('.again', hero);
  const hint = cue.textContent; let x = 0, y = 0, start = null, far = 1, touched = false;
  const set = (k, v) => hero.style.setProperty(k, v);
  const put = (nx, ny) => {
    x = nx; y = ny; const near = clamp(1 - Math.hypot(x, y) / far, 0, 1);
    set('--x', x + 'px'); set('--y', y + 'px'); set('--r', -7 * (1 - near) + 'deg'); set('--near', near);
  };
  const away = () => { // 手机上往左上放，别压住下面的提示，也别碰到标题
    const W = hero.clientWidth; if (W > 820) return put(-W * .36, 26);
    const room = card.offsetTop - $('h1', hero).nextElementSibling.getBoundingClientRect().bottom + hero.getBoundingClientRect().top - 34;
    put(-W * .18, -clamp(room, 0, 58));
  };
  const layout = () => {
    const W = hero.clientWidth, H = hero.clientHeight, tall = H > W * 1.15, s = Math.max(W / 1620, H * (tall ? .74 : 1) / 1080), fx = tall ? .668 : .705, iw = 1620 * s, ih = 1080 * s;
    const cw = Math.min(iw * (tall ? .25 : .29), W * .62), ch = Math.min(cw * 1.22, H * .5);
    const ix = clamp(W * (W > 820 ? .7 : .58) - iw * fx, W - iw, 0), iy = H - ih;
    const hx = ix + iw * fx - cw / 2, hy = Math.min(iy + ih * .35, H - ch - 112);
    for (const [k, v] of Object.entries({ '--ix': ix, '--iy': iy, '--iw': iw, '--ih': ih, '--cw': cw, '--ch': ch, '--hx': hx, '--hy': hy,
      '--ct': hy, '--cl': hx, '--cr': W - hx - cw, '--cb': H - hy - ch })) set(k, v + 'px');
    hero.classList.toggle('tall', tall); far = W > 820 ? W * .36 : W * .3;
    if (!hero.classList.contains('done')) away();
  };
  const match = () => {
    card.classList.add('home'); put(0, 0); buzz(12);
    hero.classList.add('done'); setTimeout(() => buzz(28), calm ? 0 : 660);
    setTimeout(() => { cue.textContent = cue.dataset.cue; again.hidden = false; }, calm ? 0 : 900);
  };
  card.addEventListener('pointerdown', e => {
    touched = true; card.classList.remove('home', 'nudge'); card.classList.add('held');
    card.setPointerCapture(e.pointerId); start = [e.clientX - x, e.clientY - y];
  });
  card.addEventListener('pointermove', e => { if (start) put(e.clientX - start[0], e.clientY - start[1]); });
  const drop = e => {
    if (!start) return; if (e.type === 'pointerup') put(e.clientX - start[0], e.clientY - start[1]);
    start = null; card.classList.remove('held');
    if (Math.hypot(x, y) < Math.max(54, hero.clientWidth * .05)) return match();
    const r = hero.getBoundingClientRect(), hx = card.offsetLeft, hy = card.offsetTop; // 别拖出画面
    card.classList.add('home'); put(clamp(x, 14 - hx, r.width - hx - card.offsetWidth - 14), clamp(y, 90 - hy, r.height - hy - card.offsetHeight - 40));
  };
  card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);
  card.addEventListener('keydown', e => {
    const m = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (m) { e.preventDefault(); touched = true; card.classList.add('home'); put(x + m[0], y + m[1]); if (Math.hypot(x, y) < 34) match(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); match(); }
  });
  again.addEventListener('click', () => { hero.classList.remove('done'); again.hidden = true; cue.textContent = hint; card.classList.add('home'); away(); card.focus({ preventScroll: true }); });
  addEventListener('resize', layout); layout(); hero.classList.add('ready');
  if (!calm) setTimeout(() => { // 轻轻往目标方向探一下，告诉人它能拖
    if (touched) return; const [a, b] = [x, y]; card.classList.add('nudge'); put(a * .8, b * .8);
    setTimeout(() => { if (!touched) put(a, b); }, 520);
  }, 1300);
})();

/* 66 枚邮票：甩动、点开翻面、随机转一枚 */
(() => {
  const reel = $('.reel');
  reel.innerHTML = D.stamps.map(([id, , name, slogan, story], i) =>
    `<button type="button" class="tile" tabindex="-1" data-i="${i}" aria-label="${name}"><span class="flip"><img src="${src(id)}" alt="" loading="lazy" draggable="false" width="400" height="536"><div aria-hidden="true" style="--m:url(${src(id)})"><b>${name}</b><em>${slogan}</em><span>${story}</span><img src="${D.p}img/seal.png" alt="" loading="lazy" width="80" height="80"></div></span></button>`).join('');
  const tiles = $$('.tile', reel); let w = 1, queued = false, raf = 0, drag = null, moved = 0, v = 0, spinning = false;
  const now = () => reel.scrollLeft / w;
  const paint = () => {
    queued = false; const c = now();
    for (let i = Math.max(0, Math.floor(c) - 6); i < Math.min(tiles.length, c + 7); i++) {
      const d = i - c, a = Math.abs(d);
      tiles[i].style.transform = `translate(${-d * w * .1}px,${Math.min(a * a * 9, 150)}px) rotate(${d * 4.6}deg) scale(${1.1 - Math.min(a, 3) * .1})`;
      tiles[i].style.zIndex = 50 - Math.round(a);
      if (a > .6) tiles[i].classList.remove('back');
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const stop = () => { cancelAnimationFrame(raf); spinning = false; };
  const glide = (to, ms) => new Promise(done => {
    stop(); const from = reel.scrollLeft, end = to * w; if (calm) { reel.scrollLeft = end; return done(); }
    const t0 = performance.now(), step = t => { const k = clamp((t - t0) / ms, 0, 1); reel.scrollLeft = from + (end - from) * (1 - Math.pow(1 - k, 4)); k < 1 ? raf = requestAnimationFrame(step) : done(); };
    raf = requestAnimationFrame(step);
  });
  const show = i => $$('.flip div', reel).forEach((d, k) => d.setAttribute('aria-hidden', k !== i));
  const toggle = i => { const on = tiles[i].classList.toggle('back'); show(on ? i : -1); buzz(8); };
  const size = () => { const c = now(); w = tiles[0].offsetWidth; reel.scrollLeft = c * w; paint(); };
  reel.addEventListener('scroll', ask, { passive: true });
  reel.addEventListener('pointerdown', e => { stop(); moved = 0; if (e.pointerType === 'mouse') { drag = [e.clientX, reel.scrollLeft, e.clientX]; v = 0; } });
  addEventListener('pointermove', e => {
    if (!drag) return; moved = Math.max(moved, Math.abs(e.clientX - drag[0])); if (moved > 4) reel.classList.add('held');
    v = v * .6 + (drag[2] - e.clientX) * .4; drag[2] = e.clientX; reel.scrollLeft = drag[1] + drag[0] - e.clientX;
  });
  addEventListener('pointerup', () => { if (!drag) return; drag = null; reel.classList.remove('held'); if (moved > 4) glide(clamp(Math.round(now() + v * 14 / w), 0, tiles.length - 1), 900); });
  let rest; reel.addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(() => { if (!drag && !spinning && Math.abs(now() - Math.round(now())) > .02) glide(Math.round(now()), 380); }, 170); }, { passive: true });
  reel.addEventListener('click', e => { const t = e.target.closest('.tile'); if (!t || moved > 4) return; const i = +t.dataset.i; Math.round(now()) === i ? toggle(i) : glide(i, 560); });
  reel.addEventListener('keydown', e => {
    const i = Math.round(now());
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); glide(clamp(i + (e.key === 'ArrowRight' ? 1 : -1), 0, tiles.length - 1), 380); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i); }
  });
  $('#spin').addEventListener('click', async () => {
    const c = Math.round(now()); let i; do i = Math.floor(Math.random() * tiles.length); while (Math.abs(i - c) < 12);
    tiles.forEach(t => t.classList.remove('back')); tiles.slice(Math.max(0, i - 4), i + 5).forEach(t => $('img', t).loading = 'eager');
    const go = glide(i, 2300); spinning = true; await go; spinning = false; toggle(i);
  });
  addEventListener('resize', size); size(); reel.scrollLeft = D.stamps.findIndex(s => s[0] === 'kamakura') * w; paint();
})();

/* 点亮 47 个都道府县 */
(() => {
  const cv = $('.board canvas'), g = cv.getContext('2d'), pile = $('.pile'), where = $('.where'), out = $('#lit'), all = $('#all'), word = all.textContent;
  const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const W = 1200, H = 698; let ids, tiles = [], base, lit = new Map(), order = [], running = false, last = 0, waves = 0;
  const px = img => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H); };
  const from = (data, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(data, 0, 0); return c; };
  const draw = t => {
    g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0); let busy = false;
    for (const [id, t0] of lit) {
      const b = tiles[id], k = calm ? 1 : clamp((t - t0) / 620, 0, 1); if (k <= 0) { busy = true; continue; } if (k < 1) busy = true;
      const s = 1 + Math.sin(k * Math.PI) * .2 * (1 - k * .4), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      g.save(); g.globalAlpha = Math.min(1, k * 2.4); g.shadowColor = 'rgba(255,196,92,.85)'; g.shadowBlur = 12 + (1 - k) * 46;
      g.translate(cx, cy); g.scale(s, s); g.drawImage(b.c, -b.w / 2, -b.h / 2); g.restore();
    }
    running = busy; if (busy) requestAnimationFrame(draw);
  };
  const kick = () => { if (!running) { running = true; requestAnimationFrame(draw); } };
  const count = () => { out.textContent = lit.size; all.textContent = lit.size === 47 ? all.dataset.reset : word; };
  const tell = id => {
    const list = D.stamps.filter(s => s[1] === id), s = list[Math.floor(Math.random() * list.length)];
    const im = new Image(); im.alt = ''; im.src = src(s[0]); im.style.setProperty('--a', (Math.random() * 22 - 11).toFixed(1) + 'deg'); pile.append(im);
    while (pile.children.length > 5) pile.firstChild.remove();
    $('b', where).textContent = D.prefs[id - 1]; $('span', where).textContent = s[2];
  };
  const light = id => { if (!id || lit.has(id)) return; lit.set(id, performance.now()); order.push(id); buzz(8); tell(id); count(); kick(); };
  const at = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W | 0, y = (e.clientY - r.top) / r.height * H | 0; return x < 0 || y < 0 || x >= W || y >= H ? 0 : ids[(y * W + x) * 4]; };
  Promise.all([load(D.p + 'img/japan.webp'), load(D.p + 'img/japan-id.png')]).then(([art, map]) => {
    const a = px(art), m = px(map); ids = m.data; const dim = new ImageData(W, H);
    tiles = Array.from({ length: 48 }, () => ({ x: W, y: H, r: 0, b: 0 }));
    for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const lum = (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 765, id = ids[i];
      dim.data[i] = 206; dim.data[i + 1] = 218; dim.data[i + 2] = 246; dim.data[i + 3] = a.data[i + 3] * (.1 + (1 - lum) * .62);
      if (id && id < 48) { const t = tiles[id]; t.x = Math.min(t.x, x); t.y = Math.min(t.y, y); t.r = Math.max(t.r, x); t.b = Math.max(t.b, y); }
    }
    base = from(dim, W, H);
    tiles.forEach((t, id) => {
      if (!id) return; t.w = t.r - t.x + 1; t.h = t.b - t.y + 1; const d = new ImageData(t.w, t.h);
      for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
        const s = ((y + t.y) * W + x + t.x) * 4, o = (y * t.w + x) * 4; if (ids[s] !== id) continue;
        const l = (a.data[s] + a.data[s + 1] + a.data[s + 2]) / 765, f = y / t.h;
        d.data[o] = 30 + l * (222 - f * 14); d.data[o + 1] = 20 + l * (192 - f * 34); d.data[o + 2] = 12 + l * (128 - f * 40); d.data[o + 3] = 255;
      }
      t.c = from(d, t.w, t.h);
    });
    draw(0);
    let prev = null; // 划得快时，两点之间补齐，不漏格
    const sweep = e => {
      const a = prev || e, n = Math.ceil(Math.hypot(e.clientX - a.clientX, e.clientY - a.clientY) / 7) || 1;
      for (let i = 1; i <= n; i++) light(at({ clientX: a.clientX + (e.clientX - a.clientX) * i / n, clientY: a.clientY + (e.clientY - a.clientY) * i / n }));
      prev = { clientX: e.clientX, clientY: e.clientY };
    };
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) sweep(e); });
    cv.addEventListener('pointerdown', e => { prev = null; sweep(e); });
    for (const k of ['pointerleave', 'pointerup', 'pointercancel']) cv.addEventListener(k, () => { prev = null; });
    new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); [14, 13, 26].forEach((id, i) => setTimeout(() => light(id), calm ? 0 : 350 + i * 420)); } }, { threshold: .5 }).observe(cv);
  });
  all.addEventListener('click', () => {
    if (!base) return; const run = ++waves;
    if (lit.size === 47) { lit.clear(); order = []; pile.innerHTML = ''; $('b', where).textContent = $('span', where).textContent = ''; count(); return kick(); }
    let n = 0; for (let id = 1; id < 48; id++) if (!lit.has(id)) setTimeout(() => { if (run === waves) light(id); }, calm ? 0 : n++ * 55);
  });
})();

/* 三种画风：从点的位置铺开 */
(() => {
  const sec = $('#themes'), shots = $$('[data-shot]', sec), btns = $$('.seg button', sec); let z = 1;
  shots[0].style.visibility = 'visible';
  btns.forEach((b, i) => b.addEventListener('click', () => {
    if (sec.dataset.theme === b.dataset.theme) return; sec.dataset.theme = b.dataset.theme; buzz(8);
    btns.forEach(o => o.setAttribute('aria-pressed', o === b)); const im = shots[i]; im.style.visibility = 'visible'; im.style.zIndex = ++z;
    if (!calm && im.animate) im.animate([{ clipPath: 'circle(0% at 70% 9%)' }, { clipPath: 'circle(150% at 70% 9%)' }], { duration: 950, easing: 'cubic-bezier(.6,0,.2,1)' });
  }));
  $('.phone', sec).addEventListener('click', () => btns[(btns.findIndex(b => b.dataset.theme === sec.dataset.theme) + 1) % 3].click());
})();

/* 海报：光标划过哪里，哪里就盖上红色，数字跟着走 */
(() => {
  const s = $('.sheet'), img = $('img', s), cv = $('canvas', s), g = cv.getContext('2d'), W = 720, H = 1080, lit = new Map();
  const had = [1, 13, 14, 17, 19, 20, 21, 22, 26, 27, 28, 29, 33, 37], tiles = {}; let ids, running = false, prev = null; // 海报上本来就红的
  const fx = .526, fy = .525, ox = 44.5, oy = 235.5, map = new Image(), ready = i => i.decode ? i.decode() : new Promise(r => i.onload = r);
  const count = () => { const n = lit.size; $('#p1').textContent = `${14 + n} / 47`; $('#p2').textContent = 19 + n; $('#p3').textContent = 18 + n; $('#p4').textContent = '+' + (12 + n); };
  const draw = t => {
    g.clearRect(0, 0, W, H); let busy = false;
    for (const [id, t0] of lit) {
      const b = tiles[id], k = calm ? 1 : clamp((t - t0) / 460, 0, 1), z = 1 + (1 - k) ** 2 * .5; if (k < 1) busy = true;
      g.save(); g.globalAlpha = Math.min(1, k * 3); g.shadowColor = 'rgba(200,50,35,.4)'; g.shadowBlur = 5 + (1 - k) * 22;
      g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(z, z); g.drawImage(b.c, -b.w / 2, -b.h / 2); g.restore();
    }
    running = busy; if (busy) requestAnimationFrame(draw);
  };
  const light = id => { if (!tiles[id] || lit.has(id)) return; lit.set(id, performance.now()); buzz(8); count(); if (!running) { running = true; requestAnimationFrame(draw); } };
  const at = (x, y) => { const a = Math.round((x - ox) / fx), b = Math.round((y - oy) / fy); return a < 0 || b < 0 || a > 1199 || b > 697 ? 0 : ids[(b * 1200 + a) * 4]; };
  map.src = D.p + 'img/japan-id.png';
  Promise.all([ready(img), ready(map)]).then(() => {
    const px = (i, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    ids = px(map, 1200, 698); const art = px(img, W, H), box = {};
    for (let y = 230; y < 610; y++) for (let x = 40; x < 680; x++) { const id = at(x, y); if (!id || id > 47 || had.includes(id)) continue; const b = box[id] ||= [x, y, x, y]; b[0] = Math.min(b[0], x); b[2] = Math.max(b[2], x); b[3] = y; }
    for (const id in box) {
      const [x0, y0, x1, y1] = box[id], w = x1 - x0 + 1, h = y1 - y0 + 1, d = new ImageData(w, h), c = document.createElement('canvas'); c.width = w; c.height = h;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const X = x + x0, Y = y + y0, me = +id, o = (y * w + x) * 4, q = (Y * W + X) * 4; if (at(X, Y) !== me) continue;
        const rim = [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => at(X + a, Y + b) !== me); // 边框不留白线，只把字翻白
        const k = rim ? 0 : clamp((235 - (art[q] + art[q + 1] + art[q + 2]) / 3) / 170, 0, 1);
        d.data[o] = 200 + 55 * k; d.data[o + 1] = 61 + 190 * k; d.data[o + 2] = 46 + 200 * k; d.data[o + 3] = 255;
      }
      c.getContext('2d').putImageData(d, 0, 0); tiles[id] = { x: x0, y: y0, w, h, c };
    }
    const sweep = e => { // offsetX 不受倾斜影响
      const x = e.offsetX / cv.offsetWidth * W, y = e.offsetY / cv.offsetHeight * H, [a, b] = prev || [x, y], n = Math.ceil(Math.hypot(x - a, y - b) / 6) || 1;
      for (let i = 1; i <= n; i++) light(at(a + (x - a) * i / n, b + (y - b) * i / n)); prev = [x, y];
    };
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) sweep(e); });
    cv.addEventListener('pointerdown', e => { prev = null; sweep(e); });
    for (const k of ['pointerleave', 'pointerup', 'pointercancel']) cv.addEventListener(k, () => { prev = null; });
  });
  if (calm) return;
  s.addEventListener('pointermove', e => { // 平时摆正，光标在上面才微微跟着动
    const r = s.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
    s.style.setProperty('--ry', (x - .5) * 8 + 'deg'); s.style.setProperty('--rx', (.5 - y) * 6 + 'deg'); s.style.setProperty('--gx', x * 100 + '%'); s.style.setProperty('--gy', y * 100 + '%');
  });
  s.addEventListener('pointerleave', () => ['--rx', '--ry', '--gx', '--gy'].forEach(k => s.style.removeProperty(k)));
})();

/* 滑一下，正好停在下一屏的正中 */
(() => {
  if (calm || matchMedia('(hover: none) and (pointer: coarse)').matches) return; // 手机、平板用系统自带的吸附
  const parts = $$('main>section'), end = () => document.documentElement.scrollHeight - innerHeight;
  const stops = () => {
    const vh = innerHeight, list = [];
    parts.forEach((s, i) => {
      const top = s.offsetTop, over = s.offsetHeight - vh, tail = i === parts.length - 1;
      if (tail && over < vh * .3) return list.push(top); // 后面接着页脚，不必单独再停
      if (over <= vh * .12) return list.push(top + over / 2);
      const n = Math.ceil(over / (vh * .85)); for (let k = 0; k <= n; k++) list.push(top + over * k / n); // 比屏幕高的，分几步看完
    });
    list.push(end()); return list.map(v => clamp(Math.round(v), 0, end()));
  };
  let raf = 0, moving = false, seen = 0, size = 0, sum = 0, spent = false, rest = null;
  const halt = () => { cancelAnimationFrame(raf); moving = false; };
  const go = to => {
    halt(); const from = scrollY, gap = to - from, ms = clamp(Math.abs(gap) * .95, 420, 860), t0 = performance.now(); moving = true; rest = null;
    const step = t => {
      const k = clamp((t - t0) / ms, 0, 1), e = k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2;
      scrollTo({ top: from + gap * e, behavior: 'instant' });
      if (k < 1) raf = requestAnimationFrame(step); else { moving = false; rest = stops().indexOf(to); }
    };
    raf = requestAnimationFrame(step);
  };
  const turn = dir => { const y = scrollY, list = stops(), to = dir > 0 ? list.find(v => v > y + 8) : list.filter(v => v < y - 8).pop(); if (to !== undefined) go(to); };
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // 缩放、横拨邮票照常
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode ? 30 : 1), a = Math.abs(d), now = performance.now(), quiet = now - seen > 130;
    // 触控板松手后还有惯性：力度一路变小的不算新的一滑
    const fresh = quiet || (!moving && (a > size * 1.35 + 5 || (a >= 80 && a === size)));
    seen = now; size = a; if (moving) { spent = true; return; }
    if (fresh) { spent = false; sum = 0; } if (spent) return;
    sum += d; if (Math.abs(sum) >= 8) { spent = true; turn(sum); }
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.target.closest('button,a,summary,.reel')) return;
    const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]; if (!dir) return;
    e.preventDefault(); if (!moving) turn(dir);
  });
  addEventListener('pointerdown', halt);
  addEventListener('scroll', () => { if (!moving) rest = null; }, { passive: true });
  let t; addEventListener('resize', () => { const at = rest; clearTimeout(t); t = setTimeout(() => { if (at !== null && at >= 0) { const v = stops()[at]; if (v !== undefined) go(v); } }, 160); });
})();
})();
