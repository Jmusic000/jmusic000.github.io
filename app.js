const picture=document.querySelector('.screenshot');
const desktopInteraction = matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)');
let zoomTimer;
function setPictureZoom(zoomed) {
  clearTimeout(zoomTimer);
  if (zoomed && desktopInteraction.matches) zoomTimer = setTimeout(() => setPictureZoom(false), 5000);
  picture.classList.toggle('zoomed', zoomed);
  picture.setAttribute('aria-pressed', String(zoomed));
  picture.setAttribute('aria-label', zoomed ? 'Zoom out of the app screenshot' : 'Zoom in on the app screenshot');
  if (!zoomed) picture.style.removeProperty('--zoom-origin');
}

if (desktopLayout) picture.addEventListener('click', () => setPictureZoom(!picture.classList.contains('zoomed')));
if (desktopLayout) picture.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  const box = picture.getBoundingClientRect();
  picture.style.setProperty('--zoom-origin', `${(event.clientX - box.left) / box.width * 100}% ${(event.clientY - box.top) / box.height * 100}%`);
});
if (desktopLayout) picture.addEventListener('keydown', event => {
  if (event.key === 'Escape') setPictureZoom(false);
});
let shareNoticeTimer;
document.querySelector('#share').addEventListener('click',async()=>{
 const url='https://jmusic000.github.io/';const status=document.querySelector('#share-status');clearTimeout(shareNoticeTimer);status.textContent='';
 if (!desktopLayout) {
  const shareData = { url };
  if (typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' || navigator.canShare(shareData))) {
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error?.name !== 'AbortError') console.warn('Android sharing could not open', error);
    }
    return;
  }
 }
 try{
  if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(url);}
  else{const field=document.createElement('textarea');field.value=url;field.style.position='fixed';field.style.left='-9999px';document.body.append(field);field.select();let copied=false;try{copied=document.execCommand('copy');}finally{field.remove();document.querySelector('#share').focus({preventScroll:true});}if(!copied)throw new Error('Copy unavailable');}
  status.textContent='Website address copied. Thank you for sharing!';
  shareNoticeTimer=setTimeout(()=>{status.textContent='';},2000);
 }catch{status.textContent='Could not copy automatically. Please copy this address: '+url;}
});

const giftDialog=document.querySelector('#gift-dialog');
document.querySelector('#gift-open').addEventListener('click',()=>giftDialog.showModal());
document.querySelector('#gift-close').addEventListener('click',()=>giftDialog.close());
giftDialog.addEventListener('click',event=>{const box=giftDialog.getBoundingClientRect();if(event.target===giftDialog&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))giftDialog.close();});
let scrollFrame=0;
function cancelPageScroll(){cancelAnimationFrame(scrollFrame);document.documentElement.style.removeProperty('scroll-behavior');}
window.addEventListener('wheel',cancelPageScroll,{passive:true});
window.addEventListener('touchstart',cancelPageScroll,{passive:true});
document.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key))cancelPageScroll();});
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
 const desktopTarget = (desktopInteraction.matches || !desktopLayout) && link.dataset.desktopTarget;
 const hash=desktopTarget || link.getAttribute('href');const target=document.querySelector(hash);if(!target)return;
 if (!desktopLayout && link.matches('.hero-download a[href="#download"], .visit-jmusic, .back-to-top')) {
   event.preventDefault();
   cancelPageScroll();
   history.pushState(null, '', hash);
   target.scrollIntoView({ block: 'start', behavior: 'instant' });
   target.setAttribute('tabindex', '-1');
   target.focus({ preventScroll: true });
   target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
   return;
 }

 event.preventDefault();cancelPageScroll();
 const destination=!desktopTarget&&hash==='#app'&&window.matchMedia('(min-width:760px)').matches?document.querySelector('.app-portrait'):target;
 const start=window.scrollY;const panel=destination.getBoundingClientRect();
 const offset=desktopTarget ? Math.max(0,(window.innerHeight-panel.height)/2) : 24;
 const end=Math.max(0,Math.min(start+panel.top-offset,document.documentElement.scrollHeight-window.innerHeight));
 history.pushState(null,'',hash);
 document.documentElement.style.scrollBehavior='auto';
 const finish=()=>{const hadIndex=target.hasAttribute('tabindex');if(!hadIndex)target.setAttribute('tabindex','-1');target.focus({preventScroll:true});if(!hadIndex)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});document.documentElement.style.removeProperty('scroll-behavior');};
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){window.scrollTo(0,end);finish();return;}
 const duration = desktopTarget ? 1600 / 1.15 : 1600;let began;
 function step(now){if(began===undefined)began=now;const t=Math.min(1,(now-began)/duration);const ease=t*t*(3-2*t);window.scrollTo(0,start+(end-start)*ease);if(t<1)scrollFrame=requestAnimationFrame(step);else finish();}
 scrollFrame=requestAnimationFrame(step);
}));

const dailyViews = document.querySelector('.counter-number');
const dailyPath = '/counters/jmusic-entrance/daily-views';
const dailyEndpoint = location.origin === 'https://jmusic000.github.io'
  ? 'https://banjo-head-tuning-helper-counters.banjoman1963.workers.dev' + dailyPath
  : ['localhost', '127.0.0.1'].includes(location.hostname) ? dailyPath : null;
let visitId;
try {
  if (localStorage.getItem('jmusic-exclude-daily-views') !== '1') {
    visitId = sessionStorage.getItem('jmusic-daily-tab-id');
    if (!visitId) {
      visitId = crypto.randomUUID();
      sessionStorage.setItem('jmusic-daily-tab-id', visitId);
    }
  }
} catch {
  // Without persistent tab storage, read the total without trying to count this visit.
  visitId = null;
}
let dailyRefresh;
let dailyRequest = 0;
async function refreshDailyViews(recordVisit = false, retry = 0) {
  if (!dailyEndpoint) return;
  const currentRequest = ++dailyRequest;
  let delay = 60000;
  try {
    const request = { cache: 'no-store', signal: AbortSignal.timeout(6000) };
    if (recordVisit && visitId) {
      request.method = 'POST';
      request.headers = { 'Content-Type': 'application/json' };
      request.body = JSON.stringify({ tabId: visitId });
    }
    let response = await fetch(dailyEndpoint, request);
    if (request.method === 'POST' && response.status === 429) {
      response = await fetch(dailyEndpoint, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    }
    if (!response.ok) throw new Error('Counter unavailable');
    const { views, resetAt, serverTime } = await response.json();
    if (!Number.isSafeInteger(views) || views < 0 || !Number.isFinite(resetAt) || !Number.isFinite(serverTime)) {
      throw new Error('Invalid counter response');
    }
    if (currentRequest !== dailyRequest) return;
    const display = `${views.toLocaleString('en-US')} ${views === 1 ? 'View' : 'Views'} Today`;
    if (dailyViews.textContent !== display) {
      dailyViews.textContent = display;
      dailyViews.setAttribute('aria-label', display);
    }
    delay = Math.min(delay, Math.max(100, resetAt - serverTime + 100));
  } catch {
    if (currentRequest !== dailyRequest) return;
    if (retry < 2) {
      dailyRefresh = setTimeout(() => refreshDailyViews(false, retry + 1), 1000 * (retry + 1));
      return;
    }
    dailyViews.textContent = '\u2014 Views Today';
    dailyViews.setAttribute('aria-label', 'Daily views unavailable');
  }
  dailyRefresh = setTimeout(refreshDailyViews, delay);
}
refreshDailyViews(true);
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    clearTimeout(dailyRefresh);
    refreshDailyViews(true);
  }
});

const downloadStatus = document.querySelector('#download-status');
let downloadNoticeTimer;
document.querySelector('#apk-download').addEventListener('click', event => {
  if (event.defaultPrevented || (desktopLayout && !desktopInteraction.matches)) return;
  clearTimeout(downloadNoticeTimer);
  downloadStatus.textContent = 'Thank you for downloading!';
  downloadNoticeTimer = setTimeout(() => { downloadStatus.textContent = ''; }, 2000);
});


for (const address of document.querySelectorAll('[data-refresh-page]')) {
  address.addEventListener('click', event => {
    event.preventDefault();
    location.reload();
  });
}

// Firefox exposes scrollbar colors, but its native width has no CSS pixel setting.
if (desktopLayout && !CSS.supports('selector(::-webkit-scrollbar)')) {
  const desktopScrollbar = matchMedia(`${desktopInteraction.media} and (forced-colors: none)`);
  const root = document.documentElement;
  const track = document.createElement('div');
  const thumb = document.createElement('div');
  track.className = 'wide-scrollbar';
  thumb.className = 'wide-scrollbar-thumb';
  track.tabIndex = 0;
  track.setAttribute('role', 'scrollbar');
  track.setAttribute('aria-label', 'Page scroll');
  track.setAttribute('aria-controls', root.id || (root.id = 'page-scroll-root'));
  track.setAttribute('aria-orientation', 'vertical');
  track.append(thumb);
  let grabOffset;
  let baseline;
  const scrollLimit = () => Math.max(0, root.scrollHeight - root.clientHeight);
  const travel = () => Math.max(1, track.clientHeight - thumb.offsetHeight);
  function updateWideScrollbar() {
    if (!track.isConnected) return;
    const limit = scrollLimit();
    const position = Math.min(limit, Math.max(0, window.scrollY));
    track.hidden = !limit;
    thumb.style.height = `${Math.max(28, track.clientHeight * root.clientHeight / root.scrollHeight)}px`;
    thumb.style.transform = `translateY(${limit ? position / limit * travel() : 0}px)`;
    track.setAttribute('aria-valuemax', String(limit));
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuenow', String(Math.round(position)));
  }
  function configureWideScrollbar() {
    if (!desktopScrollbar.matches) {
      track.remove();
      root.classList.remove('has-wide-scrollbar');
      root.style.removeProperty('--wide-scrollbar-width');
      baseline = undefined;
      return;
    }
    if (!track.isConnected) {
      baseline = window.innerWidth - root.clientWidth;
      // Overlay scrollbars reserve no layout space. Use a 32px grab area in that case.
      root.style.setProperty('--wide-scrollbar-width', `${baseline > 0 ? 2 * baseline : 32}px`);
      root.classList.add('has-wide-scrollbar');
      document.body.append(track);
    }
    updateWideScrollbar();
  }
  function dragScrollbar(event) {
    const offset = event.clientY - track.getBoundingClientRect().top - grabOffset;
    window.scrollTo({ top: scrollLimit() * offset / travel(), behavior: 'instant' });
  }
  track.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    // Drag without placing a text caret. The scrollbar remains reachable by Tab.
    event.preventDefault();
    cancelPageScroll();
    track.setPointerCapture(event.pointerId);
    grabOffset = event.target === thumb ? event.clientY - thumb.getBoundingClientRect().top : thumb.offsetHeight / 2;
    track.dataset.dragging = '';
    dragScrollbar(event);
  });
  track.addEventListener('pointermove', event => {
    if (track.hasPointerCapture(event.pointerId)) dragScrollbar(event);
  });
  track.addEventListener('lostpointercapture', () => { delete track.dataset.dragging; });
  track.addEventListener('keydown', event => {
    const offsets = { ArrowUp: -40, ArrowDown: 40, PageUp: -innerHeight, PageDown: innerHeight, Home: -scrollLimit(), End: scrollLimit() };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    window.scrollBy({ top: offsets[event.key], behavior: 'instant' });
  });
  desktopScrollbar.addEventListener('change', configureWideScrollbar);
  window.addEventListener('resize', configureWideScrollbar);
  window.addEventListener('scroll', updateWideScrollbar, { passive: true });
  new ResizeObserver(updateWideScrollbar).observe(document.body);
  configureWideScrollbar();
}

async function initializeFeedback() {
  const group = document.querySelector('.feedback');
  if (!group || !dailyEndpoint) return;
  const endpoint = dailyEndpoint.replace(dailyPath, '/app-feedback');
  const buttons = [...group.querySelectorAll('button')];
  const status = group.querySelector('.feedback-error');
  let voter;
  let revision = 0;
  let busy = false;
  function identity() {
    const key = 'jmusic-feedback-id';
    const value = localStorage.getItem(key) || crypto.randomUUID();
    localStorage.setItem(key, value);
    return value;
  }
  try { voter = navigator.locks ? await navigator.locks.request('jmusic-feedback-id', identity) : identity(); } catch {}
  async function update(answer) {
    if (busy) return;
    busy = true;
    buttons.forEach(button => button.disabled = true);
    try {
      const headers = voter ? {'X-Voter':voter} : {};
      if (answer) Object.assign(headers, {'X-Answer':answer, 'X-Revision':String(revision)});
      const response = await fetch(endpoint, {method:answer ? 'PUT' : 'GET', headers, cache:'no-store', signal:AbortSignal.timeout(8000)});
      if (!response.ok && response.status !== 409) throw Error();
      const data = await response.json();
      if (![data.yes,data.no,data.revision].every(n => Number.isSafeInteger(n) && n >= 0) || ![null,'yes','no'].includes(data.answer)) throw Error();
      revision = data.revision;
      for (const button of buttons) {
        const name = button.dataset.answer;
        button.setAttribute('aria-pressed', String(data.answer === name));
        button.nextElementSibling.textContent = data[name].toLocaleString();
      }
      status.textContent = response.status === 409 ? 'Your vote changed in another tab. Please choose again.' : '';
    } catch { status.textContent = answer ? 'Vote could not be confirmed. Please try again.' : 'Vote counts unavailable.'; }
    finally { busy = false; buttons.forEach(button => button.disabled = !voter); }
  }
  buttons.forEach(button => button.addEventListener('click', () => update(button.dataset.answer)));
  window.addEventListener('pageshow', event => { if (event.persisted) update(); });
  await update();
}
initializeFeedback();
