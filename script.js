(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Loaded state (hero image settle) ---------- */
  window.addEventListener('load', () => document.body.classList.add('is-loaded'));

  /* ---------- Year ---------- */
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Nav ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('mobile-menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

  /* ---------- Quarter-circle tiles ---------- */
  const palettes = {
    light: ['#dfe6ea', '#cfe5e8', '#dfe6ea', '#eef1f3', '#5fa3b0', '#115b6b', '#cfe5e8', '#dfe6ea'],
    dark: ['#1b7486', '#0f5463', '#13687a', '#0d4a57', '#1f8195', '#0f5463'],
  };
  // Deterministic PRNG so the pattern is stable between visits
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  document.querySelectorAll('[data-tiles]').forEach((band, bi) => {
    const isContact = band.classList.contains('tiles--contact');
    const cols = parseInt(getComputedStyle(band).getPropertyValue('--cols'), 10) || 24;
    const rows = isContact ? 7 : 2;
    const rand = rng(97 + bi * 31);
    const pal = isContact ? palettes.dark : palettes.light;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cols * rows; i++) {
      const t = document.createElement('span');
      t.className = 'tile';
      const r = rand();
      if (r < 0.08) t.classList.add('is-sq');
      else if (r < 0.16) t.classList.add('is-dot');
      t.style.setProperty('--c', pal[Math.floor(rand() * pal.length)]);
      t.style.setProperty('--rot', `${Math.floor(rand() * 4) * 90}deg`);
      t.dataset.turn = Math.floor(rand() * 4) * 90;
      frag.appendChild(t);
    }
    band.appendChild(frag);

    if (reduce) return;
    // Slowly turn a few tiles at a time, like a quiet heartbeat
    const tiles = [...band.children].filter((t) => !t.classList.contains('is-sq') && !t.classList.contains('is-dot'));
    setInterval(() => {
      if (document.hidden) return;
      for (let k = 0; k < 3; k++) {
        const t = tiles[Math.floor(Math.random() * tiles.length)];
        const next = (parseInt(t.dataset.turn, 10) + 90);
        t.dataset.turn = next;
        t.style.setProperty('--rot', `${next}deg`);
      }
    }, 900);
    // Hover nudges
    band.addEventListener('pointerover', (e) => {
      const t = e.target.closest('.tile');
      if (!t || !tiles.includes(t)) return;
      const next = parseInt(t.dataset.turn, 10) + 90;
      t.dataset.turn = next;
      t.style.setProperty('--rot', `${next}deg`);
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const revealSel = [
    '.promises__head > *', '.not', '.split-head > *', '.loan', '.calc__intro', '.calc__panel',
    '.step', '.frame--wide', '.realtors__top > *', '.r-grid > *', '.portrait', '.about__copy > *',
    '.local__card', '.faq__grid > div > *', '.accordion details', '.contact__copy', '.form'
  ].join(',');
  const els = document.querySelectorAll(revealSel);
  if ('IntersectionObserver' in window && !reduce) {
    const groups = new Map();
    els.forEach((el) => {
      el.classList.add('reveal');
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      groups.set(parent, idx + 1);
      el.style.setProperty('--d', `${Math.min(idx, 6) * 0.07}s`);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Parallax on skyline ---------- */
  const sky = document.querySelector('.local__img img');
  if (sky && !reduce) {
    let ticking = false;
    const move = () => {
      const r = sky.parentElement.getBoundingClientRect();
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight));
      sky.style.transform = `translate3d(0, ${(-7 + p * -6).toFixed(2)}%, 0)`;
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(move); ticking = true; } }, { passive: true });
    move();
  }

  /* ---------- Payment calculator ---------- */
  const $ = (id) => document.getElementById(id);
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const price = $('price'), down = $('down'), rate = $('rate'), tax = $('tax');
  const fill = (el) => {
    const p = ((el.value - el.min) / (el.max - el.min)) * 100;
    el.style.setProperty('--p', p + '%');
  };

  const calc = () => {
    const P = +price.value;
    const dPct = +down.value;
    const dAmt = P * dPct / 100;
    const loan = P - dAmt;
    const r = +rate.value / 100 / 12;
    const term = +document.querySelector('input[name="term"]:checked').value;
    const n = term * 12;
    const pi = r === 0 ? loan / n : loan * r / (1 - Math.pow(1 + r, -n));
    const taxRate = Math.max(0, Math.min(5, parseFloat(tax.value) || 0));
    const taxM = P * taxRate / 100 / 12;
    const insM = 150;
    const pmiM = dPct < 20 ? loan * 0.005 / 12 : 0;
    const total = pi + taxM + insM + pmiM;

    $('price-out').textContent = money(P);
    $('down-out').textContent = `${dPct % 1 ? dPct.toFixed(1) : dPct}% · ${money(dAmt)}`;
    $('rate-out').textContent = (+rate.value).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '%';
    $('pi').textContent = money(pi);
    $('taxm').textContent = money(taxM);
    $('ins').textContent = money(insM);
    $('pmi').textContent = pmiM ? money(pmiM) : '$0';
    $('total').textContent = money(total);
    $('bar-pi').style.flexGrow = pi;
    $('bar-tax').style.flexGrow = taxM;
    $('bar-ins').style.flexGrow = insM;
    $('bar-pmi').style.flexGrow = pmiM;
    [price, down, rate].forEach(fill);
  };
  if ($('calc')) {
    $('calc').addEventListener('input', calc);
    calc();
  }

  /* ---------- Contact form (opens the visitor's email app) ---------- */
  document.querySelectorAll('[data-intent="realtor"]').forEach((a) =>
    a.addEventListener('click', () => {
      const r = document.querySelector('input[name="intent"][value="Realtor partnership"]');
      if (r) r.checked = true;
    })
  );

  const form = $('contact-form');
  const note = $('form-note');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    let ok = true;
    ['name', 'email'].forEach((k) => {
      const input = form.elements[k];
      const bad = !input.value.trim() || (k === 'email' && !/^\S+@\S+\.\S+$/.test(input.value));
      input.closest('.input').classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) { note.textContent = 'Please add your name and a valid email.'; return; }

    const intent = data.get('intent');
    const subject = `${intent} — ${data.get('name')}`;
    const body = [
      `Hi Jerry,`, ``,
      `I'm reaching out about: ${intent}`,
      `Name: ${data.get('name')}`,
      `Phone: ${data.get('phone') || '—'}`,
      `Email: ${data.get('email')}`, ``,
      data.get('message') || ''
    ].join('\n');
    window.location.href = `mailto:jerry.spence@fairwaymc.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    note.textContent = 'Opening your email app. If nothing happens, call or text (856) 981-6882.';
  });
})();
