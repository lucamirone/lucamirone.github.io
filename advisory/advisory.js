(() => {
  'use strict';
  const header = document.querySelector('.mast');
  const toggle = header.querySelector('.menukey');
  const dialog = document.getElementById('appointment');
  const schedule = document.getElementById('schedule');
  const isItalian = document.documentElement.lang === 'it';
  const aliases = new Map([
    ['engagement','consultation'], ['contact','consultation'], ['assessment','consultation'],
    ['experience','client-experience'], ['about-luca-heading','about-luca']
  ]);
  function menu(open, restoreFocus=false) {
    header.classList.toggle('is-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open ? (isItalian ? 'Chiudi menu' : 'Close menu') : 'Menu');
    if (restoreFocus) toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click',() => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    menu(open);
    if (open) header.querySelector('nav a').focus({preventScroll:true});
  });
  header.addEventListener('focusout',e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) menu(false);
  });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) menu(false,true);
  });
  document.addEventListener('click',e => {
    if (!header.contains(e.target) || e.target.closest('a[href^="#"]')) menu(false);
  });
  matchMedia('(max-width:900px)').addEventListener('change',()=>menu(false));
  function syncSection(initial=false) {
    const key = location.hash.slice(1);
    const current = aliases.get(key) || key;
    const section = document.getElementById(current);
    const supported = ['approach','about-luca','client-experience','consultation'].includes(current);
    for (const link of header.querySelectorAll('[hreflang]')) link.hash = supported ? current : '';
    if (!supported || !section) return;
    if (key !== current) history.replaceState(history.state,'','#'+current);
    if (initial || key !== current) {
      const targetHash = '#'+current;
      document.fonts.ready.then(() => {
        if (location.hash === targetHash) section.scrollIntoView({block:'start',behavior:'instant'});
      });
    }
  }
  window.addEventListener('hashchange',()=>syncSection());
  syncSection(true);

  schedule.addEventListener('click',() => {
    if (!dialog.showModal) { location.href=document.getElementById('mail').href;return; }
    dialog.showModal();dialog.scrollTop=0;
  });
  document.getElementById('close-dialog').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{ if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close',()=>schedule.focus({preventScroll:true}));
})();
