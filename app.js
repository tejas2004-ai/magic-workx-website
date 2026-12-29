(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('.menu-button');
  const theme = document.querySelector('.theme-button');
  function setTheme(value) {
    root.dataset.theme = value;
    theme.textContent = value === 'dark' ? '☾' : '☀';
    theme.setAttribute('aria-label', 'Switch to ' + (value === 'dark' ? 'light' : 'dark') + ' theme');
    try { localStorage.setItem('magicworkx-theme-v2', value); } catch (_) {}
  }
  let saved = 'light';
  try { saved = localStorage.getItem('magicworkx-theme-v2') || 'light'; } catch (_) {}
  setTheme(saved === 'dark' ? 'dark' : 'light');
  theme.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  function closeMenu(focus) {
    header.classList.remove('menu-open');
    document.body.classList.remove('menu-open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
    if (focus) menu.focus();
  }
  menu.addEventListener('click', () => {
    if (header.classList.contains('menu-open')) { closeMenu(true); return; }
    header.classList.add('menu-open');
    document.body.classList.add('menu-open');
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Close navigation');
    header.querySelector('nav a').focus();
  });
  header.querySelectorAll('nav a, .brand').forEach(a => a.addEventListener('click', () => closeMenu(false)));
  document.addEventListener('keydown', e => {
    if (!header.classList.contains('menu-open')) return;
    if (e.key === 'Escape') closeMenu(true);
    if (e.key === 'Tab') {
      const items = [...header.querySelectorAll('a, button')].filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
    }
  });
  window.matchMedia('(min-width: 801px)').addEventListener('change', e => { if (e.matches) closeMenu(false); });
  let ticking = false;
  const studioImages = [...document.querySelectorAll('.studio-feature > img')];
  function updateScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
    if (!reduced.matches) {
      document.querySelectorAll('.big-marquee').forEach(el => {
        const r = el.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)));
        el.style.setProperty('--marquee-x', (-3 - p * 17) + '%');
        el.style.setProperty('--marquee-reverse', (-27 + p * 17) + '%');
      });
      studioImages.forEach(image => {
        const rect = image.parentElement.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (innerHeight - rect.top) / (innerHeight + rect.height)));
        image.style.setProperty('--image-shift', ((progress - .5) * 5) + '%');
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); }
  }, {passive: true});
  window.addEventListener('resize', updateScroll);
  updateScroll();
  if ('IntersectionObserver' in window && !reduced.matches) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('revealed'); reveal.unobserve(entry.target); }
      });
    }, {threshold: .07});
    document.querySelectorAll('[data-reveal]').forEach(el => {
      el.classList.add('will-reveal');
      reveal.observe(el);
    });
  }
  const stage = document.querySelector('.show-stage');
  if (stage) {
    const desktop = stage.querySelector('.video-desktop');
    const mobile = stage.querySelector('.video-mobile');
    const mobileSize = window.matchMedia('(max-width: 600px)');
    let video = mobileSize.matches ? mobile : desktop;
    let paused = reduced.matches;
    let inView = true;
    const dots = [...stage.querySelectorAll('[data-slide]')];
    const pause = stage.querySelector('.pause-show');
    function syncControls() {
      pause.textContent = paused ? '▶' : 'Ⅱ';
      pause.setAttribute('aria-label', paused ? 'Play hero video' : 'Pause hero video');
      const scene = Math.min(dots.length - 1, Math.floor(video.currentTime / 4));
      dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === scene)));
    }
    function updatePlayback() {
      syncControls();
      if (paused || document.hidden || !inView) video.pause();
      else {
        const playing = video;
        playing.play().catch(error => {
          if (playing === video && error.name !== 'AbortError') { paused = true; syncControls(); }
        });
      }
    }
    dots.forEach((dot, i) => dot.addEventListener('click', () => {
      video.currentTime = i * 4;
      syncControls();
    }));
    pause.addEventListener('click', () => { paused = !paused; updatePlayback(); });
    [desktop, mobile].forEach(v => {
      v.muted = true;
      v.addEventListener('timeupdate', () => { if (v === video) syncControls(); });
    });
    mobileSize.addEventListener('change', () => {
      const time = video.currentTime;
      video.pause();
      video = mobileSize.matches ? mobile : desktop;
      if (video.readyState) video.currentTime = time;
      else video.addEventListener('loadedmetadata', () => { video.currentTime = time; }, {once: true});
      updatePlayback();
    });
    document.addEventListener('visibilitychange', updatePlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting;
        updatePlayback();
      }, {rootMargin: '100px'}).observe(stage);
    }
    reduced.addEventListener('change', () => { paused = reduced.matches; updatePlayback(); });
    updatePlayback();
  }
  document.querySelectorAll('.project-card').forEach(card => {
    const buttons = [...card.querySelectorAll('[data-frame]')];
    const frames = [...card.querySelectorAll('.frame-slide')];
    if (!buttons.length) return;
    let selected = 0;
    let previewTimer;
    function showFrame(index) {
      frames.forEach((frame, i) => frame.classList.toggle('is-current', i === index));
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    }
    buttons.forEach((button, index) => button.addEventListener('click', () => {
      clearTimeout(previewTimer);
      selected = index;
      showFrame(index);
    }));
    card.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !reduced.matches) {
        previewTimer = setTimeout(() => showFrame(1 - selected), 650);
      }
    });
    card.addEventListener('pointerleave', () => {
      clearTimeout(previewTimer);
      showFrame(selected);
    });
  });
  document.querySelectorAll('.service-row').forEach(row => {
    row.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const rect = row.getBoundingClientRect();
      row.style.setProperty('--pointer-x', (e.clientX - rect.left) + 'px');
      row.style.setProperty('--pointer-y', (e.clientY - rect.top) + 'px');
    });
    row.addEventListener('pointerleave', () => {
      row.style.removeProperty('--pointer-x');
      row.style.removeProperty('--pointer-y');
    });
  });
  const filters = [...document.querySelectorAll('[data-filter]')];
  filters.forEach(filter => filter.addEventListener('click', () => {
    const value = filter.dataset.filter;
    filters.forEach(b => {
      b.classList.toggle('active', b === filter);
      b.setAttribute('aria-pressed', String(b === filter));
    });
    document.querySelectorAll('.gallery-grid .project-card').forEach(card => {
      card.hidden = value !== 'All' && card.dataset.category !== value;
    });
  }));
  const serviceItems = [...document.querySelectorAll('[data-service-preview]')];
  const mobileServices = [...document.querySelectorAll('.mobile-service')];
  mobileServices.forEach(item => item.addEventListener('toggle', () => {
    if (item.open) mobileServices.forEach(other => { if (other !== item) other.open = false; });
  }));
  const preview = document.querySelector('.service-preview');
  if (preview) {
    const image = preview.querySelector('img');
    const title = preview.querySelector('h3');
    const description = preview.querySelector('p');
    function showService(item) {
      serviceItems.forEach(el => el.classList.toggle('is-active', el === item));
      if (title.textContent === item.dataset.title) return;
      image.src = item.dataset.image;
      title.textContent = item.dataset.title;
      description.textContent = item.dataset.description;
      if (!reduced.matches && preview.animate) {
        preview.animate([{opacity: .55, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}], {duration: 320, easing: 'ease-out'});
      }
    }
    serviceItems.forEach(item => {
      item.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showService(item); });
      item.addEventListener('focus', () => showService(item));
    });
  }
  const form = document.querySelector('#inquiry');
  if (form) {
    const selected = new URLSearchParams(location.search).get('service');
    form.querySelectorAll('[name="service"]').forEach(check => { check.checked = check.value === selected; });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const data = new FormData(form);
      const lines = ['Hi Magic Workx, I would like to discuss a project.',
        'Name: ' + data.get('name'),
        data.get('business') ? 'Business: ' + data.get('business') : '',
        'Email: ' + data.get('email'),
        data.get('phone') ? 'Phone: ' + data.get('phone') : '',
        'Services: ' + (data.getAll('service').join(', ') || 'Not selected'),
        'Goal: ' + data.get('goal')].filter(Boolean);
      window.open('https://wa.me/917093432005?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener,noreferrer');
    });
  }
  document.querySelectorAll('.year').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
