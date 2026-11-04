// An account-scoped workspace powers every section. Never seed sample metrics.
window.dx = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }), standard = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
  const k = n => n == null ? '—' : (Number(n) >= 10000 ? compact : standard).format(n);
  const dates = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const date = d => d ? dates.format(new Date(d + (d.length === 10 ? 'T12:00:00' : ''))) : 'No date';
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const empty = text => `<div class="empty-state"><p>${esc(text)}</p><a class="btn line sm" href="#planner">Plan your first post</a></div>`;
  let workspace = { items: [] }, key, revision = 0, cloud = false, dirty = false, queue = Promise.resolve(), syncing = false, fetching = false, refreshToken = 0, pendingWrites = 0;
  const api = {
    $, $$, esc, k, date, day, empty, views: {}, connections: {}, live: null, liveError: '', user: null,
    setAiBrandText(element, text) {
      element.replaceChildren(...String(text ?? '').split(/(Vedhem AI)/gi).map((part, index) => {
        if (index % 2 === 0) return document.createTextNode(part);
        const wordmark = document.createElement('span');
        wordmark.className = 'vedhem-ai-brand';
        wordmark.textContent = 'Vedhem AI';
        return wordmark;
      }));
    },
    normalizeConnections(connections = {}) {
      const link = connections.youtube;
      if (!link || typeof link !== 'object') return {};
      return { youtube: { ...link, channelId: link.channelId || link.id || '', name: link.name || link.title || '', avatar: link.avatar || link.avatar_url || '' } };
    },
    get items() {
      return workspace.items;
    },
    get posts() {
      return api.live?.videos || [];
    },
    stats(el, rows) {
      el.innerHTML = rows.map(([l, v, n]) => `<div class="db-card db-stat"><small>${esc(l)}</small><b>${esc(v)}</b><em>${esc(n)}</em></div>`).join('');
    },
    notice(text, bad = false) {
      const el = $('#workspace-status');
      el.textContent = text;
      el.dataset.error = bad;
    },
    changed(kind = 'workspace') {
      document.dispatchEvent(new CustomEvent('workspacechange', { detail: { kind } }));
    },
    storageStatus(text) {
      $('#storage-status').textContent = text;
    },
    init(user) {
      api.user = user;
      key = 'vedhem-workspace-v1:' + user.id;
      try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved && Array.isArray(saved.items)) {
          workspace = { items: saved.items };
          revision = saved.revision || 0;
          dirty = !!saved.dirty;
        }
      } catch { }
      api.storageStatus('Saved on this device');
      api.sync();
      addEventListener('storage', e => {
        if (e.key !== key || !e.newValue) return;
        try {
          const saved = JSON.parse(e.newValue);
          if (!Array.isArray(saved.items)) return;
          workspace = { items: saved.items };
          revision = saved.revision || 0;
          dirty = !!saved.dirty;
          api.changed();
        } catch { }
      });
      addEventListener('online', () => api.sync());
      api.changed();
    },
    cache() {
      try {
        localStorage.setItem(key, JSON.stringify({ ...workspace, revision, dirty }));
        return true;
      }
      catch {
        api.notice('Storage is unavailable. Keep this tab open and export your planner from Settings.', true);
        return false;
      }
    },
    async sync() {
      if (!api.user || syncing || pendingWrites) return;
      syncing = true;
      try {
        const { data, error } = await window.vedhemSb.from('creator_workspaces').select('payload,revision').eq('user_id', api.user.id).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
        if (error) throw error;
        if (!data) {
          const initial = JSON.parse(JSON.stringify(workspace));
          const created = await window.vedhemSb.from('creator_workspaces').insert({ user_id: api.user.id, payload: initial, revision: 1 }).select('revision').abortSignal(AbortSignal.timeout(8000)).single();
          if (created.error) throw created.error;
          revision = created.data.revision;
          dirty = JSON.stringify(initial) !== JSON.stringify(workspace);
        } else if (dirty && revision !== data.revision) {
          cloud = false;
          api.storageStatus('Sync conflict · device copy kept');
          api.notice('Your account was edited elsewhere. Export this device’s planner, then choose Use account copy in Settings.', true);
          return;
        } else if (!dirty) {
          const next = { items: Array.isArray(data.payload?.items) ? data.payload.items : [] };
          const changed = JSON.stringify(next) !== JSON.stringify(workspace);
          workspace = next;
          revision = data.revision;
          if (changed) api.changed();
        }
        cloud = true;
        api.cache();
        api.storageStatus(dirty ? 'Syncing device changes…' : 'Synced to your account');
      } catch {
        cloud = false;
        api.storageStatus('Device only · account sync unavailable');
      }
      finally {
        syncing = false;
      }
      if (cloud && dirty) await api.persist();
    },
    async useAccountCopy() {
      await queue;
      try {
        const { data, error } = await window.vedhemSb.from('creator_workspaces').select('payload,revision').eq('user_id', api.user.id).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
        if (error || !data || !Array.isArray(data.payload?.items)) throw Error('No account copy is available. Your device copy is unchanged.');
        workspace = { items: data.payload.items };
        revision = data.revision;
        dirty = false;
        cloud = true;
        api.cache();
        api.storageStatus('Synced to your account');
        api.notice('Account copy loaded.');
        api.changed();
      } catch (e) {
        api.notice(e.message || 'Could not load the account copy.', true);
      }
    },
    persist() {
      dirty = true;
      const cached = api.cache();
      api.changed();
      if (!cloud) {
        if (!cached) {
          api.storageStatus('Not saved · device storage unavailable');
          return Promise.reject(Error('Changes are only in this tab. Export your planner before closing it.'));
        }
        api.notice(syncing ? 'Saved on this device. Syncing in the background…' : 'Saved on this device. Account sync is unavailable.');
        return Promise.resolve();
      }
      pendingWrites++;
      api.storageStatus('Saving changes…');
      queue = queue.then(async () => {
        if (!cloud) return;
        const payload = JSON.parse(JSON.stringify(workspace));
        const { data, error } = await window.vedhemSb.from('creator_workspaces').update({ payload, revision: revision + 1 }).eq('user_id', api.user.id).eq('revision', revision).select('revision').abortSignal(AbortSignal.timeout(8000)).maybeSingle();
        if (error || !data || !Number.isSafeInteger(data.revision)) {
          cloud = false;
          api.storageStatus('Device only · sync needs attention');
          api.notice('Saved on this device. Account sync failed; your changes are kept here.', true);
          return;
        }
        revision = data.revision;
        dirty = JSON.stringify(payload) !== JSON.stringify(workspace);
        api.cache();
        api.storageStatus(dirty || pendingWrites > 1 ? 'Saving changes…' : 'Synced to your account');
        api.notice('Changes saved.');
      }).catch(() => {
        cloud = false;
        api.storageStatus('Device only · sync unavailable');
        api.notice('Account sync is unavailable. Your device copy is kept.', true);
      }).finally(() => {
        pendingWrites--;
      });
      return queue;
    },
    async saveItem(item) {
      if (typeof item.t !== 'string' || !item.t.trim()) throw Error('Give your post a title.');
      const at = workspace.items.findIndex(i => i.id === item.id);
      const previous = at < 0 ? {} : workspace.items[at], input = { ...previous, ...item };
      if (at < 0 && workspace.items.length >= 100) throw Error('Your planner holds 100 posts. Export and remove finished posts to make room.');
      if (!['idea', 'draft', 'scheduled', 'published'].includes(input.s)) throw Error('Choose a valid status.');
      if (input.s === 'scheduled' && !input.date) throw Error('Choose a date before scheduling.');
      if (input.date && (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(input.date)) || new Date(input.date).toISOString().slice(0, 10) !== input.date)) throw Error('Choose a valid date.');
      if (input.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw Error('Choose a valid time.');
      const url = (input.url || '').trim();
      if (url) {
        try {
          const parsed = new URL(url);
          if (parsed.protocol !== 'https:') throw Error();
        } catch {
          throw Error('Use a full https:// link for your content or assets.');
        }
      }
      const originalChannel = input.originalChannel || (input.ch && input.ch !== 'YouTube' ? input.ch : previous.ch && previous.ch !== 'YouTube' ? previous.ch : null);
      const next = {
        id: item.id || crypto.randomUUID(), t: item.t.trim().slice(0, 160), ch: 'YouTube', s: input.s, date: input.date || '', notes: (input.notes || '').slice(0, 8000),
        audience: String(input.audience || '').slice(0, 240), hook: String(input.hook || '').slice(0, 500), thumbnail: String(input.thumbnail || '').slice(0, 500),
        format: ['Video', 'Short', 'Carousel', 'Image', 'Text', 'Other'].includes(input.format) ? input.format : 'Video', priority: ['normal', 'high'].includes(input.priority) ? input.priority : 'normal', time: input.time || '', url: url.slice(0, 1000),
        tasks: (Array.isArray(input.tasks) ? input.tasks : []).slice(0, 8).map(t => ({ text: String(t.text || '').trim().slice(0, 120), done: !!t.done })).filter(t => t.text),
        ...(originalChannel ? { originalChannel } : {}),
        createdAt: previous.createdAt || input.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      const candidate = workspace.items.map(i => i.id === next.id ? next : i);
      if (at < 0) candidate.push(next);
      if (new TextEncoder().encode(JSON.stringify({ items: candidate })).length > 240000) throw Error('Your workspace is full. Export and remove older posts to make room.');
      if (at < 0) workspace.items.push(next); else workspace.items[at] = next;
      await api.persist();
    },
    async removeItem(id) {
      workspace.items = workspace.items.filter(i => i.id !== id);
      await api.persist();
    },
    async refresh(force = false) {
      if (fetching || (document.hidden && !force)) return;
      const id = api.connections.youtube?.channelId, token = ++refreshToken;
      if (!id) {
        api.live = null;
        api.liveError = '';
        return;
      }
      fetching = true;
      $('#refresh-data').disabled = true;
      $('#data-status').textContent = api.live ? 'Refreshing channel…' : 'Loading channel data…';
      try {
        const res = await fetch(`${window.vedhemConfig.apiBase}/api/channel?channelId=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(20000) });
        const data = await res.json();
        if (!res.ok) throw Error(data.error || 'Channel refresh failed.');
        if (token !== refreshToken || api.connections.youtube?.channelId !== id) return;
        const changed = JSON.stringify([api.live?.channel, api.live?.videos]) !== JSON.stringify([data.channel, data.videos]) || !!api.liveError;
        api.live = data;
        api.liveError = '';
        api.paintIdentity?.();
        if (changed) api.changed('channel');
        $('#data-status').textContent = 'Updated ' + new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } catch (e) {
        if (token === refreshToken) {
          api.liveError = e.name === 'TimeoutError' ? 'The refresh timed out. Try again.' : e.message;
          $('#data-status').textContent = api.live ? 'Last refresh failed · previous snapshot' : 'Channel data unavailable';
          api.changed('channel');
        }
      }
      finally {
        fetching = false;
        $('#refresh-data').disabled = false;
        if (token !== refreshToken) api.refresh(true);
      }
    },
    connectionChanged() {
      refreshToken++;
      api.live = null;
      api.liveError = '';
      $('#data-status').textContent = api.connections.youtube ? 'Refreshing channel…' : 'No channel connected';
      api.paintIdentity?.();
      api.changed('channel');
      if (!fetching) api.refresh(true);
    }
  };
  return api;
})();
