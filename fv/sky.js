(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  let canvas = hero?.querySelector('.depth-sky');
  if (!canvas) return;
  const logoStar = hero.querySelector('.hero-logo .logo-star');

  const starCenter = new DOMPoint(363.3188, 222.6774);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 720px)');
  let renderer;
  const stars = [];
  let points = new Float32Array(0);
  let width = 0, height = 0, density = 1;
  let originX = 0, originY = 0;
  let previous = 0, frame = 0, visible = false;

  function glRenderer(gl) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, `
        attribute vec4 point;
        varying lowp float intensity;
        void main() {
          gl_Position = vec4(point.xy, 0.0, 1.0);
          gl_PointSize = point.z;
          intensity = point.w;
        }`],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        varying lowp float intensity;
        void main() {
          float radius = length(gl_PointCoord * 2.0 - 1.0);
          float core = exp(-14.0 * radius * radius);
          float halo = exp(-3.6 * radius * radius) * (1.0 - smoothstep(0.7, 1.0, radius));
          gl_FragColor = vec4(mix(vec3(0.89, 0.76, 0.59), vec3(1.0, 0.97, 0.88), core),
                              intensity * (core * 0.74 + halo * 0.26));
        }`],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const attrib = gl.getAttribLocation(program, 'point');
    gl.enableVertexAttribArray(attrib);
    gl.vertexAttribPointer(attrib, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, stars.length);
    };
  }

  function canvasRenderer() {
    const ctx = canvas.getContext('2d', {alpha: true});
    if (!ctx) return null;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const brush = sprite.getContext('2d');
    const glow = brush.createRadialGradient(24, 24, 0, 24, 24, 24);
    glow.addColorStop(0, '#fff9e5');
    glow.addColorStop(0.25, 'rgba(255,237,202,.58)');
    glow.addColorStop(0.55, 'rgba(233,209,175,.13)');
    glow.addColorStop(1, 'rgba(226,195,151,0)');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 48, 48);
    return () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < points.length; i += 4) {
        if (points[i + 3] <= 0) continue;
        const x = (points[i] + 1) * canvas.width / 2;
        const y = (1 - points[i + 1]) * canvas.height / 2;
        const size = points[i + 2];
        ctx.globalAlpha = points[i + 3];
        ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };
  }

  function fallback() {

    const replacement = canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas = replacement;
    renderer = canvasRenderer();
    update();
  }


  const speed = 1.32;
  const near = 0.8;
  function replenish(star) {
    const far = 10 + Math.random() * 5;
    const spread = 0.24 + 0.98 * Math.random();
    star.x = (Math.random() * 2 - 1) * far * spread;
    star.y = (Math.random() * 2 - 1) * far * spread;
    star.far = far;
    star.depth = far;
    star.diameter = 2.8 + 6.4 * Math.random() ** 2;
    star.light = 0.70 + Math.random() * 0.30;
  }

  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height) return;
    density = Math.min(devicePixelRatio || 1, compact.matches ? 1.25 : 1.5);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const bounds = hero.getBoundingClientRect();
    const matrix = logoStar?.getScreenCTM();
    if (matrix) {
      const center = starCenter.matrixTransform(matrix);
      originX = (center.x - bounds.left) * 2 / width - 1;
      originY = 1 - (center.y - bounds.top) * 2 / height;
    }
    const count = Math.round(Math.min(1024, Math.max(256, width * height / 1100)));
    while (stars.length < count) {
      const star = {};
      replenish(star);
      star.depth = near + Math.random() * (star.far - near);
      stars.push(star);
    }
    stars.length = count;
    points = new Float32Array(count * 4);
    update();
  }

  function project(seconds = 0) {
    if (!renderer || !width || !height) return;
    for (let index = 0; index < stars.length; index++) {
      const star = stars[index];
      star.depth -= speed * seconds;
      if (star.depth <= near) replenish(star);
      const scale = star.far / star.depth;
      const x = originX + star.x / star.depth;
      const y = originY + star.y / star.depth;
      const proximity = 1 - 1 / scale;

      const fade = Math.max(0, Math.min(1, (star.far - star.depth) / 0.9,
        (star.depth - near) / 0.9, (1.05 - Math.abs(x)) / 0.12, (1.05 - Math.abs(y)) / 0.12));
      const i = index * 4;
      points[i] = x;
      points[i + 1] = y;
      points[i + 2] = density * Math.min(46, star.diameter * scale);
      points[i + 3] = star.light * (0.34 + proximity * 0.75) * fade * fade * (3 - 2 * fade);
    }
    renderer();
  }

  function animate(now) {
    if (now - previous >= 1000 / 30 - 1) {
      const seconds = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      project(seconds);
    }
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    hero.classList.toggle('in-flight', Boolean(renderer) && !reduced.matches);
    project();
    if (!renderer || reduced.matches || !visible || document.hidden) return;
    previous = performance.now();
    frame = requestAnimationFrame(animate);
  }

  const gl = canvas.getContext('webgl', {alpha:true, antialias:false, depth:false, stencil:false, powerPreference:'low-power'});
  renderer = gl && glRenderer(gl);
  if (!renderer) fallback();
  else canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); fallback(); }, {once:true});
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); }).observe(hero);
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  resize();
})();
