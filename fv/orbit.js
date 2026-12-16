(() => {
"use strict";

function createScene({w, h, cx, cy, clearance}) {
  const portrait = w <= h;
  const rx = w * (portrait ? .486 : .438);
  const ry = h * (portrait ? .296 : .227);
  const slope = h * (portrait ? .126 : .17);
  const scale = Math.min(w / 880, h / 630, 1.4);
  const haze = light('94,154,238', false);
  const pearl = light('222,236,255', true);
  const dust = light('141,191,255', true);
  const field = surface(canvas.width, canvas.height);
  field.scale(canvas.width / w, canvas.height / h);

  for (let i = 0; i < 78; i++) {
    const a = i * tau / 78;
    const x = cx + rx * Math.cos(a);
    const y = cy + ry * Math.sin(a) - slope * Math.cos(a);
    const intensity = .5 + .5 * Math.sin(2 * a);
    for (const [r, alpha] of [[105 * scale, .019 + .034 * intensity], [49 * scale, .046 * intensity]]) {
      field.globalAlpha = alpha;
      field.drawImage(haze, x - r, y - r, r * 2, r * 2);
    }
  }

  for (let i = 0; i < Math.min(15000, w * h / 75); i++) {
    const a = random() * tau;
    const radius = 1 + (random() - .5) * (random() + .08);
    const x = i % 3 ? cx + rx * Math.cos(a) * radius : random() * w;
    const y = i % 3 ? cy + (ry * Math.sin(a) - slope * Math.cos(a)) * radius : random() * h;
    const size = .35 + Math.pow(random(), 6) * 1.15;
    field.globalAlpha = clamp(clearance(x, y) * (.1 + random() * .52) * size);
    field.fillStyle = i % 2 ? '#bbd5ff' : '#92b7e7';
    field.beginPath();
    field.arc(x, y, size * .5, 0, tau);
    field.fill();
  }

  const motes = Array.from({length:Math.round(720 + 680 * scale)}, () => {
    const spread = Math.pow(random(), 2) * .23;
    return {
      phase:random() * tau, speed:.073 + random() * .033,
      dx:(random() - .5) * spread, dy:(random() - .5) * spread,
      radius:.9 + Math.pow(random(), 5) * 5, pulse:random() * 3, tint:random()
    };
  });

  function glow(sprite, x, y, r, alpha) {
    if (alpha < .005) return;
    ctx.globalAlpha = clamp(alpha);
    ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  }

  return t => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(field.canvas, 0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const tilt = slope + Math.sin(t * .12) * h * .009;
    const depth = ry + Math.sin(t * .19) * h * .005;
    const point = (a, r = 1, drift = 0) => [
      cx + rx * r * Math.cos(a),
      cy + (depth * Math.sin(a) - (tilt + drift) * Math.cos(a)) * r
    ];

    for (const [r, drift, opacity, line] of [
      [1.033, .021, .19, .65], [.967, -.032, .24, .55], [1, 0, .94, .94]
    ]) {
      const sheen = ctx.createLinearGradient(0, h * .27, w, h * .71);
      for (const [offset, alpha] of [[0,.12],[.18,.91],[.37,.43],[.6,.07],[.84,.79],[1,.18]]) {
        sheen.addColorStop(offset, 'rgba(209,229,255,' + alpha + ')');
      }
      ctx.strokeStyle = sheen;
      for (const side of [0, 1]) {
        ctx.globalAlpha = opacity * (side ? .54 : 1);
        ctx.lineWidth = line * (side ? .74 : 1);
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          ctx.lineTo(...point(Math.PI * (i / 180 + side), r, drift * h));
        }
        ctx.stroke();
      }
    }
    for (const m of motes) {
      const a = m.phase - t * m.speed;
      const [x, y] = point(a);
      const px = x + m.dx * rx, py = y + m.dy * ry;
      const near = .74 + .26 * Math.sin(a);
      const pulse = .53 + .43 * Math.sin(m.phase * 51 + t * m.pulse);
      const size = m.radius * near * (.66 + .41 * scale);
      glow(m.tint < .3 ? dust : pearl, px, py, size, clearance(px, py) * pulse * near);
    }

    for (const [phase, rate, power] of [[2.47,.159,1],[5.91,.138,.84],[.39,.127,.55],[4.05,.116,.44]]) {
      const a = phase - t * rate;
      const distance = .79 + .21 * Math.sin(a);
      const [x, y] = point(a);
      const strength = power * distance * smooth(clearance(x, y) * 6);
      for (let j = 1; j <= 52; j++) {
        const tail = point(a + .011 * j);
        const fade = power * distance * (1 - j / 53) ** 2 * smooth(clearance(...tail) * 6);
        ctx.lineWidth = .45 + fade * 1.35;
        ctx.strokeStyle = '#e2efff';
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.moveTo(...point(a + .011 * (j - 1)));
        ctx.lineTo(...tail);
        ctx.stroke();
        glow(dust, ...tail, 19 * scale, fade * .19);
      }
      const size = (.63 + .37 * scale) * (power + .19) * distance;
      glow(haze, x, y, 74 * size, strength * .42);
      glow(pearl, x, y, 32 * size, strength);
      glow(pearl, x, y, 13 * size, clamp(strength * 3));
      ctx.globalAlpha = clamp(strength * 3);
      ctx.beginPath();
      ctx.arc(x, y, size * 2.5, 0, tau);
      ctx.fillStyle = 'white';
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };
}

const hero = document.querySelector('.hero');
const canvas = hero.querySelector('canvas');
const mark = hero.querySelector('.mark');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
let seed;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function surface(width, height) {
  const buffer = document.createElement('canvas');
  buffer.width = Math.round(width);
  buffer.height = Math.round(height);
  return buffer.getContext('2d');
}

function light(rgb, core) {
  const brush = surface(96, 96);
  const gradient = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
  const stops = core ? [[0,1],[.08,1],[.16,.64],[.29,.22],[.55,.07],[1,0]]
                     : [[0,1],[.22,.77],[.55,.27],[.8,.055],[1,0]];
  for (const [r, a] of stops) gradient.addColorStop(r, 'rgba(' + rgb + ',' + a + ')');
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, 96, 96);
  return brush.canvas;
}

let visible = true;
let ctx, render, frame, last, elapsed = 0;
function animate(now) {
  if (now - last >= 1000 / 30 - 1) {
    elapsed += Math.min(.1, (now - last) / 1000);
    last = now;
    render(elapsed);
  }
  frame = requestAnimationFrame(animate);
}
function update() {
  cancelAnimationFrame(frame);
  if (!render || !visible || document.hidden) return;
  render(reduced.matches ? 6 : elapsed);
  if (!reduced.matches) {
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }
}
function resize() {
  if (!ctx || ctx.isContextLost?.()) return;
  const w = hero.clientWidth, h = hero.clientHeight;
  if (!w || !h) return;
  const limit = hero.classList.contains('curtain') ? 1700000 : 2400000;
  const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(limit / (w * h)));
  if (render && canvas.width === Math.round(w * ratio) && canvas.height === Math.round(h * ratio) &&
      ctx.getTransform().a === ratio) return;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);
  const box = mark.getBoundingClientRect();
  const cx = w / 2, cy = box.y - hero.getBoundingClientRect().top + box.height / 2;

  function clearance(x, y) {
    const dx = Math.abs(x - cx) - box.width / 2;
    const dy = Math.abs(y - cy) - box.height / 2;
    return smooth((Math.max(dx, dy) - 12) / Math.min(w * .1, h * .09)) *
      smooth((y / h - .09) * 9);
  }
  seed = 1957;
  render = createScene({w, h, cx, cy, clearance});
  update();
  hero.classList.add('painted');
}
function fallback() {
  cancelAnimationFrame(frame);
  render = null;
  hero.classList.remove('painted');
  mark.style.removeProperty('opacity');
}
try {
  ctx = canvas.getContext('2d');
  if (ctx) {
    canvas.addEventListener('contextlost', fallback);
    canvas.addEventListener('contextrestored', resize);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pagehide', () => cancelAnimationFrame(frame));
    window.addEventListener('pageshow', update);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
    new ResizeObserver(() => {
      try { resize(); } catch { fallback(); }
    }).observe(hero);
    resize();
  }
} catch { fallback(); }

})();
