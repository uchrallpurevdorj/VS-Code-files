(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // nav
  const nav = $('#nav'), burger = $('#burger');
  const onScroll = () => nav && nav.classList.toggle('is-scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (burger) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open);
    });
    $$('#menu a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); }));
  }

  // mini quiz (home)
  const mq = $('#miniQuiz');
  if (mq) {
    const fb = $('.qcard__fb', mq);
    $$('.opt', mq).forEach(b => b.addEventListener('click', () => {
      const ok = b.dataset.ok === '1';
      if (ok) {
        $$('.opt', mq).forEach(x => { x.disabled = true; });
        b.classList.add('ok');
        fb.style.color = 'var(--success)';
        fb.textContent = 'Зөв! 안전모 = хамгаалалтын малгай. Бүтэн тестээ үргэлжлүүлээрэй.';
      } else {
        b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
        fb.style.color = 'var(--accent)';
        fb.textContent = 'Буруу байна. Дахин оролдоод үзээрэй.';
      }
    }));
  }

  if (!window.gsap || reduce) { $$('.rv').forEach(e => { e.style.opacity = 1; e.style.transform = 'none'; }); return; }
  gsap.registerPlugin(ScrollTrigger);

  // smooth scroll
  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: -80 });
    }));
  }

  // reveals — хурдан гүйлгэх/холбоосоор үсрэхэд алгассан элемент нуугдаж үлдэхгүй байхаар
  const showRv = els => gsap.to(els, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .08, overwrite: true });
  const snapRv = els => gsap.set(els, { opacity: 1, y: 0 });
  ScrollTrigger.batch('.rv', { start: 'top 88%', onEnter: showRv, onEnterBack: snapRv, onLeave: snapRv });
  const sweepRv = () => $$('.rv').forEach(e => { if (e.getBoundingClientRect().top < innerHeight * .88 && +getComputedStyle(e).opacity < .05) snapRv(e); });
  ScrollTrigger.addEventListener('scrollEnd', sweepRv);
  addEventListener('hashchange', () => setTimeout(sweepRv, 50));

  // hero image parallax (Y inset)
  const hi = $('#heroImg');
  if (hi) gsap.fromTo(hi, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '#pinwrap', start: 'top top', end: 'bottom top', scrub: true } });
  $$('[data-parallax]').forEach(img => {
    gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // floating chips
  $$('[data-float]').forEach((el, i) => gsap.to(el, { y: i ? 10 : -10, duration: 2.6 + i * .4, repeat: -1, yoyo: true, ease: 'sine.inOut' }));

  // route draw
  const rp = $('#routePath');
  if (rp) {
    const len = rp.getTotalLength();
    gsap.set(rp, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(rp, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.route', start: 'top 92%', end: 'bottom 45%', scrub: 1 } });
  }
})();
