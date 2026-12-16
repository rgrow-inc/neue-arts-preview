(() => {
"use strict";


function createScene({w, h, cx, cy, clearance}) {
  const portrait = w < h;
  const scale = Math.min(1.4, Math.max(.64, w / 1100));
  const glow = light('255,207,147', false);
  const fleck = light('255,229,189', true);
  const shade = light('3,12,27', false);
  const box = mark.getBoundingClientRect();
  const stage = surface(Math.min(canvas.width, 1800), Math.min(canvas.height, 1600));
  const square = x => x * x;
  const gaussian = x => Math.exp(-square(x));
  const noise = Array.from({length:1024}, () => random());
  const grain = (x) => {
    const i = Math.floor(x);
    const fraction = smooth(x - i);
    return noise[i & 1023] * (1 - fraction) + noise[(i + 1) & 1023] * fraction;
  };

  const W = stage.canvas.width, H = stage.canvas.height;
  const pixels = stage.createImageData(W, H);
  for (let ix = 0; ix < W; ix++) {
    const u = ix / W;
    const x = u - .5;
    const folds = .43 * grain(u * 32) + .36 * grain(u * 57) + .21 * grain(u * 78);
    const falloff = gaussian(x / .36);
    for (let iy = 0; iy < H; iy++) {
      const y = iy / H;
      const floor = smooth((y - .73) / .05);
      const depth = gaussian((y - .61) / .44);
      const fabric = (.18 + folds * folds) * (1 - floor) * depth;
      const blue = (.22 + .7 * falloff) * depth + fabric * .52;
      const grainLight = grain(y * H * .8 + u * 5) - .5;
      const pool = gaussian((y - .81) / .039) * gaussian(x / .325);
      const reflection = gaussian(x / (.12 + Math.abs(y - .81) * 1.8)) * gaussian((y - .8) / .128);
      const gold = (pool * 52 + reflection * 27) * floor * (1 + grainLight * .26);
      const shade = 1 - .86 * smooth((y - .82) / .17);
      const dither = (random() - .5) * (3 + floor);
      const idx = (iy * W + ix) * 4;
      pixels.data[idx] = 3 + 12 * blue * shade + gold + dither;
      pixels.data[idx + 1] = 8 + 22 * blue * shade + gold * .8 + dither;
      pixels.data[idx + 2] = 19 + 38 * blue * shade + gold * .53 + dither;
      pixels.data[idx + 3] = 255;
    }
  }
  stage.putImageData(pixels, 0, 0);

  function beam(seed, color, softness) {
    const rays = surface(840, 740);
    const map = rays.createImageData(840, 740);
    for (let j = 0; j < 740; j++) {
      const y = j / 740;
      const transmission = (.42 + .58 * gaussian((y - .14) / .39)) *
        (.18 + .82 * smooth(y / .21)) * (1 - smooth((y - .60) / .23));
      for (let i = 0; i < 840; i++) {
        const x = (i / 420 - 1) / (.19 + y);
        const theta = x + seed;
        const strands = grain(theta * 9) * .46 + grain(theta * 25) * .27 +
          grain(theta * 87) * .18 + grain(theta * 181) * .09;
        const streak = gaussian(x / softness) * (.19 + 1.38 * strands * strands);
        const halo = .26 * gaussian(x / .71);
        const offset = (j * 840 + i) * 4;
        map.data[offset] = color[0];
        map.data[offset + 1] = color[1];
        map.data[offset + 2] = color[2];
        map.data[offset + 3] = 255 * (halo + streak) * transmission;
      }
    }
    rays.putImageData(map, 0, 0);
    return rays.canvas;
  }
  const left = beam(18, [255,218,168], .32);
  const right = beam(8, [251,211,164], .29);
  const fill = beam(1, [158,193,255], .52);
  const dust = Array.from({length:Math.round(w * h / 1450) + 190}, () => ({
    x:random(), y:random(), phase:random() * tau, rise:.004 + .016 * random(),
    size:.55 + 5.4 * random() ** 5, near:random(), speed:.38 + 1.42 * random()
  }));
  function pool(x, y, rx, ry, power) {
    ctx.globalAlpha = power;
    ctx.drawImage(glow, (x - rx) * w, (y - ry) * h, 2 * rx * w, 2 * ry * h);
  }
  function shine(texture, rig, angle, width, intensity) {
    ctx.save();
    ctx.transform(1, 0, angle * w / h, 1, rig * w, 0);
    ctx.globalAlpha = intensity;
    ctx.drawImage(texture, -width * w, 0, width * w * 2, h);
    ctx.restore();
  }
  return t => {
    const open = smooth(t / 4.6);
    const drift = Math.sin(t * .55) * .023 + Math.sin(t * .29) * .014;
    const rig = .42 - open * (portrait ? .36 : .293);
    const angle = .105 + open * (portrait ? .33 : .255);
    const swell = Math.sin(t * .69);
    const brightness = .46 + open * .46;
    mark.style.opacity = .48 + .52 * smooth((t + .15) / 3.1);
    ctx.drawImage(stage.canvas, 0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    shine(fill, rig - .07, angle * .51 - drift, .48, .32);
    shine(fill, 1.08 - rig, -angle * .54 + drift, .48, .25);
    shine(left, rig, angle + drift, .56, brightness * (.75 + .08 * swell));
    shine(right, 1 - rig, -angle + .026 * Math.cos(t * .52), .56, brightness * (.6 - .11 * swell));
    shine(right, rig + .05, angle * .67 + .03 * Math.sin(t * .36), .22, brightness * .4);
    shine(left, .945 - rig, -angle * .68 - drift, .28, brightness * .34);
    pool(rig + angle * .24, .21, .23, .29, brightness * .16);
    pool(1 - rig - angle * .23, .24, .23, .31, brightness * .13);
    pool(.5 + drift, .808, .29 + .08 * open, .038, brightness * (.41 + .08 * swell));
    pool(.48 - drift, .80, .38, .17, .12 + .07 * open);
    pool(.5 + drift, .805, .18, .008, .12);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .92 - .19 * open;
    const radiusX = box.width * 1.33, radiusY = box.height * 1.14;
    ctx.drawImage(shade, cx - radiusX, cy - radiusY, radiusX * 2, radiusY * 2);
    ctx.globalCompositeOperation = 'lighter';

    for (const m of dust) {
      const v = 1 - ((m.y + t * m.rise) % 1);
      const u = m.x + .021 * Math.sin(t * m.speed * .44 + m.phase);
      const x = u * w, y = v * h;
      const path = rig + angle * v;
      const power = gaussian((Math.min(u, 1 - u) - path) / (.082 + v * .13));
      const pulse = .65 + .35 * Math.sin(t * m.speed + m.phase);
      const alpha = pulse * (.16 + power) * clearance(x, y) * (1 - smooth((v - .73) / .09));
      if (alpha < .02) continue;
      const r = m.size * scale;
      ctx.globalAlpha = clamp(alpha);
      ctx.drawImage(m.near > .92 ? glow : fleck, x - r, y - r, 2 * r, 2 * r);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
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
