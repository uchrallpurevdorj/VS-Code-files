// Ichiban Catering — shared: island nav, smooth scroll (Lenis), parallax (GSAP), reveal
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Island nav
  const island = document.getElementById('island');
  const burger = island && island.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = island.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
    });
    island.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      island.classList.remove('open');
      burger.setAttribute('aria-expanded', false);
    }));
  }
  const onScroll = y => island && island.classList.toggle('compact', y > 40);

  // Smooth scroll
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 3.2), smoothWheel: true });
    lenis.on('scroll', e => onScroll(e.scroll));
    window.__lenis = lenis;
    document.querySelectorAll('a[href*="#"]').forEach(a => {
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      a.addEventListener('click', e => {
        const el = document.querySelector(url.hash);
        if (!el) return;
        e.preventDefault();
        lenis.scrollTo(el, { offset: -90 });
        history.replaceState(null, '', url.hash);
      });
    });
  }
  addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  onScroll(scrollY);

  const els = document.querySelectorAll('.rv');
  const hasGsap = window.gsap && window.ScrollTrigger && !reduce;

  if (!hasGsap) {
    if (!('IntersectionObserver' in window) || reduce) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    els.forEach(e => io.observe(e));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Reveal (GSAP handles it; drop CSS transition)
  const groups = [['.sets', '.set'], ['.feats', '.feat'], ['.info-grid', '.info-card'], ['.chips', 'span'], ['.opts', '.opt']];
  const inGroup = el => groups.some(([w, i]) => el.matches(i) && el.closest(w));
  els.forEach(el => {
    el.classList.add('in');
    if (inGroup(el)) return;
    gsap.fromTo(el, { y: 48, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
  els.forEach(e => (e.style.transition = 'none'));

  // Section junctions: content softly fades/blur-in when entering, eases back as it leaves
  document.querySelectorAll('main > section:not(.hero)').forEach(sec => {
    const head = sec.querySelector('.center, .exp-head, .about .wrap > div:last-child');
    if (head) gsap.fromTo(head, { filter: 'blur(6px)' }, { filter: 'blur(0px)', ease: 'none', scrollTrigger: { trigger: sec, start: 'top 100%', end: 'top 70%', scrub: true } });
    gsap.fromTo(sec, { opacity: .35 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 70%', scrub: true } });
  });

  // Staggered groups
  groups.forEach(([wrap, item]) => {
    document.querySelectorAll(wrap).forEach(w => {
      gsap.from(w.querySelectorAll(item), {
        y: 40, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08,
        scrollTrigger: { trigger: w, start: 'top 85%', once: true },
      });
    });
  });

  // Hero: background drifts slower, copy lifts & fades
  const heroBg = document.querySelector('.hero-bg');
  if (heroBg) {
    gsap.fromTo(heroBg, { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power2.out' });
    gsap.to(heroBg, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-copy', { yPercent: -18, opacity: 0, filter: 'blur(6px)', ease: 'none', scrollTrigger: { trigger: '.hero', start: '20% top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-cards', { yPercent: -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '20% top', end: '90% top', scrub: true } });
    gsap.to('.hero-shade', { opacity: .55, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('.hero-copy > *', { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .1, delay: .15 });
    gsap.from('.hero-cards > *', { x: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: .12, delay: .6 });
  }

  // Image parallax inside frames
  document.querySelectorAll('[data-par]').forEach(img => {
    const frame = img.parentElement;
    gsap.fromTo(img, { yPercent: -7 }, {
      yPercent: 7, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Floating leaves
  document.querySelectorAll('.leaf').forEach((leaf, i) => {
    gsap.to(leaf, { yPercent: i % 2 ? -40 : 40, rotate: i % 2 ? 8 : -8, ease: 'none',
      scrollTrigger: { trigger: leaf.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // About badge floats
  const badge = document.querySelector('.badge');
  if (badge) gsap.to(badge, { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
