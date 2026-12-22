(() => {
  'use strict';
  const story = document.querySelector('.orbit-story');
  const stage = story || document.querySelector('.union');
  if (!stage) return;
  const header = document.querySelector('.masthead-home');
  const canvas = stage.querySelector('canvas');
  const word = stage.querySelector('.wordmark');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI, tau = 2 * pi;
  const clamp = n => Math.min(1, Math.max(0, n));
  const mix = (a, b, f) => a + (b - a) * f;
  function ease(lo, hi, v) {
    const n = clamp((v - lo) / (hi - lo));
    return n * n * (3 - 2 * n);
  }
  let seed = 15891;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function lens(rgb, soft) {
    const brush = document.createElement('canvas');
    brush.width = brush.height = 96;
    const ctx = brush.getContext('2d');
    const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    const stops = soft ? [[0,1],[.28,.54],[.55,.17],[.82,.025],[1,0]]
                       : [[0,1],[.07,1],[.17,.67],[.32,.19],[.58,.05],[1,0]];
    for (const [r, a] of stops) gradient.addColorStop(r, 'rgba(' + rgb + ',' + a + ')');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    return brush;
  }
  let ctx, white, blue, bloom;
  function glow(image, x, y, size, power) {
    if (power < .007 || size < .2) return;
    ctx.globalAlpha = clamp(power);
    ctx.drawImage(image, x - size, y - size, size * 2, size * 2);
  }
  function light(x, y, size, power) {

    if (story && sunlight && power > 0) {

      const r = 5 + 11 * size;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#436389';
      ctx.globalAlpha = sunlight * clamp(power * 2.6);
      ctx.beginPath();
      for (const [u,v] of rose) ctx.lineTo(x + u * r, y + v * r);
      ctx.fill();
      ctx.restore();
      power *= 1 - sunlight;
    }

    glow(bloom, x, y, size * 70, power * .52);
    glow(white, x, y, size * 30, power);
    glow(white, x, y, size * 13, power * 2.5);
    glow(white, x, y, size * 9, power * 3);
  }
  function grain(i) {
    const wide = i % 3 === 0;
    return {
      angle:random() * tau, speed:.048 + random() * .038, offset:(random() - .5) * (wide ? .7 : .13) * random() ** 2,
      drift:random() - .5, size:.92 + random() ** 5 * (wide ? 2.8 : 4.2),
      pulse:.64 + 1.46 * random(), hue:random() < .38 ? blue : white, lane:i % 5
    };
  }

  const rose = Array.from({length:16}, (_, i) => {
    const a = pi * i / 8, r = i % 2 ? .177 : i % 4 ? .61 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });


  const opening = story?.querySelector('.orbit-intro');
  let sunlight = 1, silver = 1, previousScroll;
  function sky() {
    if (!opening) return;
    const scroll = clamp(window.scrollY / (opening.offsetHeight || 1));
    if (scroll === previousScroll) return;
    previousScroll = scroll;
    silver = 1 - ease(.23, .38, scroll);
    sunlight = 1 - ease(.35, .47, scroll);
    const body = document.body;
    body.style.setProperty('--dusk', ease(.07, .72, scroll));
    body.style.setProperty('--nightfall', ease(.21, .84, scroll));
    body.style.setProperty('--header-shade', ease(.24, .72, scroll));
    body.style.setProperty('--mark', 1 - ease(.01, .31, scroll));
    body.style.setProperty('--cue', 1 - ease(0, .11, scroll));
    body.classList.toggle('day', scroll < .378);
    body.classList.toggle('night', scroll >= .84);
  }
  if (opening) {


    const saved = history.state?.orbitY;
    if (!location.hash && saved > 0 && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
      const mode = history.scrollRestoration;
      history.scrollRestoration = 'manual';
      window.scrollTo({top:saved, behavior:'instant'});
      window.addEventListener('pageshow', () => requestAnimationFrame(() => {
        history.scrollRestoration = mode;
      }), {once:true});
    }
    window.addEventListener('pagehide', () => {
      history.replaceState({...history.state, orbitY:window.scrollY}, '');
    });
    window.addEventListener('resize', sky);
  }

  function compass(x, y, radius, progress, t) {
    const p = ease(.42, .94, progress);
    if (!p) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((1 - p) * -.42);
    const length = radius * .87 * (.32 + .68 * p);
    glow(bloom, 0, 0, radius * 1.45, .18 * p);

    const face = ctx.createLinearGradient(0, -length, 0, length);
    face.addColorStop(0, '#eff8ff');
    face.addColorStop(.34, '#8fb6eb');
    face.addColorStop(.52, '#f3f9ff');
    face.addColorStop(1, '#80a8d8');
    for (let i = 0; i < 16; i++) {
      const [ax, ay] = rose[i], [bx, by] = rose[(i + 1) % 16];
      ctx.globalAlpha = (i % 2 ? .58 : .16) * p;
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ax * length, ay * length);
      ctx.lineTo(bx * length, by * length);
      ctx.fill();
    }
    ctx.beginPath();
    for (const [u,v] of rose) ctx.lineTo(u * length, v * length);
    ctx.closePath();
    ctx.lineWidth = .84;
    ctx.globalAlpha = p * .8;
    ctx.strokeStyle = '#e3f1ff';
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const a = tau * i / 120;
      if (i > 94 && i < 112) continue;
      const r = radius * (i % 15 === 0 ? .88 : i % 5 === 0 ? .91 : .94);
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * radius * .974, Math.sin(a) * radius * .974);
    }
    ctx.lineWidth = .72;
    ctx.globalAlpha = p * .7;
    ctx.stroke();
    light(0, 0, radius / 200 * (1 + .09 * Math.sin(t)), p * .8);
    ctx.restore();
  }


  function home(w, h) {
    const portrait = w <= h;
    const rx = (portrait ? .479 : .438) * w;
    const ry = (portrait ? .288 : .227) * h;
    const slope = (portrait ? .122 : .17) * h;
    const size = Math.min(w / 900, h / 660, 1.38);
    const grains = Array.from({length:Math.round(1150 + 1450 * size)}, (_,i) => grain(i));
    const intro = story.querySelector('.orbit-intro');
    const descend = story.querySelector(".descend");
    const target = story.querySelector('.north');
    const box = target.getBoundingClientRect();
    const endX = box.left + box.width / 2;
    const endY = box.top - story.querySelector('#about').getBoundingClientRect().top + box.height / 2;
    const ring = box.width * .42;
    const startY = word.offsetTop;
    const logoWidth = word.offsetWidth;
    const logoHeight = word.offsetHeight;
    const height = intro.offsetHeight;


    const atmosphere = document.createElement('canvas');
    atmosphere.width = Math.ceil(w / 4);
    atmosphere.height = Math.ceil(h / 4);
    const haze = atmosphere.getContext('2d');
    haze.scale(atmosphere.width / w, atmosphere.height / h);
    haze.globalCompositeOperation = 'lighter';
    const sheen = ctx.createLinearGradient(.05 * w, h * .22, .95 * w, .76 * h);
    for (const [pos,a] of [[0,.15],[.17,.93],[.41,.34],[.6,.14],[.87,.9],[1,.38]]) {
      sheen.addColorStop(pos, 'rgba(209,229,255,' + a + ')');
    }
    return (t, top) => {
      const scroll = clamp(-top / height), p = ease(.015, .955, scroll);
      const bend = Math.sin(pi * p);
      const fold = ease(.15, .94, p);
      const travel = ease(.05, .97, p);
      const x = mix(w / 2, endX, travel);
      const y = mix(startY, endY, travel) - bend * h * .036;
      const aX = mix(rx, ring, p);
      const aY = mix(ry + .005 * h * Math.sin(.17 * t), ring, p);
      const tilt = (slope + .009 * h * Math.sin(.12 * t)) * (1 - p);
      const opacity = 1 - ease(.01, .31, scroll);
      word.style.opacity = opacity;
      descend.style.opacity = 1 - ease(0, .11, scroll);
      function clearance(px, py) {
        const dx = Math.abs(px - w / 2) - logoWidth / 2;
        const dy = Math.abs(py - startY - top) - logoHeight / 2;
        return (1 - opacity * (1 - ease(8, Math.min(w * .09, h * .078), Math.max(dx, dy)))) *
               ease(.073, .173, py / h);
      }
      function gap(a) {
        const cos = Math.cos(a + .89);
        return 1 - ease(.84, .932, cos) * fold;
      }
      function point(a, radius = 1, drift = 0) {
        const c = Math.cos(a), s = Math.sin(a);
        return [x + aX * radius * c, y + radius * (aY * s - (tilt + drift) * c)];
      }

      haze.clearRect(0, 0, w, h);
      for (let i = 0; i < 72; i++) {
        const a = i * tau / 72;
        const [px, py] = point(a);
        const power = .42 + .28 * Math.sin(2 * a + t * .06);
        const r = mix(126 * size, ring * .44, p);
        haze.globalAlpha = power * .113 * gap(a) * clearance(px, py);
        haze.drawImage(bloom, px - r, py - r, r * 2, r * 2);
        haze.globalAlpha = power * .18 * gap(a);
        haze.drawImage(blue, px - .5 * r, py - .5 * r, r, r);
      }
      ctx.globalAlpha = 1;

      ctx.globalAlpha *= 1 - sunlight;

      ctx.drawImage(atmosphere, 0, 0, w, h);
      for (const [r, drift, alpha] of [[1.034,.021,.21],[.967,-.032,.2],[1,0,.95]]) {
        ctx.strokeStyle = sheen;
        ctx.lineWidth = r === 1 ? .96 : .62;
        for (let j = 0; j < 32; j++) {
          const a = tau * (j + .5) / 32;
          ctx.globalAlpha = gap(a) * alpha * (.72 + .24 * Math.sin(a));
          ctx.beginPath();
          for (let i = 0; i <= 9; i++) {
            ctx.lineTo(...point(tau * (j + i / 9) / 32, r + (r - 1) * bend * 2, drift * (1 - p) * h));
          }
          ctx.stroke();
        }
      }
      compass(x, y, ring, p, t);
      for (const m of grains) {
        const star = m.lane < 2;

        const a = m.angle - t * m.speed + bend * (m.lane * .13 + m.drift * .25);
        const c = Math.cos(a), s = Math.sin(a);
        const depth = .78 + .22 * s;
        const radius = 1 + m.offset * (1 - .36 * p) + (m.lane - 2) * bend * .063;
        let px = aX * c * radius;
        let py = (aY * s - tilt * c) * radius + m.drift * h * .005 * (1 - p);
        if (star && fold > 0) {
          const u = ((a / tau) % 1 + 1) % 1 * 16;
          const n = Math.floor(u);
          const v = rose[n], z = rose[(n + 1) % 16];
          const r = ring * .87 * (1 + m.offset * .78);
          const f = ease(.01, 1, fold + m.drift * bend * .18);
          px = mix(px, r * mix(v[0], z[0], u - n), f);
          py = mix(py, r * mix(v[1], z[1], u - n), f);
        }
        px += x;
        py += y;
        const pulse = .59 + .39 * Math.sin(m.angle * 51 + t * m.pulse);
        const strength = (star ? 1 : gap(a)) * clearance(px, py) * pulse * depth;
        glow(m.hue, px, py, m.size * (.68 + .36 * size) * depth * (1 - .23 * p), strength);
      }


      if (silver) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = '#436389';
        ctx.globalAlpha = silver;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      for (const [phase, speed, power, destination] of [[2.47,.159,1,4.81],[5.91,.138,.87,6.01],[.39,.127,.53,1.56],[4.05,.116,.45,3.15]]) {
        const angle = phase - t * speed;
        const a = angle + fold * (destination - phase);
        const [px, py] = point(a);
        const strength = power * (.79 + .21 * Math.sin(a)) * clearance(px, py);
        let tx = px, ty = py;
        for (let i = 1; i <= 45; i++) {
          const b = a + .012 * i * (1 - .74 * p);
          const [bx, by] = point(b);
          const fade = strength * (1 - i / 46) ** 2 * gap(b);
          ctx.lineWidth = .46 + fade * 1.38;
          ctx.strokeStyle = '#e2efff';
          ctx.globalAlpha = fade;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(bx, by);
          ctx.stroke();
          glow(blue, bx, by, 18 * size, .19 * fade);
          tx = bx;
          ty = by;
        }
        light(px, py, (.62 + .38 * size) * (power + .19) * (1 - p * .37), strength * gap(a));
      }
    };
  }

  function origin(w, h) {
    const left = word.querySelector('.neue'), right = word.querySelector('.arts');
    const grains = Array.from({length:w > 600 ? 1500 : 850}, (_,i) => grain(i));
    return (t, top) => {
      const screen = window.innerHeight;
      const p = ease(w < 620 ? .59 : .80, w < 620 ? .245 : .405, (top + h * .5) / screen);
      const spread = (1 - p) * (w > 620 ? 184 : 107);
      left.setAttribute('transform', 'translate(' + -spread + ' 0)');
      right.setAttribute('transform', 'translate(' + spread + ' 0)');
      const rx = w * mix(.26, .424, p);
      const ry = h * mix(.298, .345, p);
      const lean = (w < 620 ? .097 : .151) * h;
      for (const side of [-1, 1]) {
        const cx = w * (.5 + side * .22 * (1 - p));
        const point = a => [cx + rx * Math.cos(a), h / 2 + ry * Math.sin(a) - lean * Math.cos(a) * (side === 1 ? 1 - p * 1.94 : 1)];
        ctx.strokeStyle = '#accff5';
        for (let j = 0; j < 48; j++) {
          const a = tau * j / 48;
          const shine = .58 + .36 * Math.sin(2 * a + side);
          ctx.lineWidth = .85;
          ctx.globalAlpha = .73 * shine;
          ctx.beginPath();
          for (let k = 0; k <= 5; k++) ctx.lineTo(...point(a + k * tau / 240));
          ctx.stroke();
          glow(bloom, ...point(a), h * .28, .096 * shine);
        }
        const lead = (side < 0 ? 2.38 : 5.6) - t * .155 * side + p * 1.35;
        for (let k = 0; k < 62; k++) glow(white, ...point(lead + side * .009 * k), 4, (1 - k/62) ** 2 * .7);
        light(...point(lead), w < 600 ? .64 : .99, 1);
        for (let i = side < 0 ? 0 : 1; i < grains.length; i += 2) {
          const m = grains[i], a = m.angle - t * m.speed * side;
          const [x,y] = point(a);
          const power = .56 + .35 * Math.sin(m.pulse * t + i);
          glow(m.hue, x + rx * m.offset * .68, y + h * m.offset * .55, m.size * (w < 600 ? .62 : .84), power);
        }
      }
    };
  }

  let render, frame, last = 0, elapsed = 0, visible = true, dirty = true;
  function fallback() {
    cancelAnimationFrame(frame);
    frame = render = null;
    stage.classList.remove('painted');
    word.style.removeProperty('opacity');
    story?.querySelector(".descend").style.removeProperty("opacity");
    for (const part of word.querySelectorAll('g')) part.removeAttribute('transform');
  }
  function draw(now) {
    frame = null;
    if (!render || !visible || document.hidden) return;
    if (dirty || now - last >= 32) {
      elapsed += Math.min(.06, (now - last) / 1000);
      last = now;
      dirty = false;
      try {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        render(elapsed, stage.getBoundingClientRect().top);
        stage.classList.add('painted');
      } catch { fallback(); return; }
    }
    frame = requestAnimationFrame(draw);
  }
  function update() {

    sky();

    if (header) header.classList.toggle('deep', window.scrollY > 64);
    dirty = true;
    if (!frame && render && visible) frame = requestAnimationFrame(draw);
  }
  function resize() {
    fallback();
    if (!ctx || reduce.matches || ctx.isContextLost?.()) {
      canvas.width = 0;
      return;
    }
    try {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (w*h)));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.scale(dpr, dpr);
      ctx.globalCompositeOperation = 'lighter';
      seed = 15891;
      render = (story ? home : origin)(w,h);
      update();
    } catch { fallback(); }
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('pageshow', update);
  update();
  try {
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    white = lens('230,242,255', false);
    blue = lens('135,192,255', false);
    bloom = lens('95,157,249', true);
    canvas.addEventListener('contextlost', fallback);
    canvas.addEventListener('contextrestored', resize);
    reduce.addEventListener('change', resize);
    document.addEventListener('visibilitychange', update);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(stage);
    new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize', resize);
    resize();
  } catch { fallback(); }
})();
