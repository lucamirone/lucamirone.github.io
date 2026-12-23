// Shared by the personal and real estate contact cards. No automatic prompt.
(() => {
  'use strict';
  const lang = document.documentElement.lang;
  const it = lang === 'it';
  const path = location.pathname;
  const card = path === '/contact/' ? 'contact' : path === '/contact/RE/' ? 'RE' : '';
  const realEstate = path.endsWith('/RE/');
  const measurement = 'G-TVFMG870PW';
  const preference = 'lucamirone-analytics-consent';
  const privateSignal = navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === '1' || window.doNotTrack === '1';
  const check = ['#visit-check', '#link-check', '#other-check'].includes(location.hash);
  const collector = 'https://script.google.com/macros/s/AKfycbzhkqvdd0d8KGigKpx1HSy620wM5ki5FN3jDaoKWNpnKs28hUBeQJd4qfXsEr5Sv28/exec';
  let choice, counted = false, active = false, installed = false;
  try { choice = localStorage.getItem(preference); } catch {}

  // Count just a visible navigation to a printed address. Ignore reloads, previews,
  // same-card language changes and back/forward restores. No visitor identifiers.
  const nav = window.performance?.getEntriesByType?.('navigation')?.[0];
  // Keep the arrival category on this page only. The first tap uses the same
  // category even if the visitor changes the fragment or the tab loses focus.
  function arrival() {
    if (document.referrer) {
      try {
        const from = new URL(document.referrer);
        const own = ['lucamirone.com', 'www.lucamirone.com'].includes(from.hostname);
        if (own && (from.pathname === '/it' + path || from.pathname === path)) return 'switch';
        return own ? 'site' : 'other';
      } catch { return 'other'; }
    }
    // Links on LucaMirone.com use #site even where the referrer is suppressed.
    if (location.hash === '#site' || location.hash === '#link-check') return 'site';
    if (location.search || (location.hash && location.hash !== '#visit-check')) return 'other';
    return 'direct';
  }
  const source = arrival();
  // Send only a fixed event and the card name. No contact data, page URL, referrer,
  // visitor ID, or cookies. The contact download never waits for a counter response.
  function record(event) {
    if (!card || privateSignal || choice === 'denied' || window.top !== window.self) return;
    const body = [check ? 'check2' : 'view2', card, event].join('|');
    try {
      fetch(collector, {method:'POST', mode:'no-cors', credentials:'omit', keepalive:true,
        referrerPolicy:'no-referrer', cache:'no-store', redirect:'follow', body}).catch(()=>{});
    } catch {}
  }
  function countOpen() {
    if (!card || counted || privateSignal || choice === 'denied' || window.top !== window.self ||
        source === 'switch' || nav?.type === 'reload' || nav?.type === 'back_forward' ||
        document.prerendering || document.visibilityState !== 'visible') return;
    counted = true;
    record('open_' + source);
  }

  // The first Save tap on an eligible open also counts the visit once. Additional
  // taps and taps after an excluded reload only increase the overall tap total.
  let tapped = false;
  if (card) document.addEventListener('click', e => {
    if (!e.isTrusted || e.defaultPrevented || privateSignal || choice === 'denied' ||
        window.top !== window.self || document.prerendering || document.visibilityState !== 'visible') return;
    const a = e.target.closest?.('nav a[download][type="text/vcard"]');
    if (!a || a.origin !== location.origin ||
        a.pathname !== (realEstate ? '/contact/RE/Luca-Mirone-Real-Estate.vcf' : '/luca-mirone-contact.vcf')) return;
    countOpen();
    record(counted && !tapped ? 'first_' + source : 'save_extra');
    tapped = true;
  }, true);

  // Keep the existing Google Analytics reports and click events opt-in only.
  const label = (realEstate ? 'Real Estate Card ' : 'Personal Contact Card ') + lang.toUpperCase();
  const page = {page_title:'Luca Mirone | ' + label, site_label:label, page_location:location.origin + path};
  if (realEstate) page.card_language = lang; else page.page_language = lang;
  function startAnalytics() {
    if (active || privateSignal || check || choice !== 'granted') return;
    active = true;
    window['ga-disable-' + measurement] = false;
    if (installed) return;
    installed = true;
    window.dataLayer = window.dataLayer || [];
    const tag = window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    tag('set',page);
    tag('js',new Date());
    tag('config',measurement,{...page,allow_google_signals:false,allow_ad_personalization_signals:false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
    document.head.append(script);
    document.addEventListener('click', e => {
      if (!active || choice !== 'granted' || !e.isTrusted) return;
      const languageLink = e.target.closest?.('.lang a[lang="it"]:not([aria-current])');
      if (languageLink && !it && languageLink.origin === location.origin && languageLink.pathname === '/it' + path) {
        tag('event','italian_selected',{...page,send_to:measurement,method:'language_switch',target_language:'it'});
        return;
      }
      const a = e.target.closest?.('nav a');
      if (!a) return;
      const route = it ? a.pathname.replace(/^\/it\//,'/') : a.pathname;
      const event = a.protocol === 'tel:' ? 'phone_click' : a.hostname === 'wa.me' ? 'whatsapp_click' :
        a.protocol === 'sms:' ? 'sms_click' : a.protocol === 'mailto:' ? 'email_click' :
        a.hasAttribute('download') ? 'vcard_download' :
        a.hostname === 'lucamirone.keyes.com' ? 'property_search_click' :
        a.hostname === 'www.instagram.com' && a.pathname === '/lucamirone.realestate/' ? 'instagram_click' :
        a.hostname === 'www.linkedin.com' ? 'linkedin_click' :
        route === '/contact/RE/' ? 'real_estate_card_click' :
        route === '/advisory/' ? (a.hash === '#schedule' ? 'consultation_link_click' : 'advisory_click') : '';
      if (event) tag('event',event,{...page,send_to:measurement,method:event.split('_')[0]});
    }, true);
  }
  function respectChoice(value) {
    choice = value;
    if (choice !== 'granted' && active) {
      window['ga-disable-' + measurement] = true;
      active = false;
    }
  }

  const area = document.createElement('details');
  area.className = 'cookie-preferences';
  const summary = document.createElement('summary');
  summary.textContent = it ? 'Preferenze cookie' : 'Cookie preferences';
  const panel = document.createElement('div');
  const message = document.createElement('p');
  if (privateSignal) {
    message.textContent = it ? 'Rispettiamo la richiesta di riservatezza del browser. Il monitoraggio è disattivato.' :
      'Your browser’s privacy setting has turned off counting and Google Analytics.';
  } else if (card) {
    message.textContent = 'We count page opens and Save to Contacts taps without cookies or visitor IDs. Accept to allow Google Analytics too. Reject to stop both.';
  } else {
    message.textContent = it ? 'Consenti a Google Analytics di misurare visite e clic su lucamirone.com?' :
      'Allow Google Analytics to measure visits and clicks on lucamirone.com?';
  }
  panel.append(message);
  if (!privateSignal) ['denied','granted'].forEach((value,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = (it ? ['Rifiuta','Accetta'] : ['Reject','Accept'])[i];
    button.onclick = () => {
      respectChoice(value);
      try { localStorage.setItem(preference,value); } catch {}
      area.open = false;
      summary.focus({preventScroll:true});
      if (i) { countOpen(); startAnalytics(); }
    };
    panel.append(button);
  });
  const info = document.createElement('a');
  info.textContent = it ? 'Informativa sulla privacy' : 'Privacy policy';
  info.href = (it ? '/it' : '') + '/privacy-policy/#card-counts';
  panel.append(info);
  area.append(summary,panel);
  document.querySelector('main').append(area);
  area.addEventListener('toggle',()=>{if (area.open) area.scrollIntoView({block:'nearest'});});
  window.addEventListener('storage', e => {
    if (e.key === preference || e.key === null) respectChoice(e.newValue);
  });
  document.addEventListener('visibilitychange',countOpen);
  document.addEventListener('prerenderingchange',countOpen);
  countOpen();
  startAnalytics();
})();
