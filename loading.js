// Shared theme transition, loaded on public, account, dashboard and Studio pages.
// Native viewport snapshots exist only during the ripple; no scroll or frame loop.
(() => {
 const root = document.documentElement;
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const controls = '.theme, #studioTheme, #set-theme';
 let active = null;
 let selected = root.dataset.theme === 'dark' ? 'dark' : 'light';
 const saved = () => {
  try { return localStorage.getItem('vedhem-theme') === 'dark' ? 'dark' : 'light'; }
  catch { return selected; }
 };
 function paint(theme) {
  root.dataset.theme = theme;
  document.querySelectorAll(controls).forEach(button => {
   const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
   button.setAttribute('aria-label', label);
   button.title = label;
  });
 }
 function clearRipple() {
  root.classList.remove('theme-sweeping');
  delete root.dataset.themeSweep;
  for (const name of ['x', 'y', 'reach', 'feather']) root.style.removeProperty('--vd-theme-' + name);
 }
 function change(theme, animate = true, button = document.querySelector(controls)) {
  if (theme === selected && root.dataset.theme === theme) return;
  selected = theme;
  // Rapid clicks keep the latest choice, without queuing snapshots.
  if (active) { active.skipTransition(); paint(theme); return; }
  if (!animate || motion.matches || document.hidden || !document.startViewTransition) {
   paint(theme);
   return;
  }
  // One geometry read per click. A broad gradient feathers the expanding edge
  // instead of blurring the full page or drawing a hard circular boundary.
  const rect = button?.getBoundingClientRect();
  const x = Math.max(0, Math.min(innerWidth, rect ? rect.left + rect.width / 2 : innerWidth / 2));
  const y = Math.max(0, Math.min(innerHeight, rect ? rect.top + rect.height / 2 : innerHeight / 2));
  const feather = Math.max(96, Math.min(240, Math.min(innerWidth, innerHeight) * .28));
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + feather;
  for (const [name, value] of Object.entries({ x, y, reach, feather })) root.style.setProperty('--vd-theme-' + name, value + 'px');
  root.dataset.themeSweep = typeof CSS !== 'undefined' && typeof CSS.registerProperty === 'function' ? 'radial' : 'fade';
  root.classList.add('theme-sweeping');
  try {
   const transition = document.startViewTransition(() => paint(selected));
   active = transition;
   // ready rejects if a browser cannot capture this page. The choice still applies.
   transition.ready.catch(() => {});
   const finish = () => {
    if (active !== transition) return;
    active = null;
    clearRipple();
    paint(selected);
   };
   transition.finished.then(finish, finish);
  } catch {
   active = null;
   clearRipple();
   paint(selected);
  }
 }
 selected = saved();
 paint(selected);
 document.addEventListener('click', event => {
  const button = event.target.closest?.(controls);
  if (!button) return;
  const next = selected === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('vedhem-theme', next); } catch {}
  change(next, true, button);
 });
 addEventListener('storage', event => {
  if (event.key === 'vedhem-theme' || event.key === null) change(saved());
 });
 addEventListener('pageshow', event => { if (event.persisted) change(saved(), false); });
 addEventListener('pagehide', () => active?.skipTransition());
 document.addEventListener('visibilitychange', () => { if (document.hidden) active?.skipTransition(); });
 motion.addEventListener('change', () => { if (motion.matches) active?.skipTransition(); });
})();

// One branded loading treatment. Status text and application state remain authoritative.
(() => {
 const NS='http://www.w3.org/2000/svg';
 const paths=['M302 615H455A136 136 0 0 0 727 615H879L690 1184H492Z','M921 615H1074A136 136 0 0 0 1346 615H1497L1308 1184H1168A136 136 0 0 0 896 1184H732Z'];
 function mark(){const span=document.createElement('span');span.className='vd-loader';span.setAttribute('aria-hidden','true');const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','270 500 1260 800');svg.setAttribute('width','32');svg.setAttribute('height','20');paths.forEach((d,i)=>{const path=document.createElementNS(NS,'path');path.setAttribute('d',d);path.setAttribute('class','vd-loader-part vd-loader-part-'+i);svg.append(path);});span.append(svg);return span;}
 const targets='.vd-loading-target,button[aria-busy],button[disabled],#ai-lock,#dashboard-loading,.ai-thinking,#storage-status,#data-status,#team-loading,#team-status,#team-comment-list,#st-status,#st-messages,#st-delete-status,#billing-message,#ai-pricing-status,#cal-history-status,.set-msg,.ob-msg';
 const words=/\b(?:loading|searching|checking|refreshing|syncing|sending|saving|deleting|updating|connecting|logging in|creating account|getting things ready|thinking)[^.!?]*(?:…|\.\.\.)/i;
 const submissions=new WeakSet();
 function update(el){
  if(!(el instanceof Element)||!el.matches(targets))return;
  const ownText=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ');
  const active=!el.hidden&&(el.id==='dashboard-loading'||el.id==='ai-lock'&&el.dataset.loading==='true'||el.matches('button')&&(el.getAttribute('aria-busy')==='true'||el.getAttribute('aria-busy')!=='false'&&el.disabled&&(submissions.has(el)||el.matches('#st-older,#st-refresh,#refresh-data')))||words.test(ownText));
  const existing=[...el.children].find(child=>child.classList.contains('vd-loader'));
  if(active&&!existing){const icon=mark();el.matches('button')?el.append(icon):el.prepend(icon);}
  else if(!active&&existing)existing.remove();
  el.classList.toggle('vd-loading-target',active);
  if(el.matches('button')&&!el.disabled&&el.getAttribute('aria-busy')!=='true')submissions.delete(el);
 }
 function scan(node){if(!(node instanceof Element))return;update(node);node.querySelectorAll(targets).forEach(update);}
 const observer=new MutationObserver(records=>{
  const candidates=new Set();for(const record of records){const parent=record.target.nodeType===3?record.target.parentElement:record.target;const nearest=parent?.closest?.(targets);if(nearest)candidates.add(nearest);for(const node of record.addedNodes||[])if(node instanceof Element&&!node.closest('.vd-loader'))scan(node);}
  candidates.forEach(update);
 });
 document.addEventListener('submit',event=>{const button=event.submitter;if(button){submissions.add(button);queueMicrotask(()=>update(button));}},true);
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-busy','data-loading','disabled','hidden']});
 scan(document.body);
})();
