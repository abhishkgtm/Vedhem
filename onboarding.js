// Vedhem onboarding: welcome -> plans -> connect accounts -> dashboard.
// New accounts land here first: dashboard.js sends anyone without user_metadata.onboarded back to this page.
(() => {
  // ---- Fill these in later ----
  const PAYMENT_URL = ''; // payment gateway checkout URL. Empty = shows a "not live yet" notice.
  const LOOKUP_URL = '';  // your backend endpoint for profile search. Empty = sample results (testing only).
  // GET LOOKUP_URL?platform=youtube|instagram|linkedin&q=<text>  ->  JSON array of
  // { handle, name, avatar (https url, optional), url, followers (number, optional), ...any other public fields }
  // -----------------------------

  const sb = window.vedhemSb;
  const $ = (s, r = document) => r.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const go = u => location.replace(u);
  if (!sb) { go('login.html'); return; }

  // Steps
  const steps = ['welcome', 'plans', 'connect'], dots = $$('.ob-dots li');
  let at = 0;
  const show = n => {
    at = n;
    $$('.ob-step').forEach(s => { s.hidden = s.dataset.step !== steps[n]; });
    dots.forEach((d, j) => d.classList.toggle('on', j <= n));
    const h = $(`[data-step="${steps[n]}"] [data-h]`);
    if (h) h.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  };
  $$('[data-next]').forEach(b => b.addEventListener('click', () => show(at + 1)));
  $('#ob-paid').addEventListener('click', () => {
    if (PAYMENT_URL) location.href = PAYMENT_URL;
    else $('#ob-paynote').hidden = false;
  });

  // Profile lookup: your backend in production, generated sample accounts while testing
  const cap = s => s.replace(/\b\w/g, c => c.toUpperCase());
  const urls = { youtube: h => 'https://www.youtube.com/@' + h, instagram: h => 'https://www.instagram.com/' + h, linkedin: h => 'https://www.linkedin.com/in/' + h };
  const sample = async (p, q) => {
    await new Promise(r => setTimeout(r, 400));
    const base = q.toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'user';
    const seed = [...base].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    return [0, 1].map(n => {
      const h = n ? base + 'official' : base;
      return { handle: h, name: cap(q) + (n ? ' Official' : ''), url: urls[p](h), followers: 800 + ((seed >> n) % 90000), sample: true };
    });
  };
  const lookup = async (p, q) => {
    if (!LOOKUP_URL) return sample(p, q);
    const r = await fetch(`${LOOKUP_URL}?platform=${p}&q=${encodeURIComponent(q)}`);
    if (!r.ok) throw new Error('lookup failed');
    return r.json();
  };

  // Connect step
  const labels = { youtube: ['YouTube', 'Search your channel name or @handle'], instagram: ['Instagram', 'Search your Instagram username'], linkedin: ['LinkedIn', 'Search your name or profile handle'] };
  const conn = {}; // platform -> public profile the user picked
  let active = null, seq = 0, timer, found = [];
  const panel = $('#ob-panel'), input = $('#ob-q'), list = $('#ob-res'), openBtn = $('#ob-open');
  const hd = r => String(r.handle || '').replace(/^@/, '');
  const fmt = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : n;
  const avatar = r => /^https:\/\//.test(r.avatar || '') ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : esc((r.name || hd(r) || '?').charAt(0));

  const paint = () => {
    $$('.ob-plat').forEach(b => {
      const p = b.dataset.p, c = conn[p];
      b.classList.toggle('done', !!c);
      b.setAttribute('aria-pressed', p === active);
      $('small', b).textContent = c ? '@' + hd(c) + ' connected' : 'Not connected';
    });
    openBtn.disabled = !Object.keys(conn).length;
  };

  $$('.ob-plat').forEach(b => b.addEventListener('click', () => {
    active = b.dataset.p; seq++; found = [];
    $('#ob-lab').textContent = 'Search your ' + labels[active][0] + ' username';
    input.placeholder = labels[active][1];
    input.value = ''; list.innerHTML = '';
    panel.hidden = false;
    paint();
    input.focus();
  }));

  const search = async () => {
    const q = input.value.trim().replace(/^@/, ''), t = ++seq, p = active;
    if (q.length < 2) { list.innerHTML = ''; return; }
    list.innerHTML = '<li class="ob-msg">Searching\u2026</li>';
    let r;
    try { r = await lookup(p, q); }
    catch (e) { if (t === seq) list.innerHTML = '<li class="ob-msg">Search is unavailable right now. Please try again.</li>'; return; }
    if (t !== seq) return; // a newer search or platform switch took over
    found = Array.isArray(r) ? r : [];
    list.innerHTML = found.length
      ? found.map((x, j) => `<li><span class="ob-av">${avatar(x)}</span><div><b>${esc(x.name || hd(x))}</b><small>@${esc(hd(x))}${x.followers != null ? ' \u00b7 ' + fmt(Number(x.followers)) + ' followers' : ''}</small></div><button class="btn sm" type="button" data-j="${j}">Connect</button></li>`).join('')
      : '<li class="ob-msg">No match found. Check the spelling and try again.</li>';
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 350); });

  list.addEventListener('click', e => {
    const b = e.target.closest('[data-j]');
    if (!b || !active) return;
    conn[active] = { ...found[b.dataset.j], handle: hd(found[b.dataset.j]), connectedAt: new Date().toISOString() };
    active = null; seq++;
    panel.hidden = true; list.innerHTML = '';
    paint();
  });

  // Finish: mark the account as onboarded and keep the picked profiles for the dashboard
  const finish = async () => {
    openBtn.disabled = true; $('#ob-skip').disabled = true; $('#ob-err').hidden = true;
    try {
      const { error } = await sb.auth.updateUser({ data: { onboarded: true, plan: 'free', connections: conn } });
      if (error) throw error;
      go('dashboard.html');
    } catch (e) {
      $('#ob-err').hidden = false;
      openBtn.disabled = !Object.keys(conn).length; $('#ob-skip').disabled = false;
    }
  };
  openBtn.addEventListener('click', finish);
  $('#ob-skip').addEventListener('click', finish);

  // Session guard
  sb.auth.getSession().then(({ data }) => {
    const s = data.session;
    if (!s) { go('login.html'); return; }
    const meta = s.user.user_metadata || {};
    if (meta.onboarded) { go('dashboard.html'); return; }
    const full = (meta.name || meta.full_name || s.user.email.split('@')[0]).trim();
    $$('[data-name]').forEach(e => { e.textContent = full.split(' ')[0]; });
    $('.ob').hidden = false;
    show(0);
  });
})();
