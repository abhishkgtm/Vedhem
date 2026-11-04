// Shared records use Supabase membership policies; personal workspace storage is untouched.
(() => {
  const { $, esc } = dx, sb = window.vedhemSb;
  let workspaces = [], people = [], projects = [], active = null, project = null, baseline = '', loading = false;
  const editable = () => active && ['owner', 'editor'].includes(active.role);
  const status = (text, bad = false) => {
    $('#team-status').textContent = text;
    $('#team-status').dataset.error = bad;
  };
  async function request(query) {
    const { data, error } = await query.abortSignal(AbortSignal.timeout(15000));
    if (error) throw Error(['PGRST205', 'PGRST202', '42P01'].includes(error.code) ? 'Team workspaces are not enabled yet. Please ask the account owner to finish setup.' : error.message || 'Could not reach your workspace.');
    return data;
  }
  const rpc = (name, args) => request(sb.rpc(name, args));
  const fields = () => ({ title: $('#team-project-title').value.trim(), stage: $('#team-stage').value, assignee: $('#team-assignee').value, date: $('#team-date').value, brief: $('#team-brief').value, script: $('#team-script').value, tasks: [...document.querySelectorAll('[data-team-task]')].map(row => ({ text: row.querySelector('[type=text]').value.trim(), done: row.querySelector('[type=checkbox]').checked })).filter(t => t.text) });
  const dirty = () => JSON.stringify(fields()) !== baseline;
  const close = () => {
    if (!dirty() || confirm('Close without saving your project changes? Export your draft if you want a copy.')) $('#team-editor').close();
  };
  function renderProjects() {
    const q = $('#team-search').value.toLowerCase();
    $('#team-projects').innerHTML = projects.filter(p => [p.data.title, p.data.script, p.data.brief].join(' ').toLowerCase().includes(q)).map(p => {
      const d = p.data, person = people.find(m => m.user_id === d.assignee), tasks = Array.isArray(d.tasks) ? d.tasks : [];
      return `<button class="team-project-open" type="button" data-project="${esc(p.id)}"><b>${esc(d.title)}</b><span>${esc(({ idea: 'Idea', draft: 'In production', review: 'Ready for review', ready: 'Ready to record', published: 'Published' })[d.stage] || 'Draft')} · ${esc(person?.email || 'Unassigned')}${d.date ? ' · ' + esc(d.date) : ''}</span><span>${d.script ? 'Script saved' : 'No script yet'} · ${tasks.filter(t => t.done).length}/${tasks.length} tasks complete</span></button>`;
    }).join('') || '<p class="db-note">No projects to show.</p>';
  }
  async function home() {
    if (loading) return;
    loading = true;
    $('#team-loading').hidden = false;
    try {
      const [ws, invites] = await Promise.all([request(sb.from('team_workspaces').select('*').order('created_at')), request(sb.from('team_invites').select('*').gt('expires_at', new Date().toISOString()))]);
      if (!Array.isArray(ws) || !Array.isArray(invites)) throw Error('Team workspaces are not enabled yet. Please ask the account owner to finish setup.');
      workspaces = ws;
      active = null;
      $('#team-active').hidden = true;
      $('#team-home').hidden = false;
      $('#team-workspaces').innerHTML = ws.map(w => `<div class="team-row"><div><b>${esc(w.name)}</b><small>${w.owner_id === dx.user.id ? 'Your workspace' : 'Shared with you'}</small></div><button class="btn line sm" type="button" data-workspace="${esc(w.id)}">Open</button></div>`).join('') || '<p class="db-note">Create your first shared workspace.</p>';
      const mine = invites.filter(i => i.email.toLowerCase() === dx.user.email?.toLowerCase());
      $('#team-incoming').innerHTML = mine.map(i => `<div class="team-row"><div><b>Workspace invitation</b><small>${esc(i.role)} · expires ${esc(new Date(i.expires_at).toLocaleDateString())}</small></div><button class="btn line sm" type="button" data-accept="${esc(i.id)}">Accept</button></div>`).join('') || '<p class="db-note">No pending invitations.</p>';
      status('');
    } catch (error) {
      status(error.message, true);
      $('#team-loading').innerHTML = '<button class="btn line sm" type="button" id="team-retry">Try again</button>';
      $('#team-retry').onclick = home;
      return;
    }
    finally {
      loading = false;
    }
    $('#team-loading').hidden = true;
  }
  async function openWorkspace(id) {
    status('Loading workspace…');
    try {
      const [members, rows] = await Promise.all([rpc('team_people', { w: id }), request(sb.from('team_projects').select('*').eq('workspace_id', id).order('updated_at', { ascending: false }))]);
      if (!Array.isArray(members) || !Array.isArray(rows)) throw Error('Could not load this workspace.');
      const membership = members.find(m => m.user_id === dx.user.id), w = workspaces.find(w => w.id === id);
      if (!membership || !w) {
        await home();
        throw Error('You no longer have access to this workspace.');
      }
      active = { ...w, role: membership.role };
      people = members;
      projects = rows;
      $('#team-home').hidden = true;
      $('#team-active').hidden = false;
      $('#team-title').textContent = w.name;
      $('#team-role').textContent = membership.role;
      $('#team-new-project').hidden = !editable();
      $('#team-import').hidden = !editable();
      $('#team-owner').hidden = membership.role !== 'owner';
      $('#team-people').innerHTML = members.map(m => `<div class="team-row"><div><b>${esc(m.email)}</b><small>${esc(m.role)}</small></div>${membership.role === 'owner' && m.role !== 'owner' ? `<div class="team-person-actions"><button class="btn line sm" type="button" data-member="${esc(m.user_id)}" data-role="${m.role === 'editor' ? 'viewer' : 'editor'}">Make ${m.role === 'editor' ? 'viewer' : 'editor'}</button><button class="btn line sm" type="button" data-member="${esc(m.user_id)}" data-role="remove">Remove</button></div>` : ''}</div>`).join('');
      if (membership.role === 'owner') {
        const invites = await request(sb.from('team_invites').select('*').eq('workspace_id', id));
        $('#team-pending').innerHTML = invites.map(i => `<div class="team-row"><div>${esc(i.email)}<small>${esc(i.role)} · ${new Date(i.expires_at) < new Date() ? 'Expired' : 'Pending'}</small></div><button class="btn line sm" type="button" data-cancel="${esc(i.id)}">Revoke</button></div>`).join('') || '<p class="db-note">No pending invitations.</p>';
      }
      renderProjects();
      status('Shared workspace · changes save to your team account. Refresh to see teammates’ latest changes.');
    } catch (error) {
      status(error.message, true);
    }
  }
  async function comments(id) {
    try {
      const rows = await request(sb.from('team_comments').select('*').eq('project_id', id).order('created_at'));
      if (project?.id !== id) return;
      $('#team-comment-list').innerHTML = rows.map(c => `<div class="team-row"><div><small>${esc(people.find(m => m.user_id === c.user_id)?.email || 'Former member')} · ${esc(new Date(c.created_at).toLocaleString())}</small><p>${esc(c.body)}</p></div></div>`).join('') || '<p class="db-note">Start the discussion.</p>';
    } catch (error) {
      $('#team-comment-list').textContent = error.message;
    }
  }
  function openProject(p = null) {
    if (!active) return;
    project = p;
    const d = p?.data || {};
    $('#team-project-title').value = d.title || '';
    $('#team-stage').value = d.stage || 'idea';
    $('#team-assignee').innerHTML = '<option value="">Unassigned</option>' + people.map(m => `<option value="${esc(m.user_id)}">${esc(m.email)}</option>`).join('');
    if (d.assignee && !people.some(m => m.user_id === d.assignee)) $('#team-assignee').insertAdjacentHTML('beforeend', `<option value="${esc(d.assignee)}">Former member · choose someone else</option>`);
    $('#team-assignee').value = d.assignee || '';
    $('#team-date').value = d.date || '';
    $('#team-brief').value = d.brief || '';
    $('#team-script').value = d.script || '';
    drawTasks(d.tasks || []);
    $('#team-project-fields').disabled = !editable();
    $('#team-project-save').hidden = !editable();
    $('#team-project-delete').hidden = !editable() || !p;
    $('#team-comments').hidden = !p;
    $('#team-comment-list').textContent = 'Loading comments…';
    $('#team-comment-body').value = '';
    $('#team-project-error').textContent = '';
    baseline = JSON.stringify(fields());
    dxSelects.refresh($('#team-editor'));
    $('#team-editor').showModal();
    if (p) comments(p.id);
  }
  function drawTasks(tasks) {
    $('#team-tasks').innerHTML = tasks.map((t, n) => `<div data-team-task><input type="checkbox" aria-label="Complete task ${n + 1}" ${t.done ? 'checked' : ''}><input type="text" maxlength="160" aria-label="Production task ${n + 1}" value="${esc(t.text)}" placeholder="What needs to happen?"><button type="button" data-team-task-remove="${n}" aria-label="Remove task ${n + 1}">×</button></div>`).join('');
    $('#team-task-add').disabled = tasks.length >= 20;
  }
  $('#team-task-add').onclick = () => {
    const tasks = fields().tasks;
    if (tasks.length >= 20) return;
    tasks.push({ text: '', done: false });
    drawTasks(tasks);
    $('#team-tasks').lastElementChild.querySelector('[type=text]').focus();
  };
  $('#team-tasks').onclick = e => {
    const b = e.target.closest('[data-team-task-remove]');
    if (!b) return;
    const rows = [...document.querySelectorAll('[data-team-task]')], tasks = rows.map(row => ({ text: row.querySelector('[type=text]').value, done: row.querySelector('[type=checkbox]').checked }));
    tasks.splice(Number(b.dataset.teamTaskRemove), 1);
    drawTasks(tasks);
  };
  async function action(button, fn) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      await fn();
    } catch (error) {
      status(error.message, true);
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
  $('#team-create').onsubmit = e => {
    e.preventDefault();
    action(e.submitter, async () => {
      const id = await rpc('team_create', { workspace_name: $('#team-name').value });
      $('#team-create').reset();
      await home();
      await openWorkspace(id);
    });
  };
  $('#team-workspaces').onclick = e => {
    const b = e.target.closest('[data-workspace]');
    if (b) action(b, () => openWorkspace(b.dataset.workspace));
  };
  $('#team-incoming').onclick = e => {
    const b = e.target.closest('[data-accept]');
    if (b) action(b, async () => {
      const id = await rpc('team_accept', { invitation: b.dataset.accept });
      await home();
      await openWorkspace(id);
    });
  };
  $('#team-invite').onsubmit = e => {
    e.preventDefault();
    action(e.submitter, async () => {
      await rpc('team_invite', { w: active.id, invite_email: $('#team-email').value, invite_role: $('#team-invite-role').value });
      $('#team-email').value = '';
      await openWorkspace(active.id);
      status('Invitation created. Ask this person to sign in, verify their email and open Workspace.');
    });
  };
  $('#team-people').onclick = e => {
    const b = e.target.closest('[data-member]');
    if (b && confirm('Change this teammate’s access?')) action(b, async () => {
      await rpc('team_member_change', { w: active.id, member_id: b.dataset.member, new_role: b.dataset.role === 'remove' ? null : b.dataset.role });
      await openWorkspace(active.id);
    });
  };
  $('#team-pending').onclick = e => {
    const b = e.target.closest('[data-cancel]');
    if (b) action(b, async () => {
      await rpc('team_cancel_invite', { invitation: b.dataset.cancel });
      await openWorkspace(active.id);
    });
  };
  $('#team-refresh').onclick = () => openWorkspace(active.id);
  $('#team-back').onclick = home;
  $('#team-search').oninput = renderProjects;
  $('#team-new-project').onclick = () => openProject();
  $('#team-projects').onclick = e => {
    const b = e.target.closest('[data-project]');
    if (b) openProject(projects.find(p => p.id === b.dataset.project));
  };
  $('#team-editor-close').onclick = close;
  $('#team-editor').addEventListener('cancel', e => {
    e.preventDefault();
    close();
  });
  $('#team-project-form').onsubmit = async e => {
    e.preventDefault();
    const b = e.submitter;
    b.disabled = true;
    b.setAttribute('aria-busy', 'true');
    try {
      if (!editable()) throw Error('This workspace is read-only for your role.');
      const data = fields();
      if (data.tasks.length > 20) throw Error('Use up to 20 production tasks.');
      await rpc('team_project_save', { w: active.id, project_id: project?.id || null, expected_revision: project?.revision || null, project_data: data });
      baseline = JSON.stringify(data);
      $('#team-editor').close();
      await openWorkspace(active.id);
    } catch (error) {
      $('#team-project-error').textContent = error.message;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
  };
  $('#team-project-delete').onclick = async e => {
    if (!project || !confirm('Delete this shared project, script and comments for everyone? Export a draft first if needed.')) return;
    const b = e.target;
    b.disabled = true;
    b.setAttribute('aria-busy', 'true');
    try {
      await rpc('team_project_delete', { project_id: project.id, expected_revision: project.revision });
      baseline = JSON.stringify(fields());
      $('#team-editor').close();
      await openWorkspace(active.id);
    } catch (error) {
      $('#team-project-error').textContent = error.message;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
  };
  $('#team-comment-form').onsubmit = async e => {
    e.preventDefault();
    const b = e.submitter;
    b.disabled = true;
    b.setAttribute('aria-busy', 'true');
    try {
      await rpc('team_comment', { project_id: project.id, comment_body: $('#team-comment-body').value });
      $('#team-comment-body').value = '';
      await comments(project.id);
    } catch (error) {
      $('#team-project-error').textContent = error.message;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
  };
  $('#team-draft-export').onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(fields(), null, 2)], { type: 'application/json' })), a = document.createElement('a');
    a.href = url;
    a.download = 'vedhem-team-draft.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('#team-import-go').onclick = e => {
    if (!confirm('Copy your personal projects and linked scripts into this shared workspace? Everyone in this team can read them.')) return;
    action(e.target, async () => {
      let scripts = [];
      try {
        scripts = JSON.parse(localStorage.getItem('vedhem-scripts-v1:' + dx.user.id) || '{}').scripts || [];
      } catch {
        throw Error('Could not read your personal scripts. Export them before trying again.');
      }
      let copied = 0;
      for (const item of dx.items) {
        if (projects.some(p => p.data.sourceAccount === dx.user.id && p.data.sourceId === item.id)) continue;
        const row = await rpc('team_project_save', { w: active.id, project_id: null, expected_revision: null, project_data: { title: item.t, stage: item.s === 'published' ? 'published' : item.s === 'idea' ? 'idea' : 'draft', assignee: '', date: item.date || '', brief: [item.audience, item.hook, item.notes].filter(Boolean).join('\n\n'), script: scripts.find(s => s.planId === item.id)?.body || '', tasks: item.tasks || [], sourceAccount: dx.user.id, sourceId: item.id } });
        projects.push(row);
        copied++;
      }
      await openWorkspace(active.id);
      status(copied + ' personal projects copied. Originals kept.');
    });
  };
  addEventListener('beforeunload', e => {
    if ($('#team-editor').open && dirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  dx.views.workspace = { draw: home };
})();
