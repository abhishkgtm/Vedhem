// Settings: YouTube connect / change / disconnect, edit name, delete account.
// Profile, plan and session cards are plain HTML in dashboard.html. Everything is saved on the user
// (user_metadata), the same place onboarding saves it.
(() => {
  const LOOKUP_URL = window.vedhemConfig.apiBase + '/api/lookup'; // same backend URL as in onboarding.js, e.g. https://your-backend.vercel.app/api/lookup

  const { $, $$, esc } = dx;
  const sb = window.vedhemSb;
  const q1 = (s, r) => r.querySelector(s); // scoped lookup (dx.$ always searches the whole page)
  let seq = 0, timer, found = [];
  const handle = h => String(h || '').replace(/^@/, '');
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : n;
  const avatar = r => /^https:\/\//.test(r.avatar || '') ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : esc((r.name || handle(r.handle) || '?').charAt(0));
  const msg = t => { $('#set-ch .set-res').innerHTML = `<li class="set-msg">${t}</li>`; };
  const saveConnections = async next => {
    const { error } = await sb.auth.updateUser({ data: { connections: next } });
    if (error) throw error;
    dx.connections = next;
    dx.connectionChanged();
  };

  // ---- YouTube channel ----
  const draw = () => {
    const yt = dx.connections?.youtube;
    const info = yt ? `Connected as @${esc(handle(yt.handle))}${yt.subscribers != null ? ' \u00b7 ' + fmt(Number(yt.subscribers)) + ' subscribers' : ''}` : '';
    $('#set-ch').innerHTML =
      `<li><span>YouTube${info ? `<small>${info}</small>` : ''}</span><span class="set-btns">` +
      (yt ? '<button class="btn line sm" type="button" data-yt>Change</button><button class="btn line sm" type="button" data-off>Disconnect</button>'
          : '<button class="btn line sm" type="button" data-yt>Connect</button>') +
      '</span></li>' +
      '<li class="set-find" hidden><input type="search" placeholder="Search your channel name or @handle" aria-label="Search your YouTube channel" autocomplete="off" autocapitalize="off" spellcheck="false"><ul class="set-res" aria-live="polite"></ul></li>';
  };

  const search = async input => {
    const q = input.value.trim().replace(/^@/, ''), t = ++seq;
    if (q.length < 2) { $('#set-ch .set-res').innerHTML = ''; return; }
    if (!LOOKUP_URL) { msg('Search is not set up yet.'); return; }
    msg('Searching\u2026');
    let r;
    try {
      const res = await fetch(`${LOOKUP_URL}?platform=youtube&q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error('lookup failed');
      r = await res.json();
    } catch (e) { if (t === seq) msg('Search is unavailable right now. Please try again.'); return; }
    if (t !== seq) return; // a newer search took over
    found = Array.isArray(r) ? r : [];
    $('#set-ch .set-res').innerHTML = found.length
      ? found.map((x, j) => `<li><span class="dx-av">${avatar(x)}</span><div><b>${esc(x.name || handle(x.handle))}</b><small>@${esc(handle(x.handle))}${x.subscribers != null ? ' \u00b7 ' + fmt(Number(x.subscribers)) + ' subscribers' : ''}</small></div><button class="btn sm" type="button" data-j="${j}">Connect</button></li>`).join('')
      : '<li class="set-msg">No channel found. Check the spelling and try again.</li>';
  };

  const connect = async btn => {
    const pick = found[btn.dataset.j];
    if (!pick || !sb) return;
    btn.disabled = true;
    try {
      await saveConnections({ ...(dx.connections || {}), youtube: { ...pick, handle: handle(pick.handle), connectedAt: new Date().toISOString() } });
      seq++; draw();
    } catch (e) { btn.disabled = false; msg('Could not save. Please try again.'); }
  };

  const disconnect = async btn => {
    if (!confirm('Disconnect your YouTube channel?')) return;
    btn.disabled = true;
    const next = { ...(dx.connections || {}) };
    delete next.youtube;
    try { await saveConnections(next); seq++; draw(); }
    catch (e) { btn.disabled = false; alert('Could not disconnect. Please try again.'); }
  };

  // Listeners are attached once on the list; draw() only replaces its contents
  const list = $('#set-ch');
  list.addEventListener('click', e => {
    if (e.target.closest('[data-yt]')) {
      const box = q1('.set-find', list), input = q1('input', box);
      box.hidden = !box.hidden;
      seq++; input.value = ''; q1('.set-res', box).innerHTML = '';
      if (!box.hidden) input.focus();
      return;
    }
    const off = e.target.closest('[data-off]');
    if (off) { disconnect(off); return; }
    const b = e.target.closest('[data-j]');
    if (b) connect(b);
  });
  list.addEventListener('input', e => {
    if (!e.target.matches('.set-find input')) return;
    clearTimeout(timer);
    timer = setTimeout(() => search(e.target), 350);
  });

  // ---- Edit name ----
  const nm = $('.set-nm'), nf = $('#set-name-form'), ni = $('#set-name-in'), ne = $('#set-name-err');
  const closeName = () => { nf.hidden = true; nm.hidden = false; ne.hidden = true; };
  const applyName = full => { // same rules as the session code in dashboard.js
    dx.user.user_metadata = { ...dx.user.user_metadata, name: full, full_name: full };
    dx.paintIdentity();
  };
  $('#set-name-edit').addEventListener('click', () => {
    ni.value = dx.user.user_metadata?.name || dx.user.user_metadata?.full_name || '';
    nm.hidden = true; nf.hidden = false; ne.hidden = true;
    ni.focus(); ni.select();
  });
  $('#set-name-x').addEventListener('click', closeName);
  nf.addEventListener('submit', async e => {
    e.preventDefault();
    const full = ni.value.trim().replace(/\s+/g, ' ');
    if (!full || !sb) return;
    const save = q1('button[type=submit]', nf);
    save.disabled = true; ne.hidden = true;
    try {
      const { error } = await sb.auth.updateUser({ data: { name: full, full_name: full } });
      if (error) throw error;
      applyName(full); closeName();
    } catch (x) { ne.hidden = false; }
    save.disabled = false;
  });

  // ---- Delete account ----
  // Needs the delete_my_account() function from delete-account.sql in Supabase (a browser cannot delete users on its own).
  const dlg = $('#dx-del'), conf = $('#dx-del-in'), go = $('#dx-del-go'), err = $('#dx-del-err');
  $('#set-del').addEventListener('click', () => { conf.value = ''; go.disabled = true; err.hidden = true; dlg.showModal(); conf.focus(); });
  conf.addEventListener('input', () => { go.disabled = conf.value.trim() !== 'DELETE'; });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.hasAttribute('data-close')) dlg.close(); });
  go.addEventListener('click', async () => {
    if (!sb) return;
    go.disabled = true; err.hidden = true;
    try {
      const { error } = await sb.rpc('delete_my_account');
      if (error) throw error;
      try { await sb.auth.signOut({ scope: 'local' }); } catch (x) {}
      localStorage.removeItem('vedhem-workspace-v1:' + dx.user.id);
      localStorage.removeItem('vedhem-scripts-v1:' + dx.user.id);
      location.href = 'index.html';
    } catch (x) { err.hidden = false; go.disabled = conf.value.trim() !== 'DELETE'; }
  });

  $('#set-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), posts: dx.items }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'vedhem-planner-' + dx.day() + '.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    dx.notice('Planner exported.');
  });
  $('#set-sync').addEventListener('click', async e => {
    e.target.disabled = true; await dx.sync(); e.target.disabled = false;
    $('#set-storage').textContent = $('#storage-status').textContent;
  });
  $('#set-theme').addEventListener('click', () => document.querySelector('.dx-top .theme').click());
  $('#set-account-copy').addEventListener('click', async e => {
    if (!confirm('Replace this device’s planner with the saved account copy? Export any device-only changes first.')) return;
    e.target.disabled = true; await dx.useAccountCopy(); e.target.disabled = false;
    $('#set-storage').textContent = $('#storage-status').textContent;
  });
  let drawnConnections;
  dx.views.settings = { draw() { dx.billing.refresh(); const signature = JSON.stringify(dx.connections); if (signature !== drawnConnections) { drawnConnections = signature; draw(); } $('#set-storage').textContent = $('#storage-status').textContent + '. Export a copy whenever you need it.'; } };
})();
