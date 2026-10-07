// An account-scoped workspace powers every section. Never seed sample metrics.
window.dx = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const k = n => n == null ? '—' : new Intl.NumberFormat(undefined, { notation: Number(n) >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
  const date = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No date';
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const empty = text => `<div class="empty-state"><p>${esc(text)}</p><a class="btn line sm" href="#planner">Plan your first post</a></div>`;
  let workspace = { items: [] }, key, revision = 0, cloud = false, dirty = false, queue = Promise.resolve(), syncing = false, fetching = false, refreshToken = 0;
  const api = {
    $, $$, esc, k, date, day, empty, views: {}, connections: {}, live: null, liveError: '', user: null,
    get items() { return workspace.items; },
    get posts() { return api.live?.videos || []; },
    stats(el, rows) { el.innerHTML = rows.map(([l,v,n]) => `<div class="db-card db-stat"><small>${esc(l)}</small><b>${esc(v)}</b><em>${esc(n)}</em></div>`).join(''); },
    notice(text, bad = false) { const el = $('#workspace-status'); el.textContent = text; el.dataset.error = bad; },
    changed() { document.dispatchEvent(new CustomEvent('workspacechange')); },
    storageStatus(text) { $('#storage-status').textContent = text; },
    async init(user) {
      api.user = user; key = 'vedhem-workspace-v1:' + user.id;
      try { const saved = JSON.parse(localStorage.getItem(key)); if (saved && Array.isArray(saved.items)) { workspace = { items: saved.items }; revision = saved.revision || 0; dirty = !!saved.dirty; } } catch {}
      api.storageStatus('Saved on this device');
      await api.sync();
      addEventListener('storage', e => { if (e.key !== key || !e.newValue) return; try { const saved = JSON.parse(e.newValue); if (!Array.isArray(saved.items)) return; workspace = { items: saved.items }; revision = saved.revision || 0; dirty = !!saved.dirty; api.changed(); } catch {} });
      addEventListener('online', () => api.sync());
      api.changed();
    },
    cache() {
      try { localStorage.setItem(key, JSON.stringify({ ...workspace, revision, dirty })); return true; }
      catch { api.notice('Storage is unavailable. Keep this tab open and export your planner from Settings.', true); return false; }
    },
    async sync() {
      if (!api.user || syncing) return;
      syncing = true;
      try {
        const { data, error } = await window.vedhemSb.from('creator_workspaces').select('payload,revision').eq('user_id', api.user.id).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
        if (error) throw error;
        cloud = true;
        if (!data) {
          const created = await window.vedhemSb.from('creator_workspaces').insert({ user_id: api.user.id, payload: workspace, revision: 1 }).select('revision').abortSignal(AbortSignal.timeout(8000)).single();
          if (created.error) throw created.error;
          revision = created.data.revision; dirty = false;
        } else if (dirty && revision !== data.revision) {
          cloud = false; api.storageStatus('Sync conflict · device copy kept');
          api.notice('Your account was edited elsewhere. Export this device’s planner, then choose Use account copy in Settings.', true); return;
        } else if (!dirty) {
          workspace = { items: Array.isArray(data.payload?.items) ? data.payload.items : [] }; revision = data.revision;
        }
        api.cache(); api.storageStatus('Synced to your account'); api.changed();
      } catch { cloud = false; api.storageStatus('Device only · account sync unavailable'); }
      finally { syncing = false; }
      if (cloud && dirty) await api.persist();
    },
    async useAccountCopy() {
      try {
        const { data, error } = await window.vedhemSb.from('creator_workspaces').select('payload,revision').eq('user_id', api.user.id).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
        if (error || !data || !Array.isArray(data.payload?.items)) throw Error('No account copy is available. Your device copy is unchanged.');
        workspace = { items: data.payload.items }; revision = data.revision; dirty = false; cloud = true;
        api.cache(); api.storageStatus('Synced to your account'); api.notice('Account copy loaded.'); api.changed();
      } catch (e) { api.notice(e.message || 'Could not load the account copy.', true); }
    },
    persist() {
      dirty = true; const cached = api.cache(); api.changed();
      if (!cloud) {
        if (!cached) { api.storageStatus('Not saved · device storage unavailable'); return Promise.reject(Error('Changes are only in this tab. Export your planner before closing it.')); }
        api.notice('Saved on this device. Account sync is unavailable.'); return Promise.resolve();
      }
      queue = queue.then(async () => {
        if (!cloud) return;
        const payload = JSON.parse(JSON.stringify(workspace));
        const { data, error } = await window.vedhemSb.from('creator_workspaces').update({ payload, revision: revision + 1 }).eq('user_id', api.user.id).eq('revision', revision).select('revision').abortSignal(AbortSignal.timeout(8000)).maybeSingle();
        if (error || !data || !Number.isSafeInteger(data.revision)) { cloud = false; api.storageStatus('Device only · sync needs attention'); api.notice('Saved on this device. Account sync failed; your changes are kept here.', true); return; }
        revision = data.revision; dirty = JSON.stringify(payload) !== JSON.stringify(workspace); api.cache(); api.storageStatus('Synced to your account'); api.notice('Changes saved.');
      }).catch(() => { cloud = false; api.storageStatus('Device only · sync unavailable'); api.notice('Account sync is unavailable. Your device copy is kept.', true); });
      return queue;
    },
    async saveItem(item) {
      if (!item.t.trim()) throw Error('Give your post a title.');
      const at = workspace.items.findIndex(i => i.id === item.id);
      if (at < 0 && workspace.items.length >= 100) throw Error('Your planner holds 100 posts. Export and remove finished posts to make room.');
      if (item.s === 'scheduled' && !item.date) throw Error('Choose a date before scheduling.');
      const next = { id: item.id || crypto.randomUUID(), t: item.t.trim().slice(0,160), ch: item.ch, s: item.s, date: item.date || '', notes: (item.notes || '').slice(0,2000), updatedAt: new Date().toISOString() };
      const candidate = workspace.items.map(i => i.id === next.id ? next : i);
      if (at < 0) candidate.push(next);
      if (new TextEncoder().encode(JSON.stringify({ items: candidate })).length > 240000) throw Error('Your workspace is full. Export and remove older posts to make room.');
      if (at < 0) workspace.items.push(next); else workspace.items[at] = next;
      await api.persist();
    },
    async removeItem(id) { workspace.items = workspace.items.filter(i => i.id !== id); await api.persist(); },
    async refresh(force = false) {
      if (fetching || (document.hidden && !force)) return;
      const id = api.connections.youtube?.channelId, token = ++refreshToken;
      if (!id) { api.live = null; api.liveError = ''; api.changed(); return; }
      fetching = true; $('#refresh-data').disabled = true; $('#data-status').textContent = api.live ? 'Refreshing channel…' : 'Loading channel data…';
      try {
        const res = await fetch(`${window.vedhemConfig.apiBase}/api/channel?channelId=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(20000) });
        const data = await res.json();
        if (!res.ok) throw Error(data.error || 'Channel refresh failed.');
        if (token !== refreshToken || api.connections.youtube?.channelId !== id) return;
        api.live = data; api.liveError = ''; $('#data-status').textContent = 'Updated ' + new Date(data.fetchedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
      } catch (e) { if (token === refreshToken) { api.liveError = e.name === 'TimeoutError' ? 'The refresh timed out. Try again.' : e.message; $('#data-status').textContent = api.live ? 'Last refresh failed · previous snapshot' : 'Channel data unavailable'; } }
      finally {
        fetching = false; $('#refresh-data').disabled = false; api.changed();
        if (token !== refreshToken) api.refresh(true);
      }
    },
    connectionChanged() { refreshToken++; api.live = null; api.liveError = ''; $('#data-status').textContent = api.connections.youtube ? 'Refreshing channel…' : 'No channel connected'; api.changed(); if (!fetching) api.refresh(true); }
  };
  return api;
})();
