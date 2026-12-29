// Falling snow and mint leaves, a gentle parallax, and the pause button.
{
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('snow');
  const ctx = canvas.getContext('2d');
  const button = document.getElementById('motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const leaf = new Path2D('M0-16C-9-22-13-29-12-34C-19-39-22-46-20-51C-26-57-27-65-23-71C-25-79-20-88-14-93C-11-101-5-107 0-112C5-107 11-101 14-93C20-88 25-79 23-71C27-65 26-57 20-51C22-46 19-39 12-34C13-29 9-22 0-16Z');
  let w = 0, h = 0, flakes = [], frame = 0, last = 0, visible = true, still = false;
  let px = 0, py = 0, x = 0, y = 0;            // pointer target, eased position
  let mx = -999, my = -999;                    // pointer in the scene, pushes the snow

  const make = anywhere => {
    const kind = Math.random();
    const depth = .4 + Math.random() * .6;
    return {
      kind: kind < .16 ? 'leaf' : kind < .5 ? 'star' : 'dot', depth,
      x: Math.random() * w, y: anywhere ? Math.random() * h : -30,
      r: Math.random() * 6.28, spin: (Math.random() - .5) * 1.4,
      phase: Math.random() * 6.28, vx: 0
    };
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    const night = dark.matches;
    for (const f of flakes) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.r);
      if (f.kind === 'leaf') {
        ctx.scale(f.depth * .26, f.depth * .26);
        ctx.translate(0, 64);
        ctx.fillStyle = night ? '#2fb98f' : '#0c8a68';
        ctx.fill(leaf);
      } else if (f.kind === 'star') {
        ctx.strokeStyle = night ? '#d5f8ea' : '#fff';
        ctx.lineWidth = 2.2 * f.depth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const s = 10 * f.depth;
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI / 3, c = Math.cos(a) * s, d = Math.sin(a) * s;
          ctx.moveTo(-c, -d);
          ctx.lineTo(c, d);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = night ? '#d5f8ea' : '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 4 * f.depth, 0, 6.28);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  const step = now => {
    frame = requestAnimationFrame(step);
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    x += (px - x) * .06;
    y += (py - y) * .06;
    hero.style.setProperty('--x', x.toFixed(3));
    hero.style.setProperty('--y', y.toFixed(3));
    flakes.forEach((f, i) => {
      const dx = f.x - mx, dy = f.y - my, near = Math.hypot(dx, dy);
      if (near < 130) f.vx += Math.sign(dx || 1) * (130 - near) * 2.4 * dt;
      f.vx *= .96;
      f.x += (Math.sin(now / 1400 + f.phase) * 16 + 10 + f.vx) * f.depth * dt;
      f.y += (f.kind === 'leaf' ? 46 : 34) * f.depth * dt;
      f.r += f.spin * dt;
      if (f.y > h + 30 || f.x > w + 40 || f.x < -40) flakes[i] = make(false);
    });
    draw();
  };

  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !still && !reduce.matches) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    } else draw();
  };

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (hero.clientWidth === w && Math.abs(hero.clientHeight - h) < 2) return;
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(70, 18 + w / 26));
    flakes = Array.from({ length: count }, () => make(true));
    draw();
  };

  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const box = hero.getBoundingClientRect();
    mx = e.clientX - box.left;
    my = e.clientY - box.top;
    px = mx / w * 2 - 1;
    py = my / h * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => { px = py = 0; mx = my = -999; });

  // Only animate what is on screen.
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      e.target.classList.toggle('off', !e.isIntersecting);
      if (e.target === hero) { visible = e.isIntersecting; update(); }
    }
  });
  for (const s of document.querySelectorAll('.scene')) seen.observe(s);

  const setStill = on => {
    still = on;
    root.classList.toggle('still', on);
    button.textContent = on ? 'Play motion' : 'Pause motion';
    update();
  };
  button.removeAttribute('aria-pressed');
  button.addEventListener('click', () => {
    setStill(!still);
    try { localStorage.setItem('still', still ? '1' : ''); } catch {}
  });

  const resized = new ResizeObserver(size);
  resized.observe(hero);
  reduce.addEventListener('change', update);
  dark.addEventListener('change', draw);
  size();
  let saved = false;
  try { saved = localStorage.getItem('still') === '1'; } catch {}
  setStill(saved);
}
