/* Paul McNeill — portfolio interactions
   Vanilla JS, no dependencies. */

(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('img[src*="shields.io"], img[src*="ghchart.rshah.org"]').forEach(img => {
    img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true });
  });

  const nav        = document.getElementById('nav');
  const navToggle  = document.getElementById('navToggle');
  const navLinks   = document.getElementById('navLinks');
  const progress   = document.querySelector('.scroll-progress');
  const backToTop  = document.querySelector('.back-to-top');

  /* -------- Scroll: nav bg + progress + back-to-top ----------------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct  = docH > 0 ? (y / docH) * 100 : 0;

      if (nav) nav.classList.toggle('scrolled', y > 40);
      if (progress) progress.style.width = pct + '%';
      if (backToTop) backToTop.classList.toggle('is-visible', y > 600);

      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  document.querySelectorAll('[data-copy-email]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const status = button.parentElement.querySelector('[role="status"]');
      try {
        await navigator.clipboard.writeText(button.dataset.copyEmail);
        status.textContent = 'Email address copied.';
      } catch {
        status.textContent = 'Select the email address to copy it, or click it to open your email app.';
      }
    });
  });

  /* -------- Mobile menu --------------------------------------------- */
  let menuOpenedByToggle = false; // distinguishes "close to restore focus" vs "close on link click"
  let lastFocused = null;

  const focusable = () => navLinks ? navLinks.querySelectorAll('a, button') : [];
  function closeMenu({ restoreFocus = true } = {}) {
    if (!navLinks || !navToggle) return;
    navToggle.classList.remove('open');
    navLinks.classList.remove('open');
    if (nav) nav.classList.remove('menu-open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restoreFocus && lastFocused) lastFocused.focus();
    menuOpenedByToggle = false;
  }
  function openMenu() {
    if (!navLinks || !navToggle) return;
    lastFocused = document.activeElement;
    menuOpenedByToggle = true;
    navToggle.classList.add('open');
    navLinks.classList.add('open');
    if (nav) nav.classList.add('menu-open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    const first = focusable()[0];
    if (first) first.focus();
  }
  if (navToggle && navLinks) {
    window.matchMedia('(max-width: 1150px)').addEventListener('change', event => {
      if (!event.matches && navLinks.classList.contains('open')) closeMenu({ restoreFocus: false });
    });
    navToggle.addEventListener('click', () => {
      navLinks.classList.contains('open') ? closeMenu() : openMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (!navLinks.classList.contains('open')) return;
      if (e.key === 'Escape') { closeMenu(); return; }
      if (e.key === 'Tab') {
        const list = Array.from(focusable());
        if (list.length === 0) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* -------- Smooth anchor scroll ------------------------------------
   * Single delegated handler so we close the mobile menu before
   * scrolling, and we don't restore focus to the hamburger (which
   * would scroll the viewport back to the top mid-flight).
   */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();

    // Close mobile menu without restoring focus — the user is navigating away
    if (navLinks && navLinks.classList.contains('open')) {
      closeMenu({ restoreFocus: false });
    }

    const top = target.getBoundingClientRect().top + window.scrollY - 60;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* -------- Reveal on scroll ---------------------------------------- */
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach(el => el.classList.add('is-visible'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const delay = parseInt(getComputedStyle(el).getPropertyValue('--delay')) || 0;
            setTimeout(() => el.classList.add('is-visible'), delay);
            io.unobserve(el);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      reveals.forEach(el => {
        el.classList.add('reveal-pending');
        io.observe(el);
      });
    }
  }

  /* -------- Scroll wheels: lifecycle dial + principles drum ---------- */
  // Each [data-wheel] section pins while its scroller passes and maps the
  // scroll position to --f, a fractional stage index that the dial and drum
  // turn by in CSS. --f eases towards the scroll position so the wheel
  // carries a little weight. Narrow or short screens and reduced motion
  // keep the plain list.
  const wheels = document.querySelectorAll('[data-wheel]');
  if (wheels.length && !reduced) {
    const canPin = window.matchMedia('(min-width: 768px) and (min-height: 560px)');
    const instances = [...wheels].map(section => {
      const scroller = section.querySelector('.wheel__scroller');
      const panels = [...section.querySelectorAll('[data-wheel-panel]')];
      const movers = [...section.querySelectorAll('[data-wheel-goto]')];
      const notches = [...section.querySelectorAll('.drum__notch')];
      const last = Math.max(1, panels.length - 1);
      let target = 0, current = 0, active = -1, raf = 0;

      const setActive = (n) => {
        active = n;
        panels.forEach((p, i) => {
          p.classList.toggle('is-active', i === n);
          p.classList.toggle('is-before', i < n);
        });
        movers.forEach(el => el.classList.toggle('is-active', +el.dataset.wheelGoto === n));
        notches.forEach((el, i) => el.classList.toggle('is-active', i === n));
      };

      const render = () => {
        current += (target - current) * 0.14;
        if (Math.abs(target - current) < 0.001) current = target;
        section.style.setProperty('--f', current.toFixed(4));
        section.style.setProperty('--progress', (current / last).toFixed(4));
        movers.forEach(el => {
          const d = Math.abs(+el.dataset.wheelGoto - current);
          el.style.opacity = Math.max(0.08, 1 - d * 0.42).toFixed(3);
        });
        const n = Math.round(current);
        if (n !== active) setActive(n);
        raf = current === target ? 0 : requestAnimationFrame(render);
      };

      const measure = () => {
        if (!section.classList.contains('is-wheel')) return;
        const rect = scroller.getBoundingClientRect();
        const range = rect.height - window.innerHeight;
        const p = range > 0 ? Math.min(1, Math.max(0, -rect.top / range)) : 0;
        const next = p * last;
        if (next === target && current === target) return;
        target = next;
        if (!raf) raf = requestAnimationFrame(render);
      };

      // Jump the wheel straight to the scroll position, skipping the ease.
      const snap = () => {
        measure();
        current = target;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        render();
      };

      const goTo = (i, behavior) => {
        const range = scroller.offsetHeight - window.innerHeight;
        const top = scroller.getBoundingClientRect().top + window.scrollY + range * (i / last);
        window.scrollTo({ top: Math.round(top) + 1, behavior });
        if (behavior === 'instant') snap();
      };
      movers.forEach(el => el.addEventListener('click', () => goTo(+el.dataset.wheelGoto, 'smooth')));
      // Panels stay in the accessibility tree while faded; a keyboard user who
      // tabs into one is scrolled to its stage so the focused link is visible.
      panels.forEach((p, i) => p.addEventListener('focusin', () => {
        if (section.classList.contains('is-wheel') && i !== active) goTo(i, 'instant');
      }));

      const sync = () => {
        const on = canPin.matches;
        section.classList.toggle('is-wheel', on);
        if (on) snap();
      };
      return { measure, sync };
    });

    let wheelTick = false;
    const onWheelScroll = () => {
      if (wheelTick) return;
      wheelTick = true;
      requestAnimationFrame(() => {
        instances.forEach(w => w.measure());
        wheelTick = false;
      });
    };
    instances.forEach(w => w.sync());
    window.addEventListener('scroll', onWheelScroll, { passive: true });
    window.addEventListener('resize', onWheelScroll, { passive: true });
    canPin.addEventListener('change', () => instances.forEach(w => w.sync()));
  }

  /* -------- Active section in nav ----------------------------------- */
  const sections = document.querySelectorAll('section[id]');
  const navAnchors = document.querySelectorAll('.nav__links a[href^="#"]');
  if (sections.length && navAnchors.length && 'IntersectionObserver' in window) {
    const setActive = (id) => {
      navAnchors.forEach(a => {
        const match = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', match);
        if (match) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    const sectionObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    sections.forEach(s => sectionObs.observe(s));
  }

  /* -------- Lazy-hydrate images with data-src ----------------------- */
  const lazyImgs = document.querySelectorAll('[data-lazy-img] img[data-src]');
  if (lazyImgs.length && 'IntersectionObserver' in window) {
    const li = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const img = entry.target;
        img.src = img.dataset.src;
        img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
        li.unobserve(img);
      });
    }, { rootMargin: '200px 0px' });
    lazyImgs.forEach(i => li.observe(i));
  }

  /* -------- YouTube lite embeds ------------------------------------- */
  document.querySelectorAll('.lite-yt__btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.yt;
      if (!id) return;
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      iframe.title = btn.getAttribute('aria-label') || 'YouTube video';
      iframe.loading = 'lazy';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;';
      btn.replaceWith(iframe);
    }, { once: true });
  });

  /* -------- Lightbox for project galleries -------------------------- */
  const lightbox = document.getElementById('lightbox');
  const galleryItems = document.querySelectorAll('.gallery-item, .aurora-item a, .research__zoom');
  if (lightbox && galleryItems.length) {
    const lbImg = lightbox.querySelector('.lightbox__img');
    const closeBtn = lightbox.querySelector('.lightbox__close');
    let prevFocus = null;

    const open = (src, alt) => {
      prevFocus = document.activeElement;
      lbImg.src = src;
      lbImg.alt = alt || '';
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    };
    const close = () => {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      lbImg.src = '';
      if (prevFocus) prevFocus.focus();
    };

    galleryItems.forEach(btn => {
      btn.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const src = btn.dataset.src || btn.href;
        const alt = btn.querySelector('img')?.alt;
        if (src) open(src, alt);
      });
    });
    closeBtn.addEventListener('click', close);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) close();
    });
  }

  /* -------- Live demo in a phone frame: load only when asked --------- */
  document.querySelectorAll('[data-demo-frame]').forEach((frame) => {
    const button = frame.querySelector('[data-demo-load]');
    const screen = frame.querySelector('[data-demo-screen]');
    if (!button || !screen) return;
    button.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = frame.dataset.src;
      iframe.title = frame.dataset.title || 'Voice AAC app, live demo';
      iframe.setAttribute('allow', 'autoplay');
      screen.replaceChildren(iframe);
      frame.dataset.loaded = '';
      iframe.focus();
    });
  });

  /* -------- Instant navigation (Speculation Rules API) --------------- */
  // Where the browser supports it (Chromium today), start loading a page on
  // this site when the visitor rests the pointer on its link, so the click
  // feels instant. Other browsers ignore this. The built demo apps, files
  // and downloads are left out, and nothing is preloaded on Save-Data.
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!saveData && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prerender: [{
        where: {
          and: [
            { href_matches: '/*' },
            { not: { href_matches: '/demos/*' } },
            { not: { href_matches: '/assets/*' } },
            { not: { href_matches: '/*.*' } },
            { not: { selector_matches: '[download], [target=_blank], [data-no-prerender]' } }
          ]
        },
        eagerness: 'moderate'
      }]
    });
    document.head.appendChild(rules);
  }
})();
