/* Portfolio – Dennys Kurniawan Palinoan
   Satu file, dibagi per fitur. Urutan inisialisasi ada di bagian paling bawah. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* Storage aman: tidak error di mode privat atau saat storage diblokir */
  const store = {
    get: (k, s = localStorage) => { try { return s.getItem(k); } catch { return null; } },
    set: (k, v, s = localStorage) => { try { s.setItem(k, v); } catch { /* abaikan */ } },
  };

  /* ================= Audio (Web Audio API, tanpa file mp3) ================= */
  const sound = (() => {
    const btn = $('#snd');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!btn || !AC) { if (btn) btn.hidden = true; return { play() {} }; }

    let ac = null, master = null, on = false;

    const ctx = () => {
      if (!ac) {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 0.8;
        master.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    };

    /* nada singkat dengan envelope halus */
    const tone = (f, t0, d, v, f2, type = 'sine') => {
      const s = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, s);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(v, s + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, s + d);
      o.connect(g); g.connect(master);
      o.start(s); o.stop(s + d + 0.03);
    };

    /* desis pendek yang difilter, dipakai untuk "klik" lembut */
    const noise = (t0, d, v, fc) => {
      const s = ac.currentTime + t0, n = Math.floor(ac.sampleRate * d);
      const buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = 1.1; g.gain.value = v;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(s);
    };

    const FX = {
      click()  { noise(0, 0.025, 0.05, 2600); tone(1500, 0, 0.05, 0.04, 900, 'triangle'); },
      pop()    { tone(440, 0, 0.16, 0.12, 210); tone(880, 0, 0.08, 0.035, 420); },
      tick()   { tone(1250, 0, 0.06, 0.07, 820, 'triangle'); tone(2500, 0, 0.03, 0.015, 1600); },
      rise()   { tone(523, 0, 0.18, 0.09); tone(1046, 0, 0.1, 0.02); tone(784, 0.08, 0.24, 0.09); tone(1568, 0.08, 0.12, 0.02); },
      toggle() { tone(520, 0, 0.1, 0.07); tone(780, 0.07, 0.14, 0.07); },
    };

    const play = (name, vibrate = 0) => {
      if (!on) return;
      try { ctx(); FX[name](); } catch { /* audio gagal: diam saja */ }
      if (vibrate && !reduced && navigator.vibrate) { try { navigator.vibrate(vibrate); } catch { /* abaikan */ } }
    };

    btn.addEventListener('click', () => {
      on = !on;
      const label = on ? 'Turn sound effects off' : 'Turn sound effects on';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', label);
      btn.title = label;
      if (on) { try { ctx(); } catch { /* abaikan */ } play('rise', 12); }
      else if (ac) ac.suspend();
    });

    document.addEventListener('pointerdown', (e) => {
      const t = e.target;
      if (!t.closest || t.closest('#snd, #theme')) return;
      if (t.closest('.tb')) play('tick', 6);
      else if (t.closest('nav a')) play('rise', 10);
      else if (t.closest('.btn, .cd, .facts b, .tags span')) play('pop', 10);
      else if (t.closest('a, button')) play('click');
    });

    return { play };
  })();

  /* ================= Tema terang/gelap ================= */
  const initTheme = () => {
    const btn = $('#theme'), meta = $('meta[name="theme-color"]');
    const system = matchMedia('(prefers-color-scheme: dark)');
    if (!btn) return;

    const apply = (theme, save) => {
      root.dataset.theme = theme;
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
      if (meta) meta.content = theme === 'dark' ? '#1E130C' : '#F6EAD7';
      if (save) store.set('theme', theme);
    };

    apply(root.dataset.theme || (system.matches ? 'dark' : 'light'), false);

    btn.addEventListener('click', () => {
      root.classList.add('tt');                       /* transisi warna halus sementara */
      apply(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
      sound.play('toggle');
      setTimeout(() => root.classList.remove('tt'), 500);
    });

    /* ikuti pengaturan sistem selama pengunjung belum memilih manual */
    system.addEventListener('change', (e) => { if (!store.get('theme')) apply(e.matches ? 'dark' : 'light', false); });
  };

  /* ================= Intro curtain (sekali per sesi) ================= */
  const initIntro = () => {
    const mk = $('#mk');
    store.set('intro', '1', sessionStorage);
    if (!mk || root.classList.contains('skip-intro') || reduced) return;

    const name = mk.textContent.trim(), w = innerWidth, h = innerHeight;
    const rnd = (n) => ((Math.random() - 0.5) * n).toFixed(0);
    mk.setAttribute('aria-label', name);
    mk.innerHTML = name.split(' ').map((word) =>
      '<span class="w">' + [...word].map((c) =>
        `<i style="--x:${rnd(w * 1.3)}px;--y:${rnd(h * 1.3)}px;--r:${rnd(540)}deg;--dl:${(0.05 + Math.random() * 0.25).toFixed(2)}s">${c}</i>`
      ).join('') + '</span>'
    ).join('');
  };

  /* ================= Reveal saat scroll + counter ================= */
  const initReveal = () => {
    const els = $$('[data-a]');

    /* vektor acak: arah, rotasi, skala awal sebelum kartu "mendarat" */
    const vec = (el) => {
      const r = el.getBoundingClientRect(), side = (r.left + r.width / 2) < innerWidth / 2 ? -1 : 1;
      el.style.setProperty('--bx', (side * (50 + Math.random() * Math.min(220, innerWidth * 0.35))).toFixed(0) + 'px');
      el.style.setProperty('--by', (40 + Math.random() * 170).toFixed(0) + 'px');
      el.style.setProperty('--br', ((Math.random() - 0.5) * 28).toFixed(1) + 'deg');
      el.style.setProperty('--bs', (0.6 + Math.random() * 0.22).toFixed(2));
    };

    const countUp = (c) => {
      const to = +c.dataset.count;
      if (reduced) { c.textContent = to; return; }
      let t0 = null;
      const step = (t) => {
        if (t0 === null) t0 = t;
        const p = Math.min((t - t0) / 1400, 1);
        c.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    $$('.cd').forEach((c, i) => {                       /* variasi gerak "melayang" tiap kartu */
      c.style.setProperty('--k', i % 7);
      c.style.setProperty('--fs', (6 + (i % 4) * 1.3) + 's');
    });
    $$('.hero .cd').forEach(vec);

    els.forEach((e) => {
      const siblings = [...e.parentElement.children].filter((x) => x.hasAttribute('data-a'));
      e.style.setProperty('--i', Math.min(siblings.indexOf(e), 6));
      vec(e);
      e.addEventListener('transitionend', (ev) => {
        if (ev.target === e && ev.propertyName === 'transform' && e.classList.contains('in')) e.classList.add('done');
      });
    });

    if (!hasIO) { els.forEach((e) => e.classList.add('in', 'done')); return; }
    clearTimeout(window.__showAll);                     /* IO tersedia: failsafe di <head> tidak diperlukan */

    const io = new IntersectionObserver((entries) => entries.forEach((x) => {
      const e = x.target;
      if (x.isIntersecting) {
        e.classList.add('in');
        const c = $('[data-count]', e);
        if (c) countUp(c);
      } else if (x.boundingClientRect.top > 0) {        /* di bawah layar: reset supaya main lagi */
        e.classList.remove('in', 'done');
        vec(e);
      }
    }), { threshold: 0.12 });
    els.forEach((e) => io.observe(e));
  };

  /* ================= Progress bar, parallax background, nav aktif ================= */
  const initScroll = () => {
    const bar = $('#bar'), bg = $('#bg');
    const sun = $('.sun', bg), lines = $('.ln', bg), dunes = $$('.dn', bg);
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = scrollY, w = innerWidth, vh = innerHeight;
      const p = Math.min(1, y / Math.max(1, root.scrollHeight - vh));
      bar.style.transform = `scaleX(${p})`;
      if (reduced) return;
      sun.style.transform = `translate3d(${(p - 0.5) * w * 0.6}px,${p * vh * 0.5}px,0)`;
      lines.style.transform = `translate3d(${Math.sin(y / 600) * 40}px,${-((y * 0.16) % 140)}px,0)`;
      dunes.forEach((d, i) => {
        d.style.transform = `translate3d(${Math.sin(y / 900 + i * 1.7) * w * (0.1 + i * 0.05)}px,${p * (30 + i * 35) + Math.sin(y / 400 + i) * 10}px,0)`;
      });
    };
    const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

    update();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);

    if (!hasIO) return;
    const links = $$('nav .ls a');
    const spy = new IntersectionObserver((entries) => entries.forEach((x) => {
      if (x.isIntersecting) links.forEach((a) => a.classList.toggle('act', a.getAttribute('href') === '#' + x.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });
  };

  /* ================= Slideshow GlobEES ================= */
  const initSlideshow = () => {
    const slides = $$('.sl'), tabs = $$('.tb'), bar = $('.prog i');
    if (!slides.length || !bar) return;
    let cur = 0, timer, auto = !reduced;

    const go = (n) => {
      cur = n;
      slides.forEach((s, i) => s.classList.toggle('on', i === n));
      tabs.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-selected', String(i === n)); });
      bar.style.transition = 'none'; bar.style.width = '0'; void bar.offsetWidth;
      clearTimeout(timer);
      if (auto) {
        bar.style.transition = 'width 5s linear'; bar.style.width = '100%';
        timer = setTimeout(() => go((cur + 1) % slides.length), 5000);
      }
    };
    tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; go(i); }));
    go(0);
  };

  /* ================= Percikan di belakang kursor ================= */
  const initSparkles = () => {
    if (reduced) return;
    const cv = document.createElement('canvas');
    cv.id = 'spr'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    const colors = ['#D99B52', '#E3AE6B', '#FF6B35', '#A8621F', '#C9754A'];
    let W = 0, H = 0, running = false, lx = null, ly = null;
    const parts = [];

    const resize = () => {
      W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = () => {
      c.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.985; p.rot += p.vr; p.life -= p.d;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        c.save();
        c.globalAlpha = Math.min(1, p.life * 1.6);
        c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c;
        if (p.square) c.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        else { c.beginPath(); c.arc(0, 0, p.r * 0.6, 0, 6.283); c.fill(); }
        c.restore();
      }
      if (parts.length) requestAnimationFrame(frame); else running = false;
    };

    const burst = (x, y, n, speed) => {
      for (let i = 0; i < n && parts.length < 160; i++) {
        const a = Math.random() * 6.283, v = (0.4 + Math.random() * 1.4) * speed;
        parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, r: 1.8 + Math.random() * 2.6,
          rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 0.3, life: 1, d: 0.016 + Math.random() * 0.018,
          c: colors[(Math.random() * colors.length) | 0], square: Math.random() < 0.5,
        });
      }
      if (!running) { running = true; requestAnimationFrame(frame); }
    };

    resize();
    addEventListener('resize', resize);
    addEventListener('pointermove', (e) => {
      if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
      const d = Math.hypot(e.clientX - lx, e.clientY - ly);
      if (d < 6) return;
      burst(e.clientX, e.clientY, Math.min(3, 1 + ((d / 25) | 0)), 1);
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
    addEventListener('pointerdown', (e) => { burst(e.clientX, e.clientY, 10, 2.2); lx = e.clientX; ly = e.clientY; });
    root.addEventListener('pointerleave', () => { lx = null; });
  };

  /* ================= Slot metrik & tautan proyek =================
     Isi <ul data-slot="metrics"> atau <div data-slot="links"> di index.html.
     Slot kosong tetap tersembunyi; begitu ada isinya, otomatis tampil.
     Section #works (dan link navnya) tampil begitu ada minimal satu kartu .wk. */
  const initSlots = () => {
    $$('[data-slot="metrics"], [data-slot="links"]').forEach((el) => { el.hidden = !el.children.length; });
    const works = $('#works');
    if (!works) return;
    const filled = !!$('.wk', works);
    works.hidden = !filled;
    const link = $('nav a[href="#works"]');
    if (link) link.hidden = !filled;
  };

  /* ================= Jalankan ================= */
  initTheme();
  initIntro();
  initSlots();
  initReveal();
  initScroll();
  initSlideshow();
  initSparkles();
})();
