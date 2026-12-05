'use strict';

const root = document.documentElement;
const announcement = document.querySelector('#announcement');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Sticky navigation hairline on scroll
const bar = document.querySelector('.bar');
if (bar) {
  const syncBar = () => bar.classList.toggle('lifted', scrollY > 8);
  syncBar();
  addEventListener('scroll', syncBar, { passive: true });
}

const currentTheme = () =>
  root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

// 2D Space & Galaxy Sky (starfield, spiral galactic dust band, Lagrange L2 orbital chart)
const sky = document.querySelector('#sky');
let drawSky = () => {};
if (sky && sky.getContext) {
  const ctx = sky.getContext('2d');
  let w = 0, h = 0, dpr = 1, stars = [], coreStars = [];
  let seed = 0x4c325f39;
  const rnd = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const buildSky = () => {
    seed = 0x4c325f39;
    stars = [];
    coreStars = [];
    const count = Math.min(560, Math.max(240, Math.round((w * h) / 3200)));
    for (let i = 0; i < count; i++) {
      const mag = Math.pow(rnd(), 1.9);
      stars.push({
        x: rnd(),
        y: rnd(),
        r: 0.65 + mag * 1.75,
        a: 0.34 + mag * 0.66,
        p: 0.02 + mag * 0.09,
        warm: rnd() > 0.86,
      });
    }
    const coreCount = Math.min(620, Math.max(260, Math.round((w * h) / 3000)));
    for (let i = 0; i < coreCount; i++) {
      // Spiral galaxy / Milky Way band concentrated along a 2D diagonal elliptic plane
      const armIdx = i & 1 ? 1 : -1;
      const rNorm = Math.pow(rnd(), 0.72);
      const theta = rNorm * 4.5 + (armIdx > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.62;
      const u = Math.cos(theta) * rNorm * 1.05;
      const v = Math.sin(theta) * rNorm * 0.34 + (rnd() - 0.5) * 0.055;
      coreStars.push({
        u,
        v,
        r: 0.5 + Math.pow(rnd(), 1.85) * 1.45,
        a: (0.34 + (1 - rNorm) * 0.62) * (0.6 + rnd() * 0.4),
        warm: rNorm < 0.28 || rnd() > 0.86,
      });
    }
  };
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    sky.width = Math.round(w * dpr);
    sky.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSky();
    drawSky();
  };
  drawSky = () => {
    if (!w || !h) return;
    const light = currentTheme() === 'light';
    const sy = reducedMotion.matches ? 0 : scrollY;
    ctx.clearRect(0, 0, w, h);

    const fg = light ? '18,22,30' : '240,244,252';
    const cool = light ? '40,56,82' : '188,208,242';
    const warm = light ? '154,106,20' : '232,180,84';
    const gx = w * 0.76;
    const gy = h * 0.34 - ((sy * 0.03) % (h * 1.4));
    const tilt = -0.34;

    // 1. 2D Galactic plane & spiral dust glow
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(tilt);
    ctx.scale(1, 0.35);
    const R = Math.max(w, h) * 0.68;
    const neb = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    neb.addColorStop(0, `rgba(${fg},${light ? 0.08 : 0.22})`);
    neb.addColorStop(0.24, `rgba(${cool},${light ? 0.045 : 0.12})`);
    neb.addColorStop(0.58, `rgba(${cool},${light ? 0.016 : 0.042})`);
    neb.addColorStop(1, `rgba(${cool},0)`);
    ctx.fillStyle = neb;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    // Galactic core luminous bulge
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.28);
    core.addColorStop(0, `rgba(${fg},${light ? 0.1 : 0.36})`);
    core.addColorStop(0.38, `rgba(${warm},${light ? 0.06 : 0.18})`);
    core.addColorStop(1, `rgba(${warm},0)`);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Spiral galaxy star arms
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    const span = Math.min(w, h) * 0.62;
    for (const s of coreStars) {
      const lx = s.u * span;
      const ly = s.v * span;
      const x = gx + lx * cos - ly * sin;
      const y = gy + lx * sin + ly * cos;
      if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
      const col = s.warm ? warm : fg;
      ctx.fillStyle = `rgba(${col},${light ? s.a * 0.44 : s.a})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Deep-field stars with subtle 2D parallax
    for (const s of stars) {
      const x = s.x * w;
      const y = (((s.y * h - sy * s.p) % h) + h) % h;
      const col = s.warm ? warm : fg;
      const alpha = light ? s.a * 0.42 : s.a;
      ctx.fillStyle = `rgba(${col},${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.r > 1.75) {
        ctx.strokeStyle = `rgba(${col},${alpha * 0.48})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x - s.r * 3.2, y);
        ctx.lineTo(x + s.r * 3.2, y);
        ctx.moveTo(x, y - s.r * 3.2);
        ctx.lineTo(x, y + s.r * 3.2);
        ctx.stroke();
      }
    }

    // 4. 2D Celestial Lagrange L2 orbital geometry
    const orbitR = Math.min(w, h) * 0.24;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(tilt);
    ctx.strokeStyle = `rgba(${fg},${light ? 0.095 : 0.19})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, orbitR * 1.15, orbitR * 0.39, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, orbitR * 1.62, orbitR * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Primary body & L2 point marker along the lower-right negative space
    const a = 1.12;
    const px = Math.cos(a) * orbitR * 1.15, py = Math.sin(a) * orbitR * 0.39;
    const l2x = Math.cos(a) * orbitR * 1.62, l2y = Math.sin(a) * orbitR * 0.55;
    const ex = Math.cos(a) * (orbitR * 1.62 + 24), ey = Math.sin(a) * (orbitR * 0.55 + 8);
    ctx.strokeStyle = `rgba(${fg},${light ? 0.08 : 0.15})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = `rgba(${fg},${light ? 0.6 : 0.88})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(${warm},${light ? 0.78 : 0.92})`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(l2x, l2y, 5.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(${warm},${light ? 0.92 : 1})`;
    ctx.beginPath();
    ctx.arc(l2x, l2y, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = `rgba(${warm},${light ? 0.8 : 0.92})`;
    ctx.fillText('L2', l2x + 9, l2y + 4);
    ctx.restore();
  };

  let raf = 0;
  const queueDraw = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; drawSky(); });
  };
  resize();
  addEventListener('resize', resize, { passive: true });
  addEventListener('scroll', () => { if (!reducedMotion.matches) queueDraw(); }, { passive: true });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', queueDraw);
}

// Theme toggle (dark / light, persisting explicit choice)
const themeBtn = document.querySelector('.theme');
if (themeBtn) {
  const syncLabel = () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    themeBtn.setAttribute('aria-label', `Switch to ${next} theme`);
    themeBtn.title = `Switch to ${next} theme`;
  };
  themeBtn.hidden = false;
  syncLabel();
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('l2-theme', next); } catch {}
    syncLabel();
    drawSky();
    if (announcement) announcement.textContent = `${next[0].toUpperCase() + next.slice(1)} theme active.`;
  });
}

// Copy buttons for code blocks
for (const button of document.querySelectorAll('.copy')) {
  button.hidden = false;
  const label = button.textContent;
  button.addEventListener('click', async () => {
    const codeEl = button.parentElement.querySelector('code');
    try {
      await navigator.clipboard.writeText(codeEl.textContent);
      button.textContent = 'Copied';
      if (announcement) announcement.textContent = 'Code copied to clipboard.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(codeEl);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = 'Selected';
      if (announcement) announcement.textContent = 'Clipboard unavailable. Code selected; use your copy shortcut.';
    }
    button.classList.add('done');
    setTimeout(() => {
      button.textContent = label;
      button.classList.remove('done');
    }, 1800);
  });
}

// Understated boot transcript playback on homepage
const tty = document.querySelector('.tty');
if (tty && !reducedMotion.matches) {
  const lines = [...tty.querySelectorAll('.ln')];
  if (lines.length) {
    tty.classList.add('js-play');
    let i = 0;
    const finish = () => {
      for (const ln of lines) ln.classList.add('on');
      lines.forEach((ln, idx) => ln.classList.toggle('cur', idx === lines.length - 1));
    };
    const step = () => {
      if (reducedMotion.matches) { finish(); return; }
      if (i > 0) lines[i - 1].classList.remove('cur');
      const ln = lines[i++];
      ln.classList.add('on', 'cur');
      if (i < lines.length) {
        const text = ln.textContent;
        const delay = text.startsWith('L2# ') ? 210 : text.trim() === '' ? 40 : 55;
        setTimeout(step, delay);
      }
    };
    requestAnimationFrame(() => setTimeout(step, 140));
  }
}

// Memory bar subtle reveal when scrolled into view
const memmap = document.querySelector('.memmap');
if (memmap && 'IntersectionObserver' in window && !reducedMotion.matches) {
  memmap.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      memmap.classList.add('in');
      io.disconnect();
    }
  }, { threshold: 0.25 });
  io.observe(memmap);
}

// Package filter
const packageSearch = document.querySelector('#package-search');
if (packageSearch) {
  const kind = document.querySelector('#package-kind');
  const rows = [...document.querySelectorAll('[data-package]')];
  const countEl = document.querySelector('#package-count');
  const emptyEl = document.querySelector('#package-empty');
  const filter = () => {
    const query = packageSearch.value.trim().toLowerCase();
    let count = 0;
    for (const row of rows) {
      const match = row.textContent.toLowerCase().includes(query) &&
        (kind.value === 'all' || row.dataset.kind === kind.value);
      row.hidden = !match;
      if (match) count++;
    }
    countEl.textContent = query || kind.value !== 'all' ? `${count} of ${rows.length} recipes` : `${rows.length} recipes`;
    emptyEl.hidden = count !== 0;
  };
  packageSearch.addEventListener('input', filter);
  kind.addEventListener('change', filter);
}

// Documentation search and active section tracking
const docSearch = document.querySelector('#doc-search');
if (docSearch) {
  const sections = [...document.querySelectorAll('[data-doc-section]')];
  const links = [...document.querySelectorAll('[data-doc-link]')];
  const emptyEl = document.querySelector('#doc-empty');
  const statusEl = document.querySelector('#doc-status');
  const filter = () => {
    const query = docSearch.value.trim().toLowerCase();
    let count = 0;
    sections.forEach((section, index) => {
      const match = section.textContent.toLowerCase().includes(query);
      section.hidden = !match;
      links[index].hidden = !match;
      if (match) count++;
    });
    emptyEl.hidden = count !== 0;
    statusEl.textContent = query ? `${count} of ${sections.length} topics` : '';
  };
  docSearch.addEventListener('input', filter);
  addEventListener('hashchange', () => {
    if (docSearch.value) { docSearch.value = ''; filter(); }
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = `#${entry.target.id}`;
          for (const link of links) link.classList.toggle('active', link.getAttribute('href') === id);
        }
      }
    }, { rootMargin: '-15% 0px -75% 0px' });
    for (const section of sections) io.observe(section);
  }
}
