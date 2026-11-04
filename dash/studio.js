// Authenticated enquiry inbox. Every read and mutation is authorized again in PostgreSQL.
(() => {
  const { $, esc } = dx, sb = window.vedhemSb;
  let role = 'client', staff = [], enquiries = [], selected = null, history = [], ready = false, busy = false, refreshing = false, timer = null, channel = null, queued = null, loadTurn = 0, createNonce = null, controlSignature = '', deleting = null;
  const drafts = new Map(), nonces = new Map(), labels = { new: 'New', in_progress: 'In progress', closed: 'Closed' };
  const agency = () => role === 'staff' || role === 'admin';
  const status = (message, error = false) => {
    $('#st-status').textContent = message;
    $('#st-status').dataset.error = error;
  };
  async function rpc(name, args = {}) {
    const { data, error } = await sb.rpc(name, args).abortSignal(AbortSignal.timeout(15000));
    if (error) throw Error(['PGRST202', 'PGRST205', '42P01', '42883'].includes(error.code) ? (name === 'studio_delete' ? (role === 'admin' ? 'Deletion is not enabled yet. Run the Studio deletion migration in Supabase, then try again.' : 'Enquiry deletion is temporarily unavailable. Please contact our team.') : 'Studio messaging is not available yet. Please try again later.') : error.message || 'Could not connect. Your draft is kept here.');
    return data;
  }
  const deleteFeedback = (message, error = false) => {
    const note = $('#st-delete-status');
    note.textContent = message;
    note.hidden = !message;
    note.dataset.error = error;
  };
  const draft = () => {
    if (selected) drafts.set(selected.id, $('#st-body').value);
  };
  function list() {
    $('#st-list').innerHTML = enquiries.map(q => `<button class="st-thread" type="button" data-st-thread="${esc(q.id)}" aria-current="${q.id === selected?.id}"><b>${esc(q.subject)}</b><small>${esc(q.service)} · ${esc(labels[q.status] || q.status)}</small>${agency() ? `<small>${esc(q.client_email || 'Client')} · ${q.assigned_to ? 'Assigned' : 'Unassigned'}</small>` : ''}${Number(q.unread) > 0 ? `<em>${Number(q.unread)}</em>` : ''}</button>`).join('') || '<p class="db-note">No enquiries yet.</p>';
  }
  function paintStaff() {
    $('#st-heading').textContent = agency() ? 'Studio inbox' : 'Let’s make something great.';
    $('#v-studio .db-sub').textContent = agency() ? 'Read client briefs, take enquiries and keep the conversation moving.' : 'Talk to our team about your next project. We’ll reply here.';
    $('#st-inbox-title').textContent = agency() ? 'Client enquiries' : 'Your enquiries';
    $('#st-new').hidden = agency();
    $('#st-admin').hidden = role !== 'admin';
    $('#st-staff-list').innerHTML = staff.map(person => `<div class="st-person"><span>${esc(person.email)}${person.id === dx.user.id ? ' · you' : ''}</span>${person.id !== dx.user.id ? `<button class="btn line sm" type="button" data-st-remove="${esc(person.email)}">Revoke</button>` : ''}</div>`).join('');
  }
  function chat() {
    const q = selected;
    if (!q) return;
    $('#st-delete').hidden = role !== 'admin' && q.client_id !== dx.user.id;
    $('#st-delete').disabled = busy;
    $('#st-delete').setAttribute('aria-busy', String(deleting === q.id));
    $('#st-delete-label').textContent = deleting === q.id ? 'Deleting…' : 'Delete enquiry';
    $('#st-title').textContent = q.subject;
    $('#st-meta').textContent = q.service + ' · ' + (labels[q.status] || q.status) + (agency() ? ' · ' + (q.client_email || 'Client') : '');
    $('#st-close').textContent = q.status === 'closed' ? 'Reopen enquiry' : 'Close enquiry';
    $('#st-staff-tools').hidden = !agency();
    $('#st-note-label').hidden = !agency();
    $('#st-assignment-label').hidden = role !== 'admin';
    $('#st-take').hidden = !agency() || q.assigned_to === dx.user.id;
    const signature = JSON.stringify([q.id, q.status, q.assigned_to, staff]);
    if (signature !== controlSignature) {
      controlSignature = signature;
      $('#st-state').value = q.status;
      $('#st-assignment').innerHTML = '<option value="">Unassigned</option>' + staff.map(p => `<option value="${esc(p.id)}">${esc(p.email)}</option>`).join('');
      $('#st-assignment').value = q.assigned_to || '';
    }
    const canReply = q.status !== 'closed' && (!agency() || role === 'admin' || q.assigned_to === dx.user.id);
    $('#st-body').disabled = !canReply;
    $('#st-reply [type=submit]').disabled = !canReply || busy;
    $('#st-note').disabled = !canReply;
    $('#st-compose-hint').textContent = q.status === 'closed' ? 'Reopen to continue.' : !canReply ? 'Take this enquiry to reply.' : 'Replies are saved to this conversation.';
    const log = $('#st-messages'), nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    log.innerHTML = history.map(m => `<article class="st-message ${m.sender_id === dx.user.id ? 'mine ' : ''}${m.kind === 'note' ? 'note' : ''}"><small>${m.kind === 'note' ? 'Private staff note' : m.sender_id === dx.user.id ? 'You' : m.author === 'agency' ? 'Vedhem Studio' : 'Client'}</small><p>${esc(m.body)}</p><time datetime="${esc(m.created_at)}">${esc(new Date(m.created_at).toLocaleString())}</time></article>`).join('');
    if (nearBottom) log.scrollTop = log.scrollHeight;
    dxSelects.refresh($('#v-studio'));
  }
  async function openThread(id) {
    draft();
    deleteFeedback('');
    selected = enquiries.find(q => q.id === id);
    if (!selected) return;
    const turn = ++loadTurn;
    $('#st-create').hidden = true;
    $('#st-empty').hidden = true;
    $('#st-chat').hidden = false;
    history = [];
    $('#st-body').value = drafts.get(id) || '';
    $('#st-note').checked = false;
    chat();
    $('#st-messages').textContent = 'Loading messages…';
    $('#st-reply [type=submit]').disabled = true;
    try {
      const rows = await rpc('studio_history', { enquiry: id });
      if (turn !== loadTurn) return;
      if (!Array.isArray(rows)) throw Error('Could not load messages.');
      history = rows;
      $('#st-older').hidden = rows.length < 100;
      chat();
      $('#st-messages').scrollTop = $('#st-messages').scrollHeight;
      list();
      await read();
      status('');
    } catch (error) {
      if (turn === loadTurn) {
        status(error.message, true);
        $('#st-reply [type=submit]').disabled = true;
      }
    }
  }
  async function read() {
    const log = $('#st-messages');
    if (log.scrollHeight - log.scrollTop - log.clientHeight > 80) return;
    const last = history.at(-1);
    if (selected && last && location.hash === '#studio' && !document.hidden) {
      await rpc('studio_read', { enquiry: selected.id, through_id: last.id });
      const q = enquiries.find(q => q.id === selected.id);
      if (q) q.unread = 0;
      list();
    }
  }
  async function refresh() {
    if (refreshing || !ready) return;
    refreshing = true;
    try {
      const rows = await rpc('studio_list');
      if (!Array.isArray(rows)) throw Error('Could not load enquiries.');
      enquiries = rows;
      if (selected) {
        const q = rows.find(q => q.id === selected.id);
        if (!q) {
          draft();
          selected = null;
          loadTurn++;
          $('#st-chat').hidden = true;
          $('#st-empty').hidden = false;
          status('That enquiry is no longer available to this account.');
        } else {
          selected = q;
          const id = q.id, turn = loadTurn, newRows = await rpc('studio_history', { enquiry: id });
          if (selected?.id === id && turn === loadTurn) {
            if (!Array.isArray(newRows)) throw Error('Could not load messages.');
            const known = new Set(history.map(m => m.id));
            history = [...history, ...newRows.filter(m => !known.has(m.id))].sort((a, b) => a.id - b.id);
            chat();
            await read();
          }
        }
      }
      list();
      return true;
    } catch (error) {
      status(error.message + ' Your draft is kept here.', true);
      return false;
    } finally {
      refreshing = false;
    }
  }
  function stop() {
    clearInterval(timer);
    clearTimeout(queued);
    timer = null;
    if (channel) {
      sb.removeChannel(channel);
      channel = null;
    }
  }
  function watch() {
    stop();
    timer = setInterval(() => {
      if (!document.hidden && location.hash === '#studio') refresh();
    }, 10000);
    const changed = () => {
      clearTimeout(queued);
      queued = setTimeout(() => {
        if (location.hash === '#studio') refresh();
      }, 250);
    };
    channel = sb.channel('studio-inbox-' + dx.user.id).on('postgres_changes', { event: '*', schema: 'public', table: 'studio_enquiries' }, changed).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'studio_messages' }, changed).subscribe();
  }
  async function home() {
    status('Loading your Studio inbox…');
    $('#st-refresh').disabled = true;
    try {
      const boot = await rpc('studio_bootstrap');
      if (!boot || !['client', 'staff', 'admin'].includes(boot.role)) throw Error('Studio messaging is not available yet. Please try again later.');
      role = boot.role;
      staff = Array.isArray(boot.staff) ? boot.staff : [];
      ready = true;
      paintStaff();
      $('#st-new').disabled = false;
      const loaded = await refresh();
      if (location.hash === '#studio') watch();
      if (loaded) status('Messages update automatically. You can also refresh anytime.');
    } catch (error) {
      ready = false;
      $('#st-new').disabled = true;
      status(error.message, true);
    } finally {
      $('#st-refresh').disabled = false;
    }
  }
  $('#st-refresh').onclick = () => ready ? refresh() : home();
  $('#st-list').onclick = e => {
    const button = e.target.closest('[data-st-thread]');
    if (button) openThread(button.dataset.stThread);
  };
  $('#st-new').onclick = () => {
    draft();
    selected = null;
    loadTurn++;
    $('#st-chat').hidden = true;
    $('#st-empty').hidden = true;
    $('#st-create').hidden = false;
    $('#st-subject').focus();
    list();
  };
  $('#st-cancel').onclick = () => {
    $('#st-create').hidden = true;
    $('#st-empty').hidden = false;
  };
  $('#st-body').oninput = draft;
  $('#st-create').onsubmit = async event => {
    event.preventDefault();
    if (busy || !ready) return;
    busy = true;
    const button = $('#st-create [type=submit]');
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    const payload = { title: $('#st-subject').value.trim(), category: $('#st-service').value, message: $('#st-first').value.trim() }, signature = JSON.stringify(payload);
    if (createNonce?.signature !== signature) createNonce = { signature, id: crypto.randomUUID() };
    try {
      const id = await rpc('studio_create', { ...payload, nonce: createNonce.id });
      createNonce = null;
      $('#st-create').reset();
      await refresh();
      await openThread(id);
      status('Enquiry sent. The team will reply here.');
    } catch (error) {
      status(error.message + ' Your brief is kept here.', true);
    } finally {
      busy = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      if (selected) chat();
    }
  };
  $('#st-reply').onsubmit = async event => {
    event.preventDefault();
    if (busy || !selected) return;
    const id = selected.id, body = $('#st-body').value.trim();
    if (!body) return;
    busy = true;
    const button = $('#st-reply [type=submit]');
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    const privateNote = agency() && $('#st-note').checked, signature = JSON.stringify([body, privateNote]);
    let pending = nonces.get(id);
    if (pending?.signature !== signature) {
      pending = { signature, id: crypto.randomUUID() };
      nonces.set(id, pending);
    }
    try {
      await rpc('studio_send', { enquiry: id, message: body, private_note: privateNote, nonce: pending.id });
      nonces.delete(id);
      drafts.delete(id);
      if (selected?.id === id) {
        $('#st-body').value = '';
        $('#st-note').checked = false;
      }
      await refresh();
      status('Message sent.');
    } catch (error) {
      status(error.message + ' Your message is kept here.', true);
    } finally {
      busy = false;
      button.removeAttribute('aria-busy');
      if (selected) chat();
    }
  };
  async function update(statusValue, assignee) {
    if (!selected || busy) return;
    busy = true;
    try {
      await rpc('studio_update', { enquiry: selected.id, new_status: statusValue, assignee });
      await refresh();
      status('Enquiry updated.');
    } catch (error) {
      status(error.message, true);
    } finally {
      busy = false;
      if (selected) chat();
    }
  }
  $('#st-close').onclick = () => update(selected?.status === 'closed' ? 'new' : 'closed', agency() ? (role === 'admin' ? selected?.assigned_to : dx.user.id) : null);
  $('#st-delete').onclick = async () => {
    if (!selected || busy) return;
    const id = selected.id;
    if (!confirm('Delete this enquiry and all its messages? This cannot be undone.')) return;
    busy = true;
    deleting = id;
    chat();
    deleteFeedback('Deleting enquiry…');
    try {
      await rpc('studio_delete', { enquiry: id });
      drafts.delete(id);
      nonces.delete(id);
      enquiries = enquiries.filter(q => q.id !== id);
      if (selected?.id === id) {
        selected = null;
        history = [];
        loadTurn++;
        controlSignature = '';
        $('#st-body').value = '';
        $('#st-chat').hidden = true;
        $('#st-empty').hidden = false;
      }
      list();
      deleteFeedback('');
      status('Enquiry deleted.');
    } catch (error) {
      status(error.message, true);
      if (selected?.id === id) {
        deleteFeedback(error.message, true);
        $('#st-delete-status').focus();
      }
    } finally {
      busy = false;
      deleting = null;
      if (selected) chat();
    }
  };
  $('#st-take').onclick = () => update(selected?.status, dx.user.id);
  $('#st-update').onclick = () => update($('#st-state').value, role === 'admin' ? $('#st-assignment').value || null : dx.user.id);
  $('#st-older').onclick = async () => {
    if (!selected || !history.length) return;
    const id = selected.id;
    $('#st-older').disabled = true;
    try {
      const older = await rpc('studio_history', { enquiry: id, before_id: history[0].id });
      if (selected?.id !== id) return;
      history = [...older, ...history];
      $('#st-older').hidden = older.length < 100;
      chat();
    } catch (error) {
      status(error.message, true);
    } finally {
      $('#st-older').disabled = false;
    }
  };
  $('#st-staff-form').onsubmit = async event => {
    event.preventDefault();
    const button = $('#st-staff-form [type=submit]');
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      await rpc('studio_staff_set', { email_address: $('#st-staff-email').value, enabled: true });
      $('#st-staff-email').value = '';
      await home();
      status('Employee access granted.');
    } catch (error) {
      status(error.message, true);
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  };
  $('#st-staff-list').onclick = async event => {
    const button = event.target.closest('[data-st-remove]');
    if (!button || !confirm('Revoke Studio access for ' + button.dataset.stRemove + '?')) return;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      await rpc('studio_staff_set', { email_address: button.dataset.stRemove, enabled: false });
      await home();
      status('Employee access revoked.');
    } catch (error) {
      status(error.message, true);
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  };
  addEventListener('hashchange', () => {
    if (location.hash !== '#studio') {
      draft();
      stop();
      loadTurn++;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && location.hash === '#studio' && ready) refresh();
  });
  dx.views.studio = { draw: home };
})();
