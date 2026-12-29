/* =========================================================
   Selected work: heading reveal, stacking cards,
   mouse spotlight, and the animated mini visuals.
   ========================================================= */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- Phones: result first, details behind "Read more" (hidden by CSS on bigger screens) ----------
  $$('.work-card').forEach(function (card, i) {
    const metric = $('.work-card__metric', card), desc = $('.work-card__desc', card);
    if (!metric || !desc) return;
    desc.id = 'work-details-' + (i + 1);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'work-card__more';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', desc.id);
    btn.innerHTML = '<span>Read more</span><i aria-hidden="true"></i>';
    btn.setAttribute('aria-label', 'Read more about ' + $('.work-card__title', card).textContent);
    metric.after(btn);
    card.classList.add('can-fold');
    btn.addEventListener('click', function () {
      const open = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.firstChild.textContent = open ? 'Show less' : 'Read more';
      btn.setAttribute('aria-label', (open ? 'Show less about ' : 'Read more about ') + $('.work-card__title', card).textContent);
      if (window.__lenis) window.__lenis.resize();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();   // the page length changed
    });
  });

  // ---------- Build the cluster dots (needed even without animation) ----------
  const CENTERS = [{ x: 110, y: 100 }, { x: 315, y: 92 }, { x: 215, y: 205 }];
  const COLORS = ['#3b7bff', '#7fb2ff', '#cfe0ff'];
  const dotsG = $('.clusters__dots');
  const dots = [];
  if (dotsG) {
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // repeatable randomness
    const gauss = () => (rand() + rand() + rand() - 1.5) * 1.6;
    for (let i = 0; i < 66; i++) {
      const c = i % 3;
      const fx = CENTERS[c].x + gauss() * 26, fy = CENTERS[c].y + gauss() * 20;
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', (2.6 + rand() * 2.2).toFixed(1));
      dot.setAttribute('cx', fx.toFixed(1)); dot.setAttribute('cy', fy.toFixed(1));
      dot.setAttribute('fill', COLORS[c]); dot.setAttribute('opacity', '.9');
      dot.dataset.sx = (45 + rand() * 340).toFixed(1); dot.dataset.sy = (35 + rand() * 215).toFixed(1);
      dotsG.appendChild(dot); dots.push(dot);
    }
  }

  // No animation library, or the visitor asked for less motion → everything stays in its final state.
  if (!window.gsap || !window.ScrollTrigger || reduce) { spotlight(); return; }
  gsap.registerPlugin(ScrollTrigger);

  // ---------- Heading: letters rise, intro words un-blur ----------
  // letters are grouped per word so a line can only break between words
  const titleText = $('.work__title-text');
  const tChars = [];
  const tWords = titleText.textContent.trim().split(/\s+/);
  titleText.textContent = '';
  tWords.forEach(function (word, wi) {
    const wrap = document.createElement('span'); wrap.className = 'word';
    Array.from(word).forEach(function (c) {
      const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; wrap.appendChild(s); tChars.push(s);
    });
    titleText.appendChild(wrap);
    if (wi < tWords.length - 1) titleText.appendChild(document.createTextNode(' '));
  });
  const lead = $('.work__lead');
  const words = lead.textContent.trim().split(/\s+/).map(function (w) {
    const s = document.createElement('span'); s.className = 'w'; s.textContent = w; return s;
  });
  lead.textContent = ''; words.forEach((s, i) => { lead.appendChild(s); if (i < words.length - 1) lead.appendChild(document.createTextNode(' ')); });

  gsap.timeline({ scrollTrigger: { trigger: '.work__head', start: 'top 80%', once: true } })
    .fromTo(tChars, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.035, ease: 'expo.out' })
    .fromTo('.work__title sup, .work__kicker', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 }, 0.3)
    .fromTo(words, { opacity: 0, y: 12, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, stagger: 0.03, ease: 'power3.out', clearProps: 'filter' }, 0.25);

  // ---------- Card text slides in as each card arrives ----------
  $$('.work-card').forEach(function (card) {
    gsap.fromTo($$('.work-card__info > *', card), { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 75%', once: true } });
  });

  // ---------- Stacking: older cards shrink & dim as the next one slides over (desktop only) ----------
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    const cards = $$('.work-card');
    cards.forEach(function (card, i) {
      const next = cards[i + 1]; if (!next) return;
      const st = { trigger: next, start: 'top 60%', end: 'top ' + (20 + (i + 1) * 14) + 'px', scrub: true };
      gsap.to($('.work-card__inner', card), { scale: 0.94, ease: 'none', scrollTrigger: st });
      gsap.to($('.work-card__shade', card), { opacity: 0.25, ease: 'none', scrollTrigger: Object.assign({}, st) });
    });
  });

  // ---------- Mini visuals: each builds a paused timeline, played when it scrolls into view ----------
  const builders = {
    flow: function (el) {
      const tl = gsap.timeline({ paused: true });
      $$('.flow__lines path', el).forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: p.classList.contains('flow__branch') ? '4 5' : L }); });
      tl.fromTo($$('.flow__node', el), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.15, ease: 'back.out(1.6)' })
        .fromTo($$('.flow__lines path', el), { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.1 }, 0.3)
        .fromTo($$('.flow__chip', el), { opacity: 0, scale: 0.6, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.12, ease: 'back.out(2)' }, 0.9)
        .fromTo($('.flow__refresh', el), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.3)
        .add(function () {
          // data pulses travel along the pipeline, forever
          $$('.flow__pulses circle', el).forEach(function (c, i) {
            gsap.fromTo(c, { attr: { cx: 85 + i * 110 }, opacity: 0 },
              { attr: { cx: 125 + i * 110 }, opacity: 1, duration: 0.9, ease: 'power1.inOut', repeat: -1, delay: i * 0.3, repeatDelay: 0.6 });
          });
          gsap.to($('.flow__spin', el), { rotation: 360, svgOrigin: '0 0', duration: 3, ease: 'none', repeat: -1 });
        });
      gsap.set($$('.flow__pulses circle', el), { opacity: 0 });
      return tl;
    },
    clusters: function (el) {
      const tl = gsap.timeline({ paused: true });
      // dots start scattered, then fall into their 3 groups (like the K-means algorithm)
      dots.forEach(d => gsap.set(d, { attr: { cx: d.dataset.sx, cy: d.dataset.sy, fill: '#5a6f96' } }));
      tl.fromTo(dots, { opacity: 0 }, { opacity: 0.9, duration: 0.4, stagger: 0.008 })
        .to(dots, { attr: { cx: (i, d) => d.__fx, cy: (i, d) => d.__fy }, duration: 1.4, ease: 'expo.inOut', stagger: 0.01 }, 0.6)
        .to(dots, { attr: { fill: (i, d) => d.__fill }, duration: 0.6, stagger: 0.005 }, 1.3)
        .fromTo($$('.clusters__labels text', el), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 }, 1.9);
      return tl;
    },
    donut: function (el) {
      const tl = gsap.timeline({ paused: true });
      const num = $('.donut__num', el), counter = { v: 0 };
      tl.fromTo($('.donut__arc', el), { strokeDasharray: '0 100' }, { strokeDasharray: '50 100', duration: 1.4, ease: 'power3.out' })
        .fromTo(counter, { v: 0 }, { v: 50, duration: 1.4, ease: 'power3.out', onUpdate: () => { num.textContent = Math.round(counter.v) + '%'; } }, 0)
        .fromTo($('.venn__a', el), { attr: { cx: 250 } }, { attr: { cx: 282 }, duration: 1.1, ease: 'expo.out' }, 0.5)
        .fromTo($('.venn__b', el), { attr: { cx: 370 } }, { attr: { cx: 338 }, duration: 1.1, ease: 'expo.out' }, 0.5)
        .fromTo($('.t-q', el), { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2.5)' }, 1.3);
      return tl;
    },
    strategy: function (el) {
      const tl = gsap.timeline({ paused: true });
      const lines = $$('.strat__lines path', el);
      lines.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
      tl.fromTo($$('.strat__in > g', el), { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.12, ease: 'power3.out' })
        .to(lines.slice(0, 3), { strokeDashoffset: 0, duration: 0.7, stagger: 0.08, ease: 'power2.inOut' }, 0.4)
        .fromTo($('.strat__hub', el), { opacity: 0, scale: 0.3, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2.2)' }, 0.95)
        .to(lines.slice(3), { strokeDashoffset: 0, duration: 0.7, stagger: 0.08, ease: 'power2.inOut' }, 1.2)
        .fromTo($$('.strat__out > g', el), { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.12, ease: 'power3.out' }, 1.5);
      return tl;
    },
    ads: function (el) {
      const tl = gsap.timeline({ paused: true });
      const num = $('.ads__num', el), counter = { v: 0 };
      tl.fromTo($$('.ads__bar', el), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 1.1, stagger: 0.35, ease: 'expo.out' })
        .fromTo(counter, { v: 0 }, { v: 110, duration: 1.4, ease: 'power3.out', onUpdate: () => { num.textContent = '+' + Math.round(counter.v) + '%'; } }, 0.6)
        .fromTo($$('.ads__chip', el), { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.12, ease: 'power3.out' }, 1.1);
      return tl;
    },
    sales: function (el) {
      const tl = gsap.timeline({ paused: true });
      const num = $('.sales__num', el), counter = { v: 0 }, steps = $('.sales__steps', el);
      tl.fromTo(counter, { v: 0 }, { v: 50, duration: 1.8, ease: 'power3.out', onUpdate: () => { num.textContent = '₹' + Math.round(counter.v) + 'L+'; } })
        .fromTo(steps, { '--fill': 0 }, { '--fill': 1, duration: 1.6, ease: 'power2.inOut' }, 0.2)
        .fromTo($$('li', steps), { opacity: 0.25 }, { opacity: 1, duration: 0.3, stagger: 0.4 }, 0.2)
        .fromTo($$('.sales__chips li', el), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, 1.2);
      return tl;
    }
  };
  // remember each dot's final spot + colour before scattering them
  dots.forEach(d => { d.__fx = d.getAttribute('cx'); d.__fy = d.getAttribute('cy'); d.__fill = d.getAttribute('fill'); });

  window.__viz = {};
  $$('[data-viz]').forEach(function (el) {
    const build = builders[el.dataset.viz]; if (!build) return;
    const tl = build(el);
    window.__viz[el.dataset.viz] = tl;
    ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => tl.play() });
  });

  spotlight();

  // ---------- Spotlight that follows the mouse across each card ----------
  function spotlight() {
    if (!fine) return;
    $$('.work-card__inner').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  // fonts can change heights after load → re-measure trigger points
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
