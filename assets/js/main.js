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

  const preferences = document.querySelector('.nav .preferences');
  if (preferences) {
    const summary = preferences.querySelector('summary');
    preferences.addEventListener('focusin', event => {
      preferences.querySelectorAll('.is-open').forEach(picker => {
        if (!picker.contains(event.target)) picker.querySelector('[aria-expanded="true"]').click();
      });
    });
    const dismiss = event => {
      if (!preferences.contains(event.target)) preferences.open = false;
    };
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
    preferences.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !preferences.open) return;
      if (preferences.querySelector('.is-open')) return;
      preferences.open = false;
      summary.focus();
    });
  }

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

  const atlas = document.querySelector('.atlas');
  const index = document.getElementById('portfolioIndex');
  let library, openedHash;
  if (atlas && index && window.HTMLDialogElement) {
    library = document.createElement('dialog');
    library.className = 'atlas-library';
    library.setAttribute('aria-label', 'Portfolio index');
    index.before(library);
    library.append(index);
    index.querySelector('.atlas-bar').hidden = false;
    index.querySelector('.atlas-bar button').onclick = () => library.close();
    library.addEventListener('click', event => {
      if (event.target === library) library.close();
    });
    library.addEventListener('close', () => {
      if (!library.open && location.hash === openedHash && index.contains(document.getElementById(location.hash.slice(1)))) {
        history.replaceState(null, '', location.href.split('#')[0]);
      }
    });
  }

  function openDirectory(target) {
    if (!target) return false;
    const panel = target.closest('.directory > details');
    if (panel) panel.open = true;
    if (!library || !index.contains(target)) return false;
    openedHash = location.hash;
    if (!library.open) library.showModal();
    library.scrollTop = target === index ? 0 :
      target.getBoundingClientRect().top - library.getBoundingClientRect().top +
      library.scrollTop - index.querySelector('.atlas-bar').offsetHeight;
    return true;
  }

  function openFragment() {
    openDirectory(document.getElementById(location.hash.slice(1)));
  }
  openFragment();
  window.addEventListener('hashchange', openFragment);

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
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    const handled = e.defaultPrevented;
    e.preventDefault();

    // Close mobile menu without restoring focus — the user is navigating away
    if (navLinks && navLinks.classList.contains('open')) {
      closeMenu({ restoreFocus: false });
    }

    if (handled || openDirectory(target)) return;
    if (link.closest('.reader-links,.study-paths')) {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({preventScroll: true});
    }
    const top = target.getBoundingClientRect().top + window.scrollY - (nav ? nav.offsetHeight + 8 : 0);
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
      btn.hidden = true;
      btn.after(iframe);
    });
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

/* A small orthographic scene. World coordinates are east, south, height.
   Cache the static islands while water, sails and the lantern move. */
(() => {
  const atlas = document.querySelector('.atlas');
  if (!atlas) return;
  const canvas = atlas.querySelector('canvas');
  const surface = canvas.getContext('2d');
  const land = document.createElement('canvas');
  const terrain = land.getContext('2d');
  if (!surface || !terrain) return;
  let ctx = surface;
  const places = [
    ['research', -151, -128, 100, '#9eafff'],
    ['contact', 146, -120, 132, '#ffd28b'],
    ['projects', -149, 127, 119, '#66ebfe'],
    ['lab', 153, 127, 107, '#e5a1ff']
  ].map(([id,x,y,height,color]) => ({
    id,x,y,height,color,link: atlas.querySelector('.atlas__map [data-visit="'+id+'"]')
  }));
  let angle = -.06, turn = angle, selected = 'home', frame, seed;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const tau = Math.PI * 2;
  let sin, cos;
  const depth = (x,y) => x*sin + y*cos;
  const project = ([x,y,z]) => [380 + x*cos - y*sin, 320 + depth(x,y)*.56 - z*.83];

  function path(points, color, width = 0) {
    ctx.beginPath();
    points.forEach(point => ctx.lineTo(...project(point)));
    if (width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    } else {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function glow(point, radius, color) {
    const [x,y] = project(point);
    const gradient = ctx.createRadialGradient(x,y,0,x,y,radius);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function ring(x,y,z,r,n,offset=0) {
    return Array.from({length:n}, (_,i) => {
      const a = tau*i/n + offset;
      return [x+r*Math.cos(a), y+r*Math.sin(a), z];
    });
  }
  function walls(base, roof, colors) {
    base.forEach((a,i) => {
      const j = (i+1)%base.length, b = base[j];
      if ((b[0]-a[0])*cos - (b[1]-a[1])*sin > 0) return;
      path([a,b,roof[j],roof[i]], colors[i%colors.length]);
    });
  }
  function solid(x,y,z,r,h,top,n,face,sides) {
    const roof = ring(x,y,z+h,top,n,Math.PI/n);
    walls(ring(x,y,z,r,n,Math.PI/n),roof,sides);
    if (top) path(roof,face);
  }
  const steel = ['#364575','#5569a0','#243561','#324675'];
  const white = ['#bacbe2','#eff5ff','#92a9ca','#657db1'];
  function tower(x,y,r,h,color) {
    solid(x,y,0,r,h,r,4,'#b6caed',steel);
    solid(x,y,h,r*.78,5,r*.78,4,'#627cb1',steel);
    for (let z=7; z<h-3; z+=9) {
      const d = r*.71;
      for (let k=-d+3; k<d-3; k+=7) {
        path([[x+k,y+d,z],[x+k+4,y+d,z]],random()>.25?color:'#30416d',3);
      }
    }
  }
  function landmark({id,x,y,color}) {
    const part = (z,r,h,top,n,face,sides) => solid(x,y,z,r,h,top,n,face,sides);
    if (id==='contact') {
      part(0,31,10,31,12,'#ccd3e5',steel);
      for (let i=0; i<4; i++) part(10+i*21,23-i*2,21,21-i*2,12,color,i%2?['#e05d58','#ff8760','#a33e53']:white);
      part(94,23,6,23,12,'#354172',steel);
      part(100,14,18,14,8,color,['#fff2ab','#ffc76c']);
      part(118,22,15,1,12,'#ff9965',['#d85654','#ff815e','#a94253']);
      glow([x,y,109],46,'#ffdb7faa');
    } else if (id==='research') {
      part(0,52,12,52,16,'#8495c2',steel);
      part(12,43,26,43,16,color,white);
      part(38,45,6,45,16,color,steel);
      for(let i=0;i<7;i++) {
        const radius = j => Math.sqrt(49-j*j)*6;
        part(44+i*6,radius(i),6,radius(i+1),16,color,['#7686bd','#879cdb','#bac9fa','#6675b1']);
      }
      path([[x,y,72],[x-41,y+14,97]],'#263354',16);
      path([[x-37,y+13,95],[x-45,y+15,100]],color,19);
    } else if (id==='projects') {
      tower(x+19,y-17,31,99,color);
      tower(x-28,y+2,29,71,color);
      tower(x+12,y+27,26,49,color);
      tower(x+57,y+13,17,28,'#ffdfa4');
    } else {
      part(0,57,10,57,8,'#6d78ad',steel);
      part(10,50,4,50,8,'#283862',[color]);
      for (const [dx,dy,r,h] of [[-24,-9,14,47],[4,0,22,82],[29,12,13,38],[-14,23,11,27]]) {
        solid(x+dx,y+dy,14,r,h*.68,r,6,color,['#9a63da','#d49bff','#7852bb']);
        solid(x+dx,y+dy,14+h*.68,r,h*.32,0,6,color,['#e8c8ff','#bf8aff','#9462e7']);
      }
      glow([x,y,67],70,'#dfa4ff66');
    }
  }
  function island(place) {
    const {x,y,id,color} = place;
    seed = 713 + id.charCodeAt(0)*121;
    const rim = ring(x,y,0,1,26).map(([u,v]) => {
      const r=103+random()*24;
      return [x+(u-x)*r,y+(v-y)*r,0];
    });
    const layer = (scale,z) => rim.map(([u,v]) => [x+(u-x)*scale,y+(v-y)*scale,z]);
    glow([x,y,-26],168,selected===id?color+'77':'#1facce48');
    place.layer = layer;
    walls(layer(.94,-30),layer(1,-6),['#26365a','#42577c','#2f406b','#526581']);
    walls(layer(1,-6),rim,['#408888','#62b4a7','#42959b']);
    path(rim,'#307b78');
    const meadow=layer(.86,.1);
    path(meadow,selected===id?'#58ac91':'#409688');
    path([...meadow,meadow[0]],'#7ce5bd88',1);
    for (const [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0]]) {
      path([[x,y,0],[x+dx*101,y+dy*101,0]],'#95bd9e',7);
    }
    const objects=[{x,y,draw:()=>landmark(place)}];
    for(let i=0;i<34;i++) {
      const a=random()*tau, r=72+random()*30;
      const u=x+Math.cos(a)*r, v=y+Math.sin(a)*r;
      if(Math.abs(u-x)<12 || Math.abs(v-y)<12) continue;
      const h=13+random()*25;
      objects.push({x:u,y:v,draw:()=>{
        path([[u,v,0],[u+12,v+6,0]],'#246863',7);
        solid(u,v,0,3,7,3,5,'#645966',steel);
        solid(u,v,5,h*.31,h*.72,0,6,color,['#114854','#206761','#154e50']);
        solid(u,v,h*.45,h*.24,h*.65,0,6,color,['#228475','#46b699','#196365']);
      }});
    }
    objects.sort((a,b)=>depth(a.x,a.y)-depth(b.x,b.y)).forEach(o=>o.draw());
    const [u,v] = project([x,y,y>0 ? -126 : place.height+12]);
    place.link.style.left = (u/7.6)+'%';
    place.link.style.top = (v/6)+'%';
  }
  function paintLand() {
    ctx = terrain;
    sin = Math.sin(angle);
    cos = Math.cos(angle);
    ctx.clearRect(0,0,760,600);
    for(const [a,b] of [[0,1],[2,3],[0,2],[1,3]]) {
      const start=places[a], end=places[b];
      const at = t => [start.x+(end.x-start.x)*t,start.y+(end.y-start.y)*t,0];
      path([at(.31),at(.69)],'#233554',17);
      path([at(.31),at(.69)],'#cd9869',10);
      for(let i=32;i<69;i+=4) {
        const [x,y]=at(i/100);
        path([[x,y,-25],[x,y,6]],'#374167',3);
        glow([x,y,6],6,'#ffda91ff');
      }
    }
    [...places].sort((a,b)=>depth(a.x,a.y)-depth(b.x,b.y)).forEach(island);
    ctx = surface;
  }

  // A rounded route keeps the hulls outside the four headlands.
  function route(a) {
    const u = Math.cos(a), v = Math.sin(a);
    const r = 321 / Math.pow(u**4 + v**4, .25);
    return [r*u,r*v];
  }
  function sail(a, size, time) {
    const [x,y] = route(a);
    const [nx,ny] = route(a+.001);
    const bearing = Math.atan2(ny-y,nx-x);
    const dx = Math.cos(bearing), dy = Math.sin(bearing);
    const bob = 1.7*Math.sin(time*2.4+a*4);
    const point = (u,v,z) => [x+size*(u*dx-v*dy),y+size*(u*dy+v*dx),-29+size*(z+bob)];
    for (const side of [-1,1]) {
      path([point(-14,side*4,0),point(-31,side*10,0),point(-55,side*13,0)],'#b5f5fa70',1.4);
      path([point(-16,side*6,8),point(21,0,8),point(12,0,1),point(-12,side*4,1)],'#da8466');
    }
    path([point(-16,-6,8),point(-16,6,8),point(21,0,8)],'#ffe1b6');
    path([point(0,0,8),point(0,0,43)],'#d6eaff',1.5);
    path([point(0,0,42),point(-3,1,12),point(-17,8,12)],'#fff3d7');
    path([point(2,0,36),point(3,0,12),point(16,-3,12)],'#a6ddff');
    glow(point(0,0,43),4,'#ffe3a9ee');
  }

  function beacon(time) {
    const {x,y} = places.find(p => p.id === 'contact');
    const source = [x,y,109];
    const direction = time*tau/11 + 2.84;
    const reach = a => [x+242*Math.cos(a),y+242*Math.sin(a),77];
    const light = ctx.createLinearGradient(...project(source),...project(reach(direction)));
    light.addColorStop(0,'#fffac6ca');
    light.addColorStop(.36,'#ffe09248');
    light.addColorStop(1,'#ffde8600');
    path([source,reach(direction-.16),reach(direction+.16)],light);
    path([source,reach(direction-.045),reach(direction+.045)],light);
    glow(source,30+12*Math.sin(direction+angle),'#fff0b899');
  }

  seed = 87421;
  const ripples = Array.from({length:820}, () => {
    const x=random()*730-365, y=random()*844-422;
    return {x,y,length:random()*14+3,fade:1-(x/365)**2-(y/422)**2};
  }).filter(r => r.fade>0);

  const fleet = [{offset:1.53,size:1},{offset:3.96,size:.78},{offset:5.69,size:.85}];
  let time = 0;
  function draw() {
    ctx.clearRect(0,0,760,600);
    for (const r of ripples) {
      const wave = Math.sin(r.x*.032+r.y*.12-time*1.6);
      const x = r.x + 5*wave;
      ctx.globalAlpha = r.fade*(.5+.37*wave);
      path([[x,r.y,-30],[x+r.length,r.y,-30]],'#86dbfb',1.5);
    }
    for (const place of places) {
      for (let i=0;i<3;i++) {
        const phase = (time*.25+i/3)%1;
        const crest = place.layer(1.01+phase*.25,-30);
        ctx.globalAlpha = .47*Math.sin(Math.PI*phase);
        path([...crest,crest[0]],'#93eaff',1.5);
      }
    }
    ctx.globalAlpha = 1;
    fleet.forEach(({offset,size}) => sail(offset+time*tau/86,size,time));
    ctx.drawImage(land,0,0,760,600);
    beacon(time);
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = atlas.querySelector('[data-motion]');
  const library = document.querySelector('.atlas-library');
  let paused = motion.matches, visible = true, last = 0;

  function tick(now) {
    frame = null;
    if (!visible || document.hidden || (library && library.open)) return;
    const moving = angle !== turn;
    if (!moving && paused) return;
    if (moving || now-last >= 1000/30 - 1) {
      if (!paused && last) time += Math.min(.1,(now-last)/1000);
      last = now;
      if (moving) {
        angle += (turn-angle)*.24;
        if (motion.matches || Math.abs(turn-angle)<.002) angle=turn;
        paintLand();
      }
      draw();
    }
    if (!paused || angle !== turn) frame = requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    last = 0;
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label',pause.textContent+' island animation');
    frame = requestAnimationFrame(tick);
  }
  pause.onclick = () => { paused = !paused; restart(); };
  motion.addEventListener('change', () => { paused = motion.matches; restart(); });
  document.addEventListener('visibilitychange',restart);
  if (library) library.addEventListener('close',restart);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    }).observe(canvas);
  }
  function resize() {
    const scale = Math.min(2,canvas.clientWidth*devicePixelRatio/760);
    canvas.width = land.width = Math.round(760*scale);
    canvas.height = land.height = Math.round(600*scale);
    for (const layer of [surface,terrain]) layer.setTransform(canvas.width/760,0,0,canvas.height/600,0,0);
    paintLand();
    draw();
  }
  resize();
  restart();
  window.addEventListener('resize',resize);
  function rotate(next) {
    turn = Math.max(-.32,Math.min(.32,next));
    if (turn === angle) {
      paintLand();
      draw();
    } else if (!frame) frame = requestAnimationFrame(tick);
  }
  const cases = atlas.querySelectorAll('[data-case]');
  let current=0;
  function visit(id) {
    selected=id;
    atlas.dataset.active=id;
    atlas.querySelectorAll('[data-place]').forEach(panel => {
      panel.hidden=panel.dataset.place!==id;
    });
    places.forEach(place=>{
      if(place.id===id) place.link.setAttribute('aria-current','true');
      else place.link.removeAttribute('aria-current');
    });
    const place = places.find(item=>item.id===id);
    rotate(place ? Math.sign(place.x)*.17 : -.06);
  }
  atlas.querySelector('.atlas__tools').hidden=false;
  atlas.addEventListener('click',event=>{
    const button=event.target.closest('[data-visit],[data-turn],[data-step]');
    if(!button || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    if(button.dataset.visit) {
      visit(button.dataset.visit);
      if(button.closest('[hidden]')) atlas.querySelector('[data-place="projects"] [data-case]:not([hidden]) a').focus({preventScroll:true});
    }
    if(button.dataset.turn) rotate(turn+Number(button.dataset.turn)*.16);
    if(button.dataset.step) {
      cases[current].hidden=true;
      current=(current+Number(button.dataset.step)+cases.length)%cases.length;
      cases[current].hidden=false;
      cases[current].querySelector('[data-step="'+button.dataset.step+'"]').focus({preventScroll:true});
    }
  });
  document.querySelectorAll('.nav a[href^="#"]').forEach(link=>{
    const id=link.hash.slice(1);
    if (id === 'projects') return; // Work opens the searchable directory.
    const destination=id==='page-top'?'home':id;
    if(!atlas.querySelector('[data-place="'+destination+'"]')) return;
    link.addEventListener('click',event=>{
      event.preventDefault();
      visit(destination);
    });
  });
  let drag, tapped = false;
  canvas.addEventListener('pointerdown',event=>{
    tapped=false;
    drag={x:event.clientX,start:angle,moved:false};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag) return;
    const delta=event.clientX-drag.x;
    if(Math.abs(delta)>5) drag.moved=true;
    if(drag.moved) rotate(drag.start+delta/canvas.clientWidth);
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('pointerup',()=>{
    tapped=drag && !drag.moved;
    drag=null;
  });
  // Changing panels on pointerup can shift a map label under a pending touch click.
  canvas.addEventListener('click',event=>{
    if(!tapped) return;
    tapped=false;
    const box=canvas.getBoundingClientRect();
    const u=(event.clientX-box.left)*760/box.width;
    const v=(event.clientY-box.top)*600/box.height;
    const hit=places.find(({x,y})=>{
      const [cx,cy]=project([x,y,22]);
      return ((u-cx)/118)**2+((v-cy)/96)**2<1;
    });
    if(hit) visit(hit.id);
  });
})();

/* The pilot examples remain readable without JavaScript. */
(() => {
  const options = document.querySelector('.advisory__options');
  if (!options) return;
  const buttons = options.querySelectorAll('button');
  function choose(active) {
    buttons.forEach(button => {
      const selected = button === active;
      button.setAttribute('aria-pressed', String(selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
    });
  }
  buttons.forEach(button => button.addEventListener('click', () => choose(button)));
  choose(buttons[0]);
  options.hidden = false;
})();

/* Illustrated walkthroughs. The active label's progress line is the clock. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-walkthrough]').forEach(figure => {
    const buttons = [...figure.querySelectorAll('.plate__labels button')];
    const notes = figure.querySelector('.plate__notes');
    const scenes = figure.querySelectorAll('.plate__scene');
    const play = figure.querySelector('[data-play]');
    const count = figure.querySelector('.plate__position');
    const caption = figure.querySelector('.plate__caption');
    if (!buttons.length || notes.children.length !== buttons.length) return;

    let current = 0;
    let mode = motion.matches ? 'manual' : 'playing';
    let visible = !('IntersectionObserver' in window);

    function sync() {
      const running = mode === 'playing' && visible && !document.hidden;
      figure.classList.toggle('is-frozen', !visible || document.hidden || mode === 'paused');
      figure.dataset.mode = mode;
      notes.setAttribute('aria-live', running ? 'off' : 'polite');
      play.textContent = motion.matches ? (current === buttons.length-1 ? 'Start again' : 'Next') :
        mode === 'playing' ? 'Pause' : mode === 'ended' ? 'Replay' :
        mode === 'paused' ? 'Resume' : 'Play';
    }

    function show(index) {
      current = index;
      sync();
      figure.dataset.stage = String(index + 1);
      count.textContent = figure.dataset.walkthrough + ' ' + (index+1) + ' of ' + buttons.length;
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        scenes[i].classList.toggle('is-current', i === index);
        notes.children[i].classList.toggle('is-current', i === index);
      });
    }

    buttons.forEach((button, i) => {
      button.disabled = false;
      button.addEventListener('click', () => {
        mode = 'manual';
        show(i);
      });
      // Also let a pointer select the drawing above the keyboard-accessible label.
      scenes[i].addEventListener('click', () => button.click());
      button.querySelector('.plate__timer').addEventListener('animationend', () => {
        if (mode !== 'playing' || current !== i) return;
        if (i+1 < buttons.length) show(i+1);
        else {
          mode = 'ended';
          sync();
        }
      });
    });
    play.addEventListener('click', () => {
      if (motion.matches) {
        show((current+1) % buttons.length);
      } else if (mode === 'ended') {
        mode = 'playing';
        show(0);
      } else {
        mode = mode === 'playing' ? 'paused' : 'playing';
        sync();
      }
    });
    motion.addEventListener('change', () => {
      mode = 'manual';
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .4;
        sync();
      }, { threshold: [0,.4] }).observe(figure);
    }
    caption.hidden = true;
    figure.querySelector('.plate__reader').hidden = false;
    show(0);
  });
})();

// Estimate a weekly workload locally. Only compare complete, valid inputs.
(() => {
  const trial = document.querySelector('.trial');
  if (!trial) return;
  const fields = [...trial.querySelectorAll('input')];
  const chart = trial.querySelector('.trial__chart');
  const result = trial.querySelector('output');
  function duration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h && h.toLocaleString('en-GB') + 'h', m && m + 'm'].filter(Boolean).join(' ');
  }
  function update() {
    const invalid = fields.find(field => !field.validity.valid);
    chart.hidden = !!invalid;
    if (invalid) {
      result.textContent = invalid.labels[0].textContent + ' must be a whole number from 1 to ' + invalid.max + '.';
      return;
    }
    const [tasks, now, test] = fields.map(field => field.valueAsNumber);
    const times = [now * tasks, test * tasks];
    const difference = times[0] - times[1];
    [...chart.children].forEach((row, i) => {
      row.querySelector('i').style.width = 100 * times[i] / Math.max(...times) + '%';
      row.querySelector('b').textContent = duration(times[i]);
    });
    result.textContent = difference === 0 ? 'No change in weekly workload' :
      duration(Math.abs(difference)) + (difference > 0 ? ' less' : ' more') + ' work per week';
  }
  trial.addEventListener('input', update);
  update();
  trial.open = matchMedia('(min-width: 900px)').matches;
  trial.hidden = false;
})();

/* Keep the article in document order for printing, embedded demos and old links. */
(() => {
  const post = document.querySelector('[data-guide]');
  if (!post) return;
  const bar = post.querySelector('.chapters');
  const picker = bar.querySelector('select');
  const all = bar.querySelector('[data-all]');
  const story = post.querySelector('#story');
  const chapters = [];
  const add = (id, title, node) => {
    const chapter = {id, title, nodes: [node]};
    chapters.push(chapter);
    return chapter;
  };
  let current;
  for (const node of story.children) {
    if (node.matches('script, style')) continue;
    if (node.matches('h2[id], h3[id]')) {
      const id = (node.querySelector('[id]') || node).id;
      current = add(id, node.textContent.replace(/^[^a-zA-Z0-9]+/, ''), node);
    } else if (node.matches('.voice-play')) {
      current = add('voice-play-title', 'Try word prediction', node);
    } else if (current) {
      current.nodes.push(node);
    }
  }
  if (!chapters.length) return;
  for (const [selector, title] of [
    ['.post__arch', 'System diagram'], ['#video', 'Video demo'],
    ['#preview', 'Screenshot'], ['#project-gallery', 'Image gallery'],
    ['#project-details', 'Project details']
  ]) {
    const node = post.querySelector(selector);
    if (node) add(node.id, title, selector === '#project-details' ? node : node.closest('.container'));
  }
  chapters.forEach(({title}, i) => picker.add(new Option(
    (i+1) + ' / ' + chapters.length + '   ' + title, i)));
  const jump = post.querySelector('.jump-chapter');
  chapters.forEach(({title}, i) => jump.add(new Option(title, i)));
  jump.hidden = false;
  jump.onchange = () => {
    if (!jump.value) return;
    returnLink = jump;
    navigate(Number(jump.value));
    jump.selectedIndex = 0;
  };
  const pages = post.querySelector('.gallery-pages');
  if (pages) {
    const items = [...post.querySelectorAll('.post__gallery .gallery-item')];
    const size = 6;
    const count = Math.ceil(items.length / size);
    let page = 0;
    function displayImages(index) {
      page = (index + count) % count;
      const start = page * size;
      const end = Math.min(start + size, items.length);
      items.forEach((item, i) => item.classList.toggle('gallery-off', i < start || i >= end));
      pages.querySelector('span').textContent = (start + 1) + '–' + end + ' of ' + items.length;
    }
    pages.firstElementChild.onclick = () => displayImages(page - 1);
    pages.lastElementChild.onclick = () => displayImages(page + 1);
    displayImages(0);
  }
  const cover = post.querySelector('.post__hero');
  const intro = cover.querySelectorAll('.post__back,.reader-intro,.paths,.paths__links');
  let active = -1;
  let full = false;
  let returnLink;

  function show(index, focus) {
    active = index;
    const home = index === -1;
    post.dataset.view = home ? 'home' : full ? 'all' : 'chapter';
    bar.hidden = home;
    if (pages) pages.hidden = full;
    picker.selectedIndex = index;
    all.setAttribute('aria-pressed', String(full));
    all.textContent = full ? 'One chapter' : 'Read all';
    intro.forEach(node => node.classList.toggle('chapter-off', !home && !full));
    chapters.forEach(({nodes}, i) => nodes.forEach(node => {
      const hide = !full && index !== i;
      if (hide && !node.classList.contains('chapter-off')) {
        node.querySelectorAll('audio, video').forEach(media => media.pause());
        node.querySelectorAll('.post__video iframe').forEach(frame => {
          frame.previousElementSibling.hidden = false;
          frame.remove();
        });
      }
      node.classList.toggle('chapter-off', hide);
    }));
    cover.classList.toggle('chapter-off', !home && !full && chapters[index].id !== 'project-details');
    story.parentElement.classList.toggle('chapter-off', !full &&
      (home || !story.contains(chapters[index].nodes[0])));
    if (focus) {
      window.scrollTo({top: 0, behavior: 'instant'});
      if (home) {
        const link = returnLink || jump;
        link.focus({preventScroll:true});
        if (link.getBoundingClientRect().bottom > innerHeight) link.scrollIntoView({block: 'center'});
      }
      else if (!bar.contains(document.activeElement)) picker.focus({preventScroll:true});
    }
  }
  function find(target) {
    if (target === story) return 0;
    return chapters.findIndex(c => c.nodes.some(node => node.contains(target)));
  }
  function navigate(index) {
    const hash = index < 0 ? '' : '#' + chapters[index].id;
    if (location.hash !== hash) history.pushState(null, '', location.pathname + location.search + hash);
    full = false;
    show(index, true);
  }
  function restore() {
    const target = document.getElementById(location.hash.slice(1));
    const index = target ? find(target) : -1;
    full = false;
    show(index, false);
    if (index >= 0) requestAnimationFrame(() => {
      const anchor = target.closest('.aurora-tabcontent');
      if (anchor) target.scrollIntoView({block: 'start'});
      else window.scrollTo({top: 0, behavior: 'instant'});
    });
  }
  picker.onchange = () => navigate(picker.selectedIndex);
  bar.querySelectorAll('[data-move]').forEach(button => {
    button.onclick = () => navigate((active + Number(button.dataset.move) + chapters.length) % chapters.length);
  });
  all.onclick = () => {
    full = !full;
    show(active, true);
  };
  post.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented || !link.hash) return;
    const index = find(document.getElementById(link.hash.slice(1)));
    if (!full && index === active && index >= 0 && !link.closest('.paths')) return;
    if (index < 0 && !link.closest('.chapters')) return;
    event.preventDefault();
    if (link.closest('.paths,.paths__links,.case-preview')) returnLink = link;
    navigate(index);
  });
  window.addEventListener('hashchange', restore);
  restore();
})();

// Keep each Lab demo mounted so switching back preserves the visitor's input.
(() => {
  const menu = document.querySelector('.demo-choices');
  if (!menu) return;
  const links = [...menu.querySelectorAll('a')];
  const demos = links.map(link => document.getElementById(link.hash.slice(1)));
  if (demos.some(panel => !panel)) return;
  function choose(index, move) {
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      const inactive = index !== i;
      demos[i].classList.toggle('demo-off', inactive);
      if (inactive) demos[i].querySelectorAll('video, audio').forEach(player => player.pause());
    });
    if (move) menu.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  links.forEach((link, i) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, '', link.hash);
    choose(i, true);
  }));
  function restore() {
    const target = document.getElementById(location.hash.slice(1));
    const index = demos.findIndex(panel => panel.contains(target));
    choose(Math.max(0, index), false);
    if (index >= 0) requestAnimationFrame(() => menu.scrollIntoView({block: 'start', behavior: 'instant'}));
  }
  window.addEventListener('hashchange', restore);
  restore();
})();

// Preview one app at a time. Section links work as ordinary anchors without JS.
(() => {
  const shelf = document.querySelector('.app-shelf');
  if (!shelf) return;
  const links = [...shelf.querySelectorAll('nav a')];
  const screens = links.map(link => document.getElementById(link.hash.slice(1)));
  function display() {
    const selected = links.find(link => link.hash === location.hash) || links[0];
    links.forEach((link, i) => {
      screens[i].hidden = link !== selected;
      if (link === selected) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }
  links.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null, '', link.hash);
    display();
  }));
  shelf.classList.add('is-ready');
  window.addEventListener('hashchange', display);
  display();
})();

// Keep the walkthrough at the same point while readers inspect another view.
(() => {
  const views = document.querySelector('.case-preview__choices');
  if (!views) return;
  const buttons = [...views.querySelectorAll('button')];
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  function select(index) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      panels[i].inert = i !== index;
      panels[i].classList.toggle('is-away', i !== index);
    });
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  select(0);
  panels.forEach(panel => panel.hidden = false);
  views.hidden = false;
})();
