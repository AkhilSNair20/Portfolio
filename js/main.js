/* =========================================================
   Hero motion: loader, intro reveal, avatar tilt,
   custom cursor, magnetic buttons, smooth scroll.
   Uses GSAP (animation library) + Lenis (smooth scroll).
   ========================================================= */
(function () {
  const d = document.documentElement;
  window.__heroReady = true;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // If the animation library failed to load, just show everything.
  if (!window.gsap) { d.classList.remove('js', 'is-loading'); return; }

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  // ---------- Wavy background ----------
  const waves = window.initWaves ? window.initWaves($('[data-waves]'), { reduce: reduce }) : null;
  window.__waves = waves; // handy for testing

  // Small screens: the headline moves up beside the portrait, so it is on the first screen
  const small = matchMedia('(max-width: 900px), (max-height: 500px) and (max-width: 960px) and (orientation: landscape)');
  const placeIntro = function () { if (small.matches) $('.stage__foot').prepend($('.intro')); else $('.stats').before($('.intro')); };
  placeIntro();
  if (small.addEventListener) small.addEventListener('change', placeIntro);

  // ---------- Small menu: slides in when you scroll back up, so nobody gets stuck mid-page ----------
  const dock = document.createElement('nav');
  dock.className = 'dock'; dock.setAttribute('aria-label', 'Quick menu');
  dock.innerHTML = '<a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a>';
  document.body.appendChild(dock);
  let lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    const y = window.scrollY; if (Math.abs(y - lastY) < 8) return;
    const past = $('#work').getBoundingClientRect().top < window.innerHeight * .3, end = $('#contact').getBoundingClientRect().top < window.innerHeight * .5;
    dock.classList.toggle('is-on', y < lastY && past && !end); lastY = y;
  }, { passive: true });

  // ---------- Reduced motion: calm, fully visible page ----------
  if (reduce) { d.classList.remove('js', 'is-loading'); setupCursor(); return; }

  // ---------- Split text into pieces we can animate ----------
  function splitChars(el) {
    const text = el.textContent.trim(); el.textContent = '';
    return Array.from(text).map(function (c) {
      const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; el.appendChild(s); return s;
    });
  }
  function splitWords(root) {
    (function walk(node) {
      Array.from(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(root);
    return $$('.w', root);
  }

  const nameInner = $('.name__inner');
  const chars = splitChars(nameInner);
  const intro = $('.intro');
  const words = splitWords(intro);
  gsap.set([nameInner, intro], { opacity: 1 });
  gsap.set(chars, { yPercent: 110 });
  gsap.set(words, { opacity: 0, y: 14, filter: 'blur(10px)' });

  // ---------- Hero entrance ----------
  const introTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  introTl
    .to(chars, { yPercent: 0, duration: 1.2, stagger: 0.06 }, 0)
    .fromTo('.waves', { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power1.out' }, 0)
    .fromTo('.stage__glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.6 }, 0.1)
    .fromTo('.avatar img', { opacity: 0, y: 90 }, { opacity: 1, y: 0, duration: 1.3 }, 0.15)
    .to(words, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, stagger: 0.035, ease: 'power3.out', clearProps: 'filter' }, 0.35)
    .fromTo('[data-intro]', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out' }, 0.5);
  window.__intro = introTl;

  // ---------- Smooth scroll ----------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 });
    window.__lenis = lenis;
    // keep scroll-triggered animations in sync with the smooth scroll
    if (window.ScrollTrigger) { gsap.registerPlugin(ScrollTrigger); lenis.on('scroll', ScrollTrigger.update); }
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        const id = a.getAttribute('href');
        const target = id.length > 1 && $(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -16 });
        if (location.hash !== id) history.pushState(null, '', id === '#top' ? location.pathname + location.search : id);  // so Back returns to where you were
        target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true });   // keyboard users continue from here
      });
    });
  }

  // ---------- Loading screen: a 3D coin of the face hovers, then flies into the header logo ----------
  if (d.classList.contains('is-loading')) {
    if (lenis) lenis.stop();
    const loader = $('.loader');
    const badge = $('.loader__badge', loader);   // moves (FLIP), never rotates
    const coin = $('.coin', loader);             // rotates / hovers inside it
    const brandBadge = $('.brand__badge');
    // build the coin's thickness: thin discs stacked front-to-back
    const edge = $('.coin__edge', coin);
    for (let z = -6; z <= 6; z += 1) {
      const i = document.createElement('i'); i.style.transform = 'translateZ(' + z + 'px)'; edge.appendChild(i);
    }
    gsap.set(coin, { rotationY: -200, rotationX: 10 });
    // where the big face badge must travel to land exactly on the small header badge
    const flip = function () {
      const a = badge.getBoundingClientRect(), b = brandBadge.getBoundingClientRect();
      return { x: (b.left + b.width / 2) - (a.left + a.width / 2), y: (b.top + b.height / 2) - (a.top + a.height / 2), s: b.width / a.width };
    };
    let f;
    const getF = function () { return f || (f = flip()); };
    const finish = function () {
      d.classList.remove('is-loading');
      loader.remove();
      if (lenis) lenis.start();
      landOnLink();
    };
    // Someone arriving on a direct link (/#contact, from the One Shop pages): the page grows while fonts load,
    // so go to the exact spot once everything is in place, unless they already started scrolling.
    let touched = false;
    ['wheel', 'touchmove', 'keydown'].forEach(function (n) { window.addEventListener(n, function () { if (!d.classList.contains('is-loading')) touched = true; }, { passive: true }); });
    const landOnLink = function () {
      const target = /^#[\w-]+$/.test(location.hash) && $(location.hash);
      if (!target) return;
      const go = function () {
        if (touched) return;
        if (window.ScrollTrigger) ScrollTrigger.refresh();
        if (lenis) { lenis.resize(); lenis.scrollTo(target, { offset: -16, immediate: true, force: true }); } else target.scrollIntoView();
      };
      go();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
      if (document.readyState !== 'complete') window.addEventListener('load', go, { once: true });
    };
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: finish });
    // 1) coin spins in  2) hovers and tilts in the air while the name rises
    // 3) one last turn as it flies into the header logo  4) curtain lifts and the page appears
    tl.fromTo(badge, { opacity: 0, scale: 0.5, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: 1.1, ease: 'power3.out' })
      .to(coin, { rotationY: 0, rotationX: 0, duration: 1.3, ease: 'power3.out' }, 0)
      .fromTo('.loader__glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'power2.out' }, 0.1)
      .from('.loader__name span', { yPercent: 110, duration: 0.7, ease: 'power3.out' }, 0.55)
      .from('.loader__role', { opacity: 0, y: 8, duration: 0.5, ease: 'power2.out' }, 0.8)
      // the hover: a gentle tilt one way, then the other, bobbing up and down
      .to(coin, { rotationY: 24, rotationX: -10, y: -10, duration: 0.65, ease: 'sine.inOut' }, 1.25)
      .to(coin, { rotationY: -16, rotationX: 8, y: 4, duration: 0.65, ease: 'sine.inOut' })
      .add(function () { f = flip(); })
      .addLabel('fly')
      .to('.loader__name, .loader__role, .loader__hint, .loader__glow', { opacity: 0, duration: 0.3 })
      .to(coin, { rotationY: 360, rotationX: 0, y: 0, duration: 0.95, ease: 'power2.inOut' }, '<')
      // getF(): measure lazily, so skipping/jumping past the measuring step can't break the flight
      .to(badge, { x: function () { return getF().x; }, y: function () { return getF().y; }, scale: function () { return getF().s; },
                   duration: 0.95, ease: 'expo.inOut' }, '<')
      .to('.loader__bg', { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.95, ease: 'expo.inOut' }, '<0.05')
      .fromTo('.brand__name', { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.6, ease: 'power3.out', immediateRender: false }, '>-0.2')
      .add(function () { introTl.play(); }, '<-0.5');
    // impatient visitor? click / key / scroll skips straight to the end
    const skip = function () { tl.progress(1); };
    loader.addEventListener('click', skip);
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('wheel', skip, { once: true, passive: true });
    window.addEventListener('touchmove', skip, { once: true, passive: true });
    tl.timeScale(2);   // a little quicker, visitors skim
    window.__loader = tl;
  } else {
    introTl.play();
  }

  // ---------- Avatar: a calm, subtle lean toward the cursor ----------
  // (user feedback 2026-12-10: no idle floating, the name stays still, keep the motion small like the reference)
  const stage = $('[data-stage]');
  const avatar = $('[data-avatar]');
  gsap.set(avatar, { transformPerspective: 1400, transformOrigin: '50% 60%' });

  if (finePointer) {
    const q = function (el, prop) { return gsap.quickTo(el, prop, { duration: 1.2, ease: 'power3.out' }); };
    const avRY = q(avatar, 'rotationY'), avRX = q(avatar, 'rotationX'), avX = q(avatar, 'x');
    const gl = $('.stage__glow'), glX = q(gl, 'x'), glY = q(gl, 'y');
    window.addEventListener('pointermove', function (e) {
      const r = stage.getBoundingClientRect();
      if (r.bottom < 0) return; // hero scrolled away
      const nx = gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width - 0.5) * 2);
      const ny = gsap.utils.clamp(-1, 1, ((e.clientY - r.top) / r.height - 0.5) * 2);
      avRY(nx * 4); avRX(-ny * 2); avX(nx * 5);   // a gentle lean, not a swing
      glX(nx * 30); glY(ny * 18);                 // glow follows softly
    });
  }

  // ---------- Magnetic buttons ----------
  if (finePointer) {
    $$('[data-magnetic]').forEach(function (el) {
      const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
      const my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
      el.addEventListener('pointermove', function (e) {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.25);
        my((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      el.addEventListener('pointerleave', function () { mx(0); my(0); });
    });
  }

  setupCursor();

  // ---------- Custom cursor ----------
  function setupCursor() {
    if (!finePointer) return;
    d.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
    const lag = reduce ? 0.01 : 0.45;
    const dX = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3' }), dY = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3' });
    const rX = gsap.quickTo(ring, 'x', { duration: lag, ease: 'power3' }), rY = gsap.quickTo(ring, 'y', { duration: lag, ease: 'power3' });
    window.addEventListener('pointermove', function (e) {
      dX(e.clientX); dY(e.clientY); rX(e.clientX); rY(e.clientY);
      cur.classList.add('is-visible');
    });
    document.addEventListener('mouseleave', function () { cur.classList.remove('is-visible'); });
    const hoverable = 'a, button, [data-cursor]';
    document.addEventListener('pointerover', function (e) {
      const t = e.target.closest(hoverable); if (!t) return;
      cur.classList.add('is-hover');
      const txt = t.getAttribute('data-cursor');
      if (txt) { label.textContent = txt; cur.classList.add('has-label'); }
    });
    document.addEventListener('pointerout', function (e) {
      const t = e.target.closest(hoverable); if (!t || t.contains(e.relatedTarget)) return;
      cur.classList.remove('is-hover', 'has-label');
    });
  }
})();
