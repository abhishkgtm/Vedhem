// The same workspace drives board, list, calendar and overview. Old posts need no migration.
(() => {
  const { $, esc, date, day } = dx;
  const formatLabel = value => value === 'Other' ? 'Custom' : value || 'Video';
  const states = [['idea', 'Ideas'], ['draft', 'In production'], ['scheduled', 'Scheduled'], ['published', 'Published']];
  let view = matchMedia('(max-width:640px)').matches ? 'list' : 'board', tasks = [], baseline = '', original = '', deletions = [], dragging = '';
  const youtubeTasks = ['Outline the story', 'Write the script & opening hook', 'Record the video', 'Edit & add captions', 'Create the title & thumbnail', 'Upload & check video settings'];
  const nextTask = i => (i.tasks || []).find(t => !t.done)?.text;
  const nextAction = i => i.s === 'published' ? 'Review what worked for your next video' : nextTask(i) || (i.s === 'idea' ? 'Shape the hook & outline' : i.s === 'scheduled' ? 'Confirm your upload in YouTube Studio' : i.tasks?.length ? 'Production complete · choose your upload date' : 'Add your production checklist');
  const endOfWeek = () => {
    const d = new Date();
    d.setDate(d.getDate() + 6);
    return day(d);
  };
  const overdue = i => i.s !== 'published' && i.date && i.date < day();
  const thisWeek = i => i.s !== 'published' && i.date >= day() && i.date <= endOfWeek();
  const readTasks = () => [...$('#post-tasks').children].map(row => ({ text: row.querySelector('[data-task-text]').value, done: row.querySelector('[type=checkbox]').checked }));
  const values = () => ({ id: $('#post-id').value, t: $('#post-title').value, ch: 'YouTube', s: $('#post-state').value, date: $('#post-date').value, time: $('#post-time').value, format: $('#post-format').value, priority: $('#post-priority').value, notes: $('#post-notes').value, audience: $('#post-audience').value, hook: $('#post-hook').value, thumbnail: $('#post-thumbnail').value, url: $('#post-url').value, tasks: readTasks() });
  const dirty = () => JSON.stringify(values()) !== baseline;
  const readiness = () => {
    const all = readTasks(), done = all.filter(t => t.done).length;
    $('#post-readiness').innerHTML = `<b>Before you publish</b><p>${all.length ? `${done} of ${all.length} production tasks complete.` : 'Add a production checklist to track your progress.'}</p><p>${$('#post-thumbnail').value.trim() ? 'Thumbnail concept saved.' : 'Plan a thumbnail that works with your title.'}</p><small>Check your final title, thumbnail, description and visibility in YouTube Studio.</small>`;
  };
  const showTab = name => {
    document.querySelectorAll('[data-post-tab]').forEach(b => {
      const selected = b.dataset.postTab === name;
      b.setAttribute('aria-selected', selected);
      b.tabIndex = selected ? 0 : -1;
      $('#panel-' + b.dataset.postTab).hidden = !selected;
    });
    readiness();
  };
  const drawTasks = () => {
    $('#post-tasks').innerHTML = tasks.map((task, n) => `<div class="task-row"><input type="checkbox" aria-label="Complete task ${n + 1}" ${task.done ? 'checked' : ''}><input data-task-text aria-label="Task ${n + 1}" maxlength="120" placeholder="What needs to happen?" value="${esc(task.text)}"><button type="button" data-task-remove="${n}" aria-label="Remove task ${n + 1}">×</button></div>`).join('');
    $('#post-task-add').disabled = tasks.length >= 8;
    $('#post-task-template').disabled = tasks.length >= 8;
    $('#post-task-count').textContent = tasks.length ? tasks.filter(t => t.done).length + '/' + tasks.length : '';
  };
  const dateHint = () => {
    const stamp = $('#post-date').value, status = $('#post-state').value;
    $('#post-date-hint').textContent = stamp && stamp < day() && status !== 'published' ? 'This date has passed. Choose a new date or mark the post as published.' : status === 'published' ? 'Marked published by you. This does not publish to YouTube.' : 'A date is required for scheduled posts. Dates are planning reminders.';
  };
  const openEditor = (item = {}, overrides = {}) => {
    if ($('#post-editor').open) return;
    const next = { ...item, ...overrides };
    original = item.id ? JSON.stringify(item) : '';
    $('#post-id').value = next.id || '';
    $('#post-title').value = next.t || '';
    $('#post-state').value = next.s || 'idea';
    $('#post-date').value = next.date || '';
    $('#post-notes').value = next.notes || '';
    $('#post-time').value = next.time || '';
    $('#post-format').value = next.format || 'Video';
    $('#post-priority').value = next.priority || 'normal';
    $('#post-url').value = next.url || '';
    for (const field of ['audience', 'hook', 'thumbnail']) $('#post-' + field).value = next[field] || '';
    tasks = structuredClone(next.tasks || []);
    drawTasks();
    dateHint();
    $('#post-error').textContent = '';
    $('#editor-title').textContent = item.id ? 'Your video plan' : 'Plan a new video';
    $('#post-delete').hidden = !item.id;
    $('#post-duplicate').hidden = !item.id;
    updateScriptLink();
    showTab(overrides.s === 'scheduled' ? 'publish' : 'brief');
    baseline = JSON.stringify(values());
    dxSelects.refresh($('#post-editor'));
    $('#post-editor').showModal();
    $('#post-title').focus();
  };
  dx.editPost = id => {
    const item = dx.items.find(i => i.id === id);
    if (item) openEditor(item);
  };
  dx.newPost = options => openEditor({}, options);
  const close = () => {
    if (!dirty() || confirm('Discard unsaved changes to this post?')) $('#post-editor').close();
  };
  const filtered = () => {
    const q = $('#pl-search').value.trim().toLowerCase(), status = $('#pl-status').value, when = $('#pl-when').value, priority = $('#pl-priority').value, format = $('#pl-format').value;
    const items = dx.items.filter(i => (!status || i.s === status) && (!priority || i.priority === priority) && (!format || (i.format || 'Video') === format) && (!when || (when === 'week' ? thisWeek(i) : when === 'overdue' ? overdue(i) : !i.date)) && (!q || [i.t, i.notes, i.audience, i.hook, i.thumbnail, ...(i.tasks || []).map(t => t.text)].join(' ').toLowerCase().includes(q)));
    const sort = $('#pl-sort').value;
    return items.sort((a, b) => sort === 'title' ? a.t.localeCompare(b.t) : sort === 'updated' ? (b.updatedAt || '').localeCompare(a.updatedAt || '') : sort === 'priority' ? (Number(b.priority === 'high') - Number(a.priority === 'high') || (a.date || '9999').localeCompare(b.date || '9999')) : (a.date || '9999').localeCompare(b.date || '9999') || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  };
  const card = i => {
    const checklist = i.tasks || [], done = checklist.filter(t => t.done).length;
    return `<article class="pl-item" data-id="${esc(i.id)}" draggable="${view === 'board'}"><button class="pl-open" type="button" data-edit="${esc(i.id)}"><span class="pl-card-meta"><span>${esc(formatLabel(i.format))}</span>${i.priority === 'high' ? '<span class="priority-tag">High priority</span>' : ''}</span><b>${esc(i.t)}</b><span class="pl-next-task"><small>${i.s === 'published' ? 'PUBLISHED' : nextTask(i) ? 'NEXT STEP' : 'NEXT UP'}</small><span>${esc(nextAction(i))}</span></span>${checklist.length ? `<span class="pl-progress-track" aria-hidden="true"><i style="width:${done / checklist.length * 100}%"></i></span>` : ''}<span class="pl-card-details"><time class="${overdue(i) ? 'is-overdue' : ''}" ${i.date ? `datetime="${esc(i.date)}"` : ''}>${overdue(i) ? 'Overdue · ' : ''}${i.date ? date(i.date) : 'No date yet'}${i.time ? ' · ' + esc(i.time) : ''}</time>${checklist.length ? `<span class="task-progress" aria-label="${done} of ${checklist.length} tasks completed">✓ ${done}/${checklist.length}</span>` : ''}</span></button><div class="pl-card-actions"><label class="sr-only" for="status-${esc(i.id)}">Status for ${esc(i.t)}</label><select id="status-${esc(i.id)}" data-status="${esc(i.id)}">${states.map(([s, l]) => `<option value="${s}" ${i.s === s ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="pl-delete" type="button" data-delete="${esc(i.id)}" aria-label="Delete ${esc(i.t)}" title="Delete plan"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg></button></div></article>`;
  };
  const draw = () => {
    dxSelects.refresh();
    const active = document.activeElement?.id, items = filtered(), status = $('#pl-status').value;
    const upcoming = dx.items.filter(i => i.s !== 'published' && i.date).sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''))[0];
    const focus = upcoming || dx.items.filter(i => i.s === 'draft').sort((a, b) => Number(b.priority === 'high') - Number(a.priority === 'high'))[0];
    $('#pl-focus').hidden = !focus;
    if (focus) $('#pl-focus').innerHTML = `<div><span class="focus-label">${overdue(focus) ? 'NEEDS A NEW DATE' : focus.date ? 'NEXT PLANNED UPLOAD' : 'KEEP CREATING'}</span><h3>${esc(focus.t)}</h3><p>${focus.date ? date(focus.date) + (focus.time ? ' · ' + esc(focus.time) : '') + ' · ' : ''}${esc(nextAction(focus))}</p></div><button type="button" class="btn sm" data-focus="${esc(focus.id)}">${overdue(focus) ? 'Review date' : 'Continue'} →</button>`;
    $('#pl-summary').innerHTML = [['', 'All videos', dx.items.length], ['draft', 'In production', dx.items.filter(i => i.s === 'draft').length], ['week', 'Next 7 days', dx.items.filter(thisWeek).length], ['overdue', 'Need a new date', dx.items.filter(overdue).length]].map(([filter, label, count]) => `<button type="button" data-summary="${filter}" aria-pressed="${filter === 'draft' ? status === 'draft' : filter ? $('#pl-when').value === filter : !status && !$('#pl-when').value}"><span>${label}</span><b>${count}</b></button>`).join('');
    document.querySelectorAll('[data-pl-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.plView === view));
    $('#pl').dataset.view = view;
    const filters = ['pl-search', 'pl-status', 'pl-when', 'pl-priority', 'pl-format'].some(id => $('#' + id).value);
    $('#pl-count').textContent = items.length + ' ' + (items.length === 1 ? 'video' : 'videos') + (filters ? ' matching your filters' : ' in your workspace');
    $('#pl-filters-toggle').textContent = filters ? 'Filters · active' : 'Filters';
    $('#pl-clear').hidden = !filters;
    if (!items.length) {
      $('#pl').innerHTML = `<div class="planner-empty"><span aria-hidden="true"><svg class="i"><use href="#i-plan"/></svg></span><h3>${filters ? 'No videos match these filters' : 'Your next video starts here'}</h3><p>${filters ? 'Try a different search or clear your filters.' : 'Add an idea above or start a video plan. Keep the hook, production tasks and target date together.'}</p><button class="btn sm" type="button" ${filters ? 'data-clear' : 'data-add="idea"'}>${filters ? 'Clear filters' : 'Plan your first video'}</button>${filters ? '' : '<div class="planner-start-steps"><span><b>01</b> Capture an idea</span><span><b>02</b> Follow your checklist</span><span><b>03</b> Plan the upload</span></div>'}</div>`;
      return;
    }
    $('#pl').innerHTML = view === 'list' ? `<div class="pl-list">${items.map(card).join('')}</div>` : states.filter(([s]) => !status || s === status).map(([s, label]) => {
      const group = items.filter(i => i.s === s);
      return `<section class="pl-col" data-drop="${s}" aria-label="${label}"><div class="pl-col-heading"><h3><i data-state="${s}"></i>${label}<span>${group.length}</span></h3><button type="button" data-add="${s}" aria-label="Add video to ${label}">＋</button></div><p class="pl-col-description">${({ idea: 'Hooks worth exploring', draft: 'Script, record, edit', scheduled: 'Your planned uploads', published: 'Learn and create again' })[s]}</p><div class="pl-column-posts">${group.map(card).join('') || `<p class="column-empty">${({ idea: 'Save your next video idea.', draft: 'Move an idea here when you start creating.', scheduled: 'Set a date when your video is ready.', published: 'Mark your video published after it goes live.' })[s]}</p>`}</div><button class="pl-add-column" type="button" data-add="${s}">＋ Add video</button></section>`;
    }).join('');
    dxSelects.refresh($('#pl'));
    if (active?.startsWith('status-')) document.getElementById(active)?.focus({ preventScroll: true });
  };
  const reset = () => {
    ['pl-search', 'pl-status', 'pl-when', 'pl-priority', 'pl-format'].forEach(id => $('#' + id).value = '');
    draw();
  };
  const move = async (id, status) => {
    const item = dx.items.find(i => i.id === id);
    if (!item || item.s === status) return;
    if (status === 'scheduled' && !item.date) {
      openEditor(item, { s: status });
      $('#post-date').focus();
      draw();
      return;
    }
    try {
      await dx.saveItem({ ...item, s: status });
    } catch (e) {
      dx.notice(e.message, true);
      draw();
    }
  };
  $('#pl').addEventListener('click', e => {
    const edit = e.target.closest('[data-edit]'), add = e.target.closest('[data-add]'), remove = e.target.closest('[data-delete]');
    if (remove) {
      remove.disabled = true;
      removePost(remove.dataset.delete).finally(() => {
        remove.disabled = false;
      });
    } else if (edit) dx.editPost(edit.dataset.edit); else if (add) openEditor({}, { s: add.dataset.add }); else if (e.target.closest('[data-clear]')) reset();
  });
  $('#pl').addEventListener('change', e => {
    if (e.target.matches('[data-status]')) move(e.target.dataset.status, e.target.value);
  });
  $('#pl').addEventListener('dragstart', e => {
    const card = e.target.closest('[data-id]');
    if (!card || e.target.closest('.glass-select,.pl-delete')) {
      e.preventDefault();
      return;
    }
    dragging = card.dataset.id;
    e.dataTransfer.setData('text/plain', dragging);
    e.dataTransfer.effectAllowed = 'move';
    card.classList.add('is-dragging');
  });
  $('#pl').addEventListener('dragover', e => {
    const col = e.target.closest('[data-drop]');
    if (dragging && col) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.is-drop-target').forEach(c => c.classList.remove('is-drop-target'));
      col.classList.add('is-drop-target');
    }
  });
  const clearDrag = () => {
    dragging = '';
    document.querySelectorAll('.is-dragging,.is-drop-target').forEach(c => c.classList.remove('is-dragging', 'is-drop-target'));
  };
  $('#pl').addEventListener('drop', e => {
    const col = e.target.closest('[data-drop]');
    if (dragging && col) {
      e.preventDefault();
      move(dragging, col.dataset.drop);
    }
    clearDrag();
  });
  $('#pl').addEventListener('dragend', clearDrag);
  $('#pl-search').addEventListener('input', draw);
  ['pl-status', 'pl-when', 'pl-priority', 'pl-format', 'pl-sort'].forEach(id => $('#' + id).addEventListener('change', draw));
  document.querySelectorAll('[data-pl-view]').forEach(b => b.addEventListener('click', () => {
    view = b.dataset.plView;
    draw();
  }));
  $('#pl-filters-toggle').addEventListener('click', e => {
    const open = $('#pl-filters').hidden;
    $('#pl-filters').hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', open);
  });
  $('#pl-reset').addEventListener('click', reset);
  $('#pl-summary').addEventListener('click', e => {
    const b = e.target.closest('[data-summary]');
    if (!b) return;
    reset();
    if (b.dataset.summary === 'draft') $('#pl-status').value = 'draft'; else $('#pl-when').value = b.dataset.summary;
    draw();
  });
  $('#pl-clear').addEventListener('click', reset);
  $('#pl-focus').addEventListener('click', e => {
    const b = e.target.closest('[data-focus]');
    if (b) {
      dx.editPost(b.dataset.focus);
      const item = dx.items.find(i => i.id === b.dataset.focus);
      showTab(overdue(item) || item.s === 'scheduled' ? 'publish' : item.s === 'draft' ? 'production' : 'brief');
    }
  });
  $('#pl-new').addEventListener('click', () => openEditor());
  $('#pl-add').addEventListener('submit', async e => {
    e.preventDefault();
    const b = e.target.querySelector('button');
    b.disabled = true;
    try {
      await dx.saveItem({ t: $('#pl-t').value, ch: 'YouTube', s: 'idea', date: '', notes: '' });
      $('#pl-t').value = '';
      $('#pl-t').focus();
      if (['pl-search', 'pl-status', 'pl-when', 'pl-priority', 'pl-format'].some(id => $('#' + id).value)) reset();
    }
    catch (err) {
      dx.notice(err.message, true);
    } finally {
      b.disabled = false;
    }
  });
  $('#editor-close').addEventListener('click', close);
  $('#post-editor').addEventListener('cancel', e => {
    e.preventDefault();
    close();
  });
  addEventListener('beforeunload', e => {
    if ($('#post-editor').open && dirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  document.querySelectorAll('[data-post-tab]').forEach(b => {
    b.addEventListener('click', () => showTab(b.dataset.postTab));
    b.addEventListener('keydown', e => {
      const tabs = [...document.querySelectorAll('[data-post-tab]')], n = tabs.indexOf(b);
      let next;
      if (e.key === 'ArrowRight') next = tabs[(n + 1) % tabs.length]; else if (e.key === 'ArrowLeft') next = tabs[(n + tabs.length - 1) % tabs.length]; else if (e.key === 'Home') next = tabs[0]; else if (e.key === 'End') next = tabs.at(-1);
      if (next) {
        e.preventDefault();
        showTab(next.dataset.postTab);
        next.focus();
      }
    });
  });
  $('#post-form').addEventListener('invalid', e => {
    const panel = e.target.closest('[role=tabpanel]');
    if (panel) showTab(panel.id.replace('panel-', ''));
  }, true);
  $('#post-state').addEventListener('change', () => {
    dateHint();
    if (['scheduled', 'published'].includes($('#post-state').value)) showTab('publish');
  });
  $('#post-date').addEventListener('change', dateHint);
  $('#post-task-add').addEventListener('click', () => {
    tasks = readTasks();
    if (tasks.length >= 8) return;
    tasks.push({ text: '', done: false });
    drawTasks();
    $('#post-tasks').lastElementChild.querySelector('[data-task-text]').focus();
  });
  $('#post-task-template').addEventListener('click', () => {
    tasks = readTasks();
    for (const text of youtubeTasks) {
      if (tasks.length < 8 && !tasks.some(t => t.text === text)) tasks.push({ text, done: false });
    }
    drawTasks();
  });
  $('#post-tasks').addEventListener('click', e => {
    const b = e.target.closest('[data-task-remove]');
    if (!b) return;
    tasks = readTasks();
    tasks.splice(Number(b.dataset.taskRemove), 1);
    drawTasks();
    $('#post-task-add').focus();
  });
  $('#post-tasks').addEventListener('change', () => {
    tasks = readTasks();
    $('#post-task-count').textContent = tasks.length ? tasks.filter(t => t.done).length + '/' + tasks.length : '';
  });
  const updateScriptLink = () => {
    const linked = dx.scripts?.forPlan($('#post-id').value);
    $('#post-script-open').textContent = linked ? 'Open script' : 'Write script';
    $('#post-script-label').textContent = linked ? (linked.title || 'Untitled script') : 'Keep your video and script together.';
    $('#post-script-link').hidden = !!linked || !dx.scripts?.hasScripts();
  };
  document.addEventListener('scriptschange', () => {
    if ($('#post-editor').open) updateScriptLink();
  });
  const savePlan = async () => {
    if (!$('#post-form').reportValidity()) throw Error('Give your video a title before opening its script.');
    const input = values();
    if (input.s === 'scheduled' && !input.date) {
      showTab('publish');
      $('#post-date').focus();
      throw Error('Choose a date before scheduling.');
    }
    if (input.id && JSON.stringify(dx.items.find(i => i.id === input.id)) !== original) throw Error('This post changed while you were editing. Copy your notes, then close and reopen it to see the latest version.');
    input.id = input.id || crypto.randomUUID();
    try {
      await dx.saveItem(input);
    } finally {
      const saved = dx.items.find(i => i.id === input.id);
      if (saved) {
        $('#post-id').value = saved.id;
        original = JSON.stringify(saved);
        baseline = JSON.stringify(values());
      }
    }
    return dx.items.find(i => i.id === input.id);
  };
  for (const [id, linkExisting] of [['post-script-open', false], ['post-script-link', true]]) $('#' + id).addEventListener('click', async e => {
    e.target.disabled = true;
    $('#post-error').textContent = '';
    try {
      dx.scripts.check();
      const plan = await savePlan();
      if (linkExisting) {
        $('#post-editor').close();
        dx.scripts.linkDialog({ planId: plan.id });
      }
      else {
        dx.scripts.openForPlan(plan.id);
        $('#post-editor').close();
      }
    } catch (error) {
      $('#post-error').textContent = error.message;
    }
    finally {
      e.target.disabled = false;
      updateScriptLink();
    }
  });
  $('#post-form').addEventListener('submit', async e => {
    e.preventDefault();
    const b = e.target.querySelector('[type=submit]');
    b.disabled = true;
    try {
      await savePlan();
      $('#post-editor').close();
    }
    catch (err) {
      $('#post-error').textContent = err.message;
    } finally {
      b.disabled = false;
    }
  });
  $('#post-duplicate').addEventListener('click', async () => {
    const b = $('#post-duplicate');
    b.disabled = true;
    try {
      const input = values();
      await dx.saveItem({ ...input, id: undefined, t: (input.t + ' (copy)').slice(0, 160), s: 'idea', date: '', time: '', url: '', tasks: input.tasks.map(t => ({ ...t, done: false })) });
      $('#post-editor').close();
      reset();
      dx.notice('Copy added to Ideas.');
    }
    catch (e) {
      $('#post-error').textContent = e.message;
    } finally {
      b.disabled = false;
    }
  });
  const showUndo = () => {
    const latest = deletions.at(-1);
    $('#pl-undo').hidden = !latest;
    if (latest) $('#pl-undo-text').textContent = 'Deleted “' + latest.t + '”.' + (deletions.length > 1 ? ' ' + deletions.length + ' deletions to undo.' : '');
  };
  const removePost = async (id, fromEditor = false) => {
    const item = dx.items.find(i => i.id === id);
    if (!item) return;
    try {
      const snapshot = structuredClone(item);
      await dx.removeItem(item.id);
      deletions.push(snapshot);
      if (fromEditor) $('#post-editor').close();
      showUndo();
      $('#pl-undo-go').focus({ preventScroll: true });
    }
    catch (e) {
      if (fromEditor) $('#post-error').textContent = e.message; else dx.notice(e.message, true);
    }
  };
  $('#post-delete').addEventListener('click', async e => {
    const button = e.currentTarget;
    button.disabled = true;
    try {
      await removePost($('#post-id').value, true);
    } finally {
      button.disabled = false;
    }
  });
  $('#pl-undo-go').addEventListener('click', async e => {
    const restored = deletions.at(-1);
    if (!restored) return;
    e.target.disabled = true;
    try {
      if (!dx.items.some(i => i.id === restored.id)) await dx.saveItem(restored);
      deletions.splice(deletions.indexOf(restored), 1);
      showUndo();
      reset();
      dx.notice('Post restored.');
      if (!deletions.length) document.getElementById('status-' + restored.id + '-control')?.focus({ preventScroll: true });
    } catch (err) {
      dx.notice(err.message, true);
    } finally {
      e.target.disabled = false;
    }
  });
  dx.views.planner = { draw };
})();
