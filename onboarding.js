// Vedhem onboarding: welcome -> plans -> connect YouTube -> dashboard.
// New accounts land here first: dashboard.js sends anyone without user_metadata.onboarded back to this page.
(() => {
  // ---- Configuration ----
  const LOOKUP_URL = window.vedhemConfig.apiBase + '/api/lookup';  // your backend endpoint: GET /api/lookup?platform=youtube&q=<text>
  // Returns JSON array: [{ handle, name, avatar (https url), url, subscribers (number) }]
  // Set this once your backend is ready.
  // ----------------------

  const sb = window.vedhemSb;
  const studio = new URLSearchParams(location.search).get('next') === 'studio';
  const destination = studio ? '/dashboard#studio' : '/dashboard';
  const login = studio ? '/login?next=studio' : '/login';
  const $ = (s, r = document) => r.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const go = u => location.replace(u);
  if (!sb) { go(login); return; }

  // Steps
  const steps = ['welcome', 'plans', 'connect'], dots = $$('.ob-dots li');
  let at = 0;
  const show = n => {
    at = n;
    $$('.ob-step').forEach(s => { s.hidden = s.dataset.step !== steps[n]; });
    dots.forEach((d, j) => { d.classList.toggle('on', j <= n); j === n ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'); });
    $('#ob-back').hidden = n === 0;
    $('#ob-progress-text').textContent = 'Step ' + (n + 1) + ' of 3';
    const h = $(`[data-step="${steps[n]}"] [data-h]`);
    if (h) h.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  };
  $$('[data-next]').forEach(b => b.addEventListener('click', () => show(at + 1)));
  $('#ob-back').addEventListener('click', () => show(Math.max(0, at - 1)));

  // YouTube profile lookup
  const lookup = async (q) => {
    if (!LOOKUP_URL) throw new Error('Backend not configured');
    const r = await fetch(`${LOOKUP_URL}?platform=youtube&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('lookup failed');
    return r.json();
  };

  // Connect step
  const conn = {}; // youtube -> public profile the user picked
  let seq = 0, timer, found = [];
  const panel = $('#ob-panel'), input = $('#ob-q'), list = $('#ob-res'), openBtn = $('#ob-open');
  const fmt = n => n >= 1000000 ? (n / 1000000).toFixed(1).replace('.0', '') + 'M' : n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : n;
  const avatar = r => /^https:\/\//.test(r.avatar) ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : esc((r.name || r.handle || '?').charAt(0));

  const paint = () => {
    const b = $('.ob-plat');
    b.classList.toggle('done', !!conn.youtube);
    b.setAttribute('aria-pressed', String(!!conn.youtube));
    $('small', b).textContent = conn.youtube ? '@' + String(conn.youtube.handle || '').replace(/^@/, '') + ' connected' : 'Not connected';
    openBtn.disabled = !conn.youtube;
  };

  $('.ob-plat').addEventListener('click', () => {
    seq++; found = [];
    input.value = ''; list.innerHTML = '';
    panel.hidden = false;
    paint();
    input.focus();
  });

  const search = async () => {
    const q = input.value.trim().replace(/^@/, ''), t = ++seq;
    if (q.length < 2) { list.innerHTML = ''; return; }
    list.innerHTML = '<li class="ob-msg">Searching\u2026</li>';
    let r;
    try { r = await lookup(q); }
    catch (e) {
      if (t === seq) {
        list.innerHTML = '<li class="ob-msg">' + (e.message.includes('not configured') ? 'Backend not set up yet. Come back later.' : 'Search unavailable. Try again.') + '</li>';
      }
      return;
    }
    if (t !== seq) return;
    found = Array.isArray(r) ? r : [];
    list.innerHTML = found.length
      ? found.map((x, j) => `<li><span class="ob-av">${avatar(x)}</span><div><b>${esc(x.name)}</b><small>@${esc(x.handle)}${x.subscribers != null ? ' \u00b7 ' + fmt(Number(x.subscribers)) + ' subscribers' : ''}</small></div><button class="btn sm" type="button" data-j="${j}">Connect</button></li>`).join('')
      : '<li class="ob-msg">No channel found. Check the spelling and try again.</li>';
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 350); });

  list.addEventListener('click', e => {
    const b = e.target.closest('[data-j]');
    if (!b) return;
    if (!found[b.dataset.j]) return;
    conn.youtube = { ...found[b.dataset.j], handle: String(found[b.dataset.j].handle || '').replace(/^@/, ''), connectedAt: new Date().toISOString() };
    seq++;
    panel.hidden = true; list.innerHTML = '';
    paint();
  });

  // Finish: mark the account as onboarded and save the YouTube channel
  const finish = async () => {
    openBtn.disabled = true; openBtn.setAttribute('aria-busy','true'); $('#ob-skip').disabled = true; $('#ob-skip').setAttribute('aria-busy','true'); $('#ob-err').hidden = true;
    try {
      const { error } = await sb.auth.updateUser({ data: { onboarded: true, plan: 'free', connections: conn } });
      if (error) throw error;
      go(destination);
    } catch (e) {
      $('#ob-err').hidden = false; openBtn.removeAttribute('aria-busy'); $('#ob-skip').removeAttribute('aria-busy');
      openBtn.disabled = !conn.youtube; $('#ob-skip').disabled = false;
    }
  };
  openBtn.addEventListener('click', finish);
  $('#ob-skip').addEventListener('click', finish);

  // Session guard
  sb.auth.getSession().then(({ data }) => {
    const s = data.session;
    if (!s) { go(login); return; }
    const meta = s.user.user_metadata || {};
    if (meta.onboarded) { go(destination); return; }
    const full = (meta.name || meta.full_name || s.user.email.split('@')[0]).trim();
    $$('[data-name]').forEach(e => { e.textContent = full.split(' ')[0]; });
    $('.ob').hidden = false;
    show(0);
  });
})();
