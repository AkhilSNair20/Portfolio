/* =========================================================
   About + Contact: scroll-lit statement, timeline lines,
   toolkit marquee, contact title, email helpers, local time.
   ========================================================= */
(function () {
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Email: assembled here so spam bots scraping the page can't read it ----------
  const email = ['akhilsnair1279', 'gmail.com'].join('@');
  $$('[data-email]').forEach(a => { a.href = 'mailto:' + email; });
  const copyBtn = $('[data-copy-email]');
  if (copyBtn && navigator.clipboard) {
    copyBtn.hidden = false;
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(email)
        .then(() => toast('Email copied: ' + email))
        .catch(() => toast(email));
    });
  }
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 2400);
  }

  // ---------- Live Bengaluru time ----------
  const timeEl = $('[data-local-time]');
  if (timeEl) {
    const fmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
    const tick = () => { timeEl.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 30000);
  }

  // ---------- Wavy lines behind the contact section (reuses the hero's wave code) ----------
  const cw = $('[data-waves-contact]');
  if (cw && window.initWaves) window.__waves2 = window.initWaves(cw, { reduce: reduce });

  if (!window.gsap || !window.ScrollTrigger || reduce) return; // calm mode: everything already visible
  gsap.registerPlugin(ScrollTrigger);

  // ---------- Statement: words light up one by one as you scroll ----------
  const statement = $('[data-scrub-words]');
  const words = [];
  (function walk(node) {
    Array.from(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'sw'; s.textContent = part; frag.appendChild(s); words.push(s);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) walk(n);
    });
  })(statement);
  gsap.fromTo(words, { opacity: 0.45 }, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 70%', scrub: true }
  });

  // ---------- Simple fade-ups ----------
  $$('.about [data-reveal], .contact [data-reveal]').forEach(function (el) {
    gsap.fromTo(el, { opacity: 0, y: 28 }, {
      opacity: 1, y: 0, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // ---------- Timelines: the line "draws" down as you scroll; entries slide in ----------
  $$('.timeline').forEach(function (tl) {
    gsap.fromTo(tl, { '--line': 0 }, {
      '--line': 1, ease: 'none',
      scrollTrigger: { trigger: tl, start: 'top 78%', end: 'bottom 55%', scrub: true }
    });
    gsap.fromTo($$('li', tl), { opacity: 0, x: -16 }, {
      opacity: 1, x: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out',
      scrollTrigger: { trigger: tl, start: 'top 82%', once: true }
    });
  });

  // ---------- Recognition rows ----------
  gsap.fromTo('.recog__list li', { opacity: 0, y: 24 }, {
    opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: '.recog__list', start: 'top 82%', once: true }
  });

  // ---------- Toolkit marquee: endless slide; speeds up when you scroll fast; slows on hover ----------
  const tracks = $$('.marquee__track');
  tracks.forEach(function (track) {
    const dir = Number(track.dataset.dir) || 1;
    track._tw = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 40, ease: 'none', repeat: -1 });
    track._base = 1;
    track.parentElement.addEventListener('pointerenter', () => { track._base = 0.25; gsap.to(track._tw, { timeScale: 0.25, duration: 0.6 }); });
    track.parentElement.addEventListener('pointerleave', () => { track._base = 1; gsap.to(track._tw, { timeScale: 1, duration: 0.6 }); });
  });
  window.__marquee = tracks.map(t => t._tw);
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: function (self) {
      const boost = Math.min(5, 1 + Math.abs(self.getVelocity()) / 500);
      tracks.forEach(function (t) {
        gsap.to(t._tw, { timeScale: t._base * boost, duration: 0.2, overwrite: true,
          onComplete: () => gsap.to(t._tw, { timeScale: t._base, duration: 1.2, ease: 'power2.out' }) });
      });
    }
  });
  // pause the marquee when it's off-screen (saves battery)
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onToggle: self => tracks.forEach(t => self.isActive ? t._tw.resume() : t._tw.pause())
  });

  // ---------- Contact title: letters rise word by word ----------
  const title = $('.contact__title');
  const chars = [];
  Array.from(title.childNodes).forEach(function (n) {
    if (n.nodeType !== 3) return; // keep the <br>
    const frag = document.createDocumentFragment();
    n.textContent.trim().split(/\s+/).forEach(function (w, i, arr) {
      const word = document.createElement('span'); word.className = 'word';
      Array.from(w).forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; word.appendChild(s); chars.push(s); });
      frag.appendChild(word);
      if (i < arr.length - 1) frag.appendChild(document.createTextNode(' '));
    });
    title.replaceChild(frag, n);
  });
  title.classList.add('is-split');
  gsap.fromTo(chars, { yPercent: 115 }, {
    yPercent: 0, duration: 1.1, stagger: 0.03, ease: 'expo.out',
    scrollTrigger: { trigger: title, start: 'top 80%', once: true }
  });

  // (magnetic pull for the contact buttons is handled by main.js, which covers every [data-magnetic])

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
