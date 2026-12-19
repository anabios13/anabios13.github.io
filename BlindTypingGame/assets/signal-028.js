(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const language = $('.langBtn');
  const gallery = $('#viewer');
  const strip = $('.strip');
  const slides = [...strip.querySelectorAll('a')];
  const privacy = $('#privacy');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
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
  }
  language.addEventListener('click', () => setLanguage(lang === 'en' ? 'ru' : 'en'));

  for (const dialog of [gallery,privacy]) {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }
  $('.footerPrivacy').addEventListener('click', () => privacy.showModal());

  function plainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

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
    gallery.showModal();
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
})();
