(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const language = $('.langBtn');
  const player = $('#player');
  const movie = $('.heroVideo');
  const gallery = $('#viewer');
  const strip = $('.strip');
  const slides = [...strip.querySelectorAll('a')];
  const privacy = $('#privacy');
  const sky = $('.backdrop');
  const motion = $('#motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let animate = !reduce.matches && !navigator.connection?.saveData;
  let lang, current = 0;

  // Preserve the language preference and incoming campaign URLs.
  function initialLanguage() {
    const requested = new URLSearchParams(location.search).get('lang');
    if (['en','ru'].includes(requested)) return requested;
    try {
      const saved = localStorage.getItem('lang');
      if (['en','ru'].includes(saved)) return saved;
    } catch {}
    for (const locale of navigator.languages?.length ? navigator.languages : [navigator.language]) {
      const match = locale?.toLowerCase().match(/^(ru|en)/);
      if (match) return match[1];
    }
    return 'en';
  }

  const translations = [];
  for (const [key,attr] of [['ru','textContent'], ['label','aria-label'], ['alt','alt']]) {
    for (const el of document.querySelectorAll('[data-' + key + ']')) {
      const en = attr === 'textContent' ? el.textContent : el.getAttribute(attr);
      translations.push({el,attr,en,ru:el.dataset[key]});
    }
  }
  const enTitle = document.title;
  function setLanguage(next) {
    lang = next;
    document.documentElement.lang = lang;
    document.title = lang === 'ru' ? 'Частота 17 — бесплатная демоверсия | BlindTypingGame' : enTitle;
    for (const item of translations) {
      if (item.attr === 'textContent') item.el.textContent = item[lang];
      else item.el.setAttribute(item.attr, item[lang]);
    }
    try { localStorage.setItem('lang', lang); } catch {}
    updateMotionLabel();
  }
  language.addEventListener('click', () => setLanguage(lang === 'en' ? 'ru' : 'en'));

  function updateMotionLabel() {
    const paused = sky.paused;
    motion.classList.toggle('paused',paused);
    motion.setAttribute('aria-label',lang === 'ru'
      ? (paused ? 'Включить анимацию фона' : 'Остановить анимацию фона')
      : (paused ? 'Play background animation' : 'Pause background animation'));
  }
  function background() {
    if (!animate || document.hidden || $('dialog[open]')) return sky.pause();
    if (!sky.hasAttribute('src')) sky.src = sky.dataset.src;
    sky.muted = true;
    sky.play().catch(updateMotionLabel);
  }
  sky.addEventListener('play', updateMotionLabel);
  sky.addEventListener('pause', updateMotionLabel);
  sky.addEventListener('error', () => { motion.hidden = true; sky.hidden = true; });
  motion.addEventListener('click', () => { animate = sky.paused; background(); });
  reduce.addEventListener('change', () => { animate = !reduce.matches; background(); });
  document.addEventListener('visibilitychange', background);
  window.addEventListener('pageshow', background);

  function open(dialog) {
    sky.pause();
    dialog.showModal();
  }
  function dismiss(dialog) {
    if (dialog === player) movie.pause();
    dialog.close();
  }
  player.addEventListener('cancel', () => movie.pause());
  for (const dialog of [gallery,privacy,player]) {
    dialog.querySelector('.close').addEventListener('click', () => dismiss(dialog));
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dismiss(dialog);
    });
    dialog.addEventListener('close', () => {
      if (dialog === player) movie.pause();
      background();
    });
  }
  $('.footerPrivacy').addEventListener('click', () => open(privacy));

  function plainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }
  $('#play').addEventListener('click', event => {
    if (!plainClick(event) || !player.showModal) return;
    event.preventDefault();
    open(player);
    if (!movie.hasAttribute('src')) movie.src = event.currentTarget.href;
    if (movie.ended) movie.currentTime = 0;
    for (const t of movie.textTracks) t.mode = lang === 'ru' && t.language === 'ru' ? 'showing' : 'disabled';
    movie.play().catch(() => { /* Keep native controls available. */ });
  });

  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    const source = slides[current];
    const image = gallery.querySelector('img');
    image.src = source.href;
    image.alt = source.querySelector('img').alt;
    $('#caption').textContent = source.textContent;
  }
  slides.forEach((slide, i) => slide.addEventListener('click', event => {
    if (!plainClick(event) || !gallery.showModal) return;
    event.preventDefault();
    showSlide(i);
    open(gallery);
  }));
  function move(delta) {
    const stride = slides[1].offsetLeft - slides[0].offsetLeft;
    const last = strip.scrollWidth - strip.clientWidth;
    const next = Math.round(strip.scrollLeft / stride) + delta;
    const pos = delta > 0 && strip.scrollLeft >= last-2 ? 0
      : delta < 0 && strip.scrollLeft < 2 ? last : next*stride;
    strip.scrollTo({left:pos,behavior:reduce.matches ? 'instant' : 'smooth'});
  }
  for (const selector of ['.prev','.next']) {
    const delta = selector === '.prev' ? -1 : 1;
    $('.sectionHead '+selector).addEventListener('click', () => move(delta));
    gallery.querySelector(selector).addEventListener('click', () => showSlide(current+delta));
  }
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showSlide(current-1);
    if (event.key === 'ArrowRight') showSlide(current+1);
  });
  setLanguage(initialLanguage());
  motion.hidden = false;
  background();
})();
