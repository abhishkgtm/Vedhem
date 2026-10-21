// A device-local, account-scoped writing library, independent of planner sync.
(() => {
  const {$, esc} = dx;
  const view = $('#v-scripts'), editor = $('#sc-editor'), body = $('#sc-body');
  const fields = {title: $('#sc-title'), body, audience: $('#sc-audience'), takeaway: $('#sc-takeaway'), notes: $('#sc-notes'), stage: $('#sc-stage'), pace: $('#sc-pace')};
  const templates = {
    blank: '',
    video: '## Hook\n[Open with a specific question, surprise or result.]\n\n\n## The promise\n[What will the viewer know or be able to do by the end?]\n\n\n## The story\n[Build your main points with examples and visual moments.]\n\n\n## The payoff\n[Deliver on the promise. Make the takeaway clear.]\n\n\n## Call to action\n[Give the viewer one useful next step.]\n',
    short: '## Hook\n[Earn attention in the first few seconds.]\n\n\n## One clear idea\n[Show or explain one thing. Cut everything that does not serve it.]\n\n\n## Payoff & closing\n[Land the result or loop back to the opening.]\n',
    tutorial: '## The result\n[Show what the viewer will achieve.]\n\n\n## Before you begin\n[Tools, materials or knowledge they need.]\n\n\n## Step 1\n[One action and a clear demonstration.]\n\n\n## Step 2\n[Build on the first step.]\n\n\n## Common mistake\n[Help the viewer avoid a likely problem.]\n\n\n## Recap & next step\n[Show the finished result and what to try next.]\n',
    story: '## The opening moment\n[Drop the viewer into a specific scene.]\n\n\n## What I wanted\n[Set up the goal and why it mattered.]\n\n\n## What got in the way\n[Build tension with an obstacle.]\n\n\n## The turning point\n[What changed? Show the moment.]\n\n\n## What changed for me\n[Resolve the story with a takeaway the viewer can use.]\n'
  };
  let key, raw = null, docs = [], active = null, blocked = false, unsaved = false, deleted = [];
  const current = () => docs.find(d => d.id === active);
  const message = text => { $('#sc-save-state').textContent = text; };
  const spoken = text => text.replace(/^#{1,6}\s+.*$/gm, '').replace(/\[[^\]]*\]/g, '').trim();
  const wordCount = text => (text.match(/[\p{L}\p{N}]+(?:['’’-][\p{L}\p{N}]+)*/gu) || []).length;
  const download = (text, name, type) => {
    const url = URL.createObjectURL(new Blob([text], {type})), a = document.createElement('a');
    a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const filename = doc => (doc.title || 'Untitled script').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0,80) || 'script';
  function recovery(text) {
    blocked = true; $('#sc-recovery').hidden = false; $('#sc-recovery-text').textContent = text;
    message('Not saved · action needed'); dx.notice(text, true);
  }
  function load() {
    try {
      const stored = localStorage.getItem(key), parsed = stored ? JSON.parse(stored) : {scripts: []};
      if (!Array.isArray(parsed.scripts) || parsed.scripts.some(d => !d || typeof d.id !== 'string' || typeof d.body !== 'string')) throw Error();
      docs = parsed.scripts.map(d => ({...d, title: String(d.title || '').slice(0,160), audience: String(d.audience || ''), takeaway: String(d.takeaway || ''), notes: String(d.notes || ''), stage: ['draft','ready','recorded'].includes(d.stage) ? d.stage : 'draft', pace: Math.min(220,Math.max(80,Number(d.pace)||140))}));
      raw = stored; blocked = false; unsaved = false; $('#sc-recovery').hidden = true;
      return true;
    } catch { recovery('Your saved scripts could not be read. Your existing storage has not been overwritten. Export any open script before reloading.'); return false; }
  }
  function persist() {
    unsaved = true;
    if (blocked) return false;
    try {
      if (localStorage.getItem(key) !== raw) { recovery('Scripts changed in another tab. Your open version is kept here. Save it as a new copy or load the saved scripts.'); return false; }
      const next = JSON.stringify({version: 1, scripts: docs});
      localStorage.setItem(key, next); raw = next; unsaved = false; message('Saved on this device'); return true;
    } catch { message('Not saved · export a copy'); dx.notice('Script storage is unavailable or full. Keep this tab open and export your scripts before leaving.', true); return false; }
  }
  function list() {
    const q = $('#sc-search').value.trim().toLocaleLowerCase(), filter = $('#sc-filter').value;
    const matches = docs.filter(d => (filter === 'all' || (filter === 'pinned' ? d.pinned : d.stage === filter)) && [d.title,d.body,d.audience,d.notes,d.takeaway].join(' ').toLocaleLowerCase().includes(q))
      .sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    $('#sc-count').textContent = docs.length;
    $('#sc-results').textContent = `${matches.length} ${matches.length === 1 ? 'script' : 'scripts'}${q || filter !== 'all' ? ' found' : ''}`;
    $('#sc-list').innerHTML = matches.length ? matches.map(d => `<button type="button" class="sc-list-item" data-sc-id="${esc(d.id)}" ${d.id === active ? 'aria-current="true"' : ''}><b>${d.pinned ? '· ' : ''}${esc(d.title || 'Untitled script')}</b><span>${esc(spoken(d.body).replace(/\s+/g,' ').slice(0,85) || 'Your next idea starts here…')}</span><small>${{draft:'Draft',ready:'Ready to record',recorded:'Recorded'}[d.stage]} <i>·</i> ${wordCount(spoken(d.body))} words${d.pinned ? ' · Pinned' : ''}</small></button>`).join('') : '<p class="sc-no-results">'+(docs.length ? 'No scripts match. Try another search or filter.' : 'Your ideas belong here. Start a new script.')+'</p>';
  }
  function stats() {
    const doc = current(); if (!doc) return;
    const words = wordCount(spoken(body.value)), seconds = Math.ceil(words / doc.pace * 60);
    $('#sc-words').textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
    $('#sc-duration').textContent = `~${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} spoken`;
    const headings = [...body.value.matchAll(/^#{1,6}\s+(.+)$/gm)].slice(0,100);
    $('#sc-outline').innerHTML = headings.length ? headings.map(h => `<button type="button" data-sc-offset="${h.index}">${esc(h[1])}</button>`).join('') : '<p>Add ## headings to give your story a shape.</p>';
  }
  function show(id) {
    active = id; const doc = current();
    editor.hidden = !doc; $('#sc-empty').hidden = !!doc;
    if (doc) {
      for (const [name, el] of Object.entries(fields)) el.value = doc[name] ?? '';
      $('#sc-pin').setAttribute('aria-pressed', !!doc.pinned); $('#sc-pin').textContent = doc.pinned ? 'Pinned' : 'Pin script';
      if (!blocked) message(unsaved ? 'Not saved · export a copy' : 'Saved on this device');
      stats();
    }
    list();
  }
  function update() {
    const doc = current(); if (!doc) return;
    for (const [name, el] of Object.entries(fields)) doc[name] = name === 'pace' ? Math.min(220,Math.max(80,Number(el.value)||140)) : el.value;
    doc.updatedAt = new Date().toISOString(); persist(); stats(); list();
  }
  function add(template = 'blank', source) {
    if (blocked) { dx.notice('Resolve the script storage notice before creating another script.', true); return; }
    if (docs.length >= 100) { dx.notice('Your library holds 100 scripts. Export and remove finished scripts to make room.', true); return; }
    const now = new Date().toISOString();
    const doc = {title:'',body:templates[template] ?? '',audience:'',takeaway:'',notes:'',stage:'draft',pace:140,pinned:false,...source,id:crypto.randomUUID(),createdAt:now,updatedAt:now};
    docs.push(doc); persist(); $('#sc-search').value = ''; $('#sc-filter').value = 'all'; $('#sc-filter').dispatchEvent(new Event('change')); show(doc.id); $('#sc-title').focus();
  }
  function focusMode(on) {
    view.classList.toggle('sc-focused',on); $('#sc-focus').setAttribute('aria-pressed',on); $('#sc-focus').textContent = on ? 'Exit focus' : 'Focus';
    $('#dx-side').inert = on || (innerWidth < 860 && !$('.dx').classList.contains('open'));
    $('.dx-top').inert = on; $('.workspace-meta').inert = on;
  }
  const openTemplates = () => $('#sc-template-dialog').showModal();
  $('#sc-new').addEventListener('click',openTemplates); $('#sc-start').addEventListener('click',openTemplates);
  $('#sc-template-close').addEventListener('click',() => $('#sc-template-dialog').close());
  document.querySelectorAll('[data-sc-template]').forEach(b => b.addEventListener('click',() => { $('#sc-template-dialog').close(); add(b.dataset.scTemplate); }));
  Object.values(fields).forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input',update));
  $('#sc-pace').addEventListener('change',() => { if(current()) $('#sc-pace').value = current().pace; });
  $('#sc-search').addEventListener('input',list); $('#sc-filter').addEventListener('change',list);
  $('#sc-list').addEventListener('click',e => {
    const button = e.target.closest('[data-sc-id]'); if (!button) return;
    if (blocked) { dx.notice('Save your open version as a new copy or load saved scripts before switching.', true); return; }
    show(button.dataset.scId);
  });
  $('#sc-pin').addEventListener('click',() => { const doc = current(); if (!doc) return; doc.pinned = !doc.pinned; persist(); $('#sc-pin').setAttribute('aria-pressed',doc.pinned); $('#sc-pin').textContent = doc.pinned ? 'Pinned' : 'Pin script'; list(); });
  $('#sc-focus').addEventListener('click',() => focusMode(!view.classList.contains('sc-focused')));
  $('#sc-outline').addEventListener('click',e => {
    const button = e.target.closest('[data-sc-offset]'); if (!button) return;
    const at = Number(button.dataset.scOffset); body.focus(); body.setSelectionRange(at,body.value.indexOf('\n',at) < 0 ? body.value.length : body.value.indexOf('\n',at));
    // Estimate wrapped lines so long scripts jump close to the selected section.
    const columns = Math.max(20,body.clientWidth / (parseFloat(getComputedStyle(body).fontSize)*.52));
    const lines = body.value.slice(0,at).split('\n').reduce((sum,line) => sum + Math.max(1,Math.ceil(line.length/columns)),0);
    body.scrollTop = Math.max(0,(lines-2)*parseFloat(getComputedStyle(body).lineHeight));
  });
  function insert(text) {
    if (body.value.length - (body.selectionEnd-body.selectionStart) + text.length > body.maxLength) { message('Script limit reached · 100,000 characters'); return; }
    body.focus();
    // Native editing preserves the browser undo stack; the fallback handles other engines.
    if (!document.execCommand('insertText',false,text)) { body.setRangeText(text,body.selectionStart,body.selectionEnd,'end'); update(); }
  }
  document.querySelectorAll('[data-sc-insert]').forEach(b => {
    b.addEventListener('mousedown',e => e.preventDefault());
    b.addEventListener('click',() => insert(b.dataset.scInsert === 'heading' ? '\n\n## New section\n' : '[Visual: describe the shot]'));
  });
  $('#sc-find-toggle').addEventListener('click',() => { const panel = $('#sc-find-panel'); panel.hidden = !panel.hidden; $('#sc-find-toggle').setAttribute('aria-expanded',!panel.hidden); if (!panel.hidden) $('#sc-find').focus(); });
  $('#sc-find-next').addEventListener('click',() => {
    const q = $('#sc-find').value; if (!q) { $('#sc-find-status').textContent = 'Enter text to find.'; return; }
    const text = body.value.toLocaleLowerCase(), needle = q.toLocaleLowerCase();
    let at = text.indexOf(needle,body.selectionEnd); if (at < 0) at = text.indexOf(needle);
    $('#sc-find-status').textContent = at < 0 ? 'No matches.' : 'Match selected in your script.';
    if (at >= 0) { body.focus(); body.setSelectionRange(at,at+q.length); }
  });
  $('#sc-replace').addEventListener('click',() => {
    const q = $('#sc-find').value; if (!q) { $('#sc-find-status').textContent = 'Enter text to find.'; return; }
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'), matches = [...body.value.matchAll(pattern)].length;
    const next = body.value.replace(pattern,() => $('#sc-replacement').value);
    if (next.length > body.maxLength) { $('#sc-find-status').textContent = 'Replacement exceeds the script length limit.'; return; }
    if (matches) { body.focus(); body.select(); insert(next); }
    $('#sc-find-status').textContent = `${matches} ${matches === 1 ? 'replacement' : 'replacements'} made. Undo in the editor to revert.`;
  });
  $('#sc-duplicate').addEventListener('click',() => { const doc = current(); if(doc) add('blank',{...doc,title:(doc.title || 'Untitled script').slice(0,153)+' (copy)'}); });
  $('#sc-delete').addEventListener('click',() => {
    const doc = current(); if (!doc || blocked) return;
    if (!confirm(`Delete “${doc.title || 'Untitled script'}”? You can undo this until you leave this page.`)) return;
    deleted.push(structuredClone(doc)); docs = docs.filter(d => d.id !== doc.id); persist(); show(docs[0]?.id || null); focusMode(false); $('#sc-undo').hidden = false;
  });
  $('#sc-undo-button').addEventListener('click',() => { if (!deleted.length || blocked) return; if (docs.length >= 100) { dx.notice('Remove a script before restoring this one.',true); return; } const restored = deleted.pop(); docs.push(restored); persist(); show(restored.id); $('#sc-undo').hidden = !deleted.length; });
  $('#sc-copy').addEventListener('click',async() => { try { await navigator.clipboard.writeText(current().body); message('Script copied'); } catch { message('Copy unavailable · select the text or export it'); } });
  for (const [selector,extension] of [['#sc-export','txt'],['#sc-markdown','md']]) $(selector).addEventListener('click',() => {
    const doc = current(); if (doc) download(`${extension === 'md' ? '# ' : ''}${doc.title || 'Untitled script'}\n\n${doc.body}`,filename(doc)+'.'+extension,'text/plain;charset=utf-8');
  });
  $('#sc-backup').addEventListener('click',() => download(JSON.stringify({version:1,exportedAt:new Date().toISOString(),scripts:docs},null,2),'vedhem-scripts-'+dx.day()+'.json','application/json'));
  $('#sc-import').addEventListener('click',() => $('#sc-import-file').click());
  $('#sc-import-file').addEventListener('change',async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file || blocked) return;
    try {
      if (file.size > 12000000) throw Error('This backup is too large. Import a file smaller than 12 MB.');
      const data = JSON.parse(await file.text());
      if (data.version !== 1 || !Array.isArray(data.scripts) || !data.scripts.length) throw Error('Choose a valid Vedhem Scripts backup.');
      if (data.scripts.length + docs.length > 100) throw Error('The imported scripts would exceed the 100-script library limit.');
      const imported = data.scripts.map(d => {
        if (!d || typeof d.body !== 'string' || d.body.length > 100000) throw Error('A script in this backup is invalid or too long.');
        return {id:crypto.randomUUID(), title:String(d.title || '').slice(0,160), body:d.body, audience:String(d.audience || '').slice(0,400), takeaway:String(d.takeaway || '').slice(0,500), notes:String(d.notes || '').slice(0,6000), stage:['draft','ready','recorded'].includes(d.stage) ? d.stage : 'draft', pace:Math.min(220,Math.max(80,Number(d.pace)||140)), pinned:!!d.pinned, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()};
      });
      if (blocked) throw Error('Scripts changed while the backup was loading. Resolve the storage notice and try again.');
      docs.push(...imported); const saved = persist(); show(imported[0].id);
      if (saved) dx.notice(`${imported.length} scripts imported as new copies. Existing scripts kept.`);
    } catch (error) { dx.notice(error instanceof SyntaxError ? 'This file is not a valid JSON backup.' : error.message,true); }
  });
  $('#sc-reload').addEventListener('click',() => { if (!confirm('Load the scripts saved on this device? Export your open version first if you want to keep it.')) return; if(load()) show(docs[0]?.id || null); });
  $('#sc-recover-copy').addEventListener('click',() => {
    const copy = current() && structuredClone(current()); if (!copy) return;
    // Keep the open version if saved data cannot be read or the library is full.
    const previous = docs;
    if (!load()) return;
    if (docs.length >= 100) { docs = previous; recovery('The saved library is full. Export your open script, then load saved scripts to make room.'); return; }
    add('blank',{...copy,title:(copy.title || 'Untitled script').slice(0,148)+' (recovered)'});
  });
  addEventListener('storage',e => {
    if (!key || (e.key !== key && e.key !== null) || e.newValue === raw) return;
    if (current()) recovery('Scripts changed in another tab. Your open version is kept here. Save it as a new copy or load the saved scripts.');
    else if (load()) show(docs[0]?.id || null);
  });
  addEventListener('beforeunload',e => { if (unsaved) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('hashchange',() => { if (location.hash !== '#scripts') { focusMode(false); $('#sc-prompter').close(); } });
  document.addEventListener('keydown',e => {
    if (view.hidden) return;
    if (e.key === 'Escape') focusMode(false);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if(current()) persist(); }
  });
  // The rehearsal view never starts moving automatically, including with reduced motion.
  let frame = 0, last = 0, position = 0, running = false;
  const prompter = $('#sc-prompter'), scroll = $('#sc-prompter-scroll');
  function pause() { running = false; cancelAnimationFrame(frame); $('#sc-play').textContent = 'Start scrolling'; }
  function tick(time) {
    if (!running) return;
    position += Math.min(time-last,100) / 1000 * Number($('#sc-speed').value); scroll.scrollTop = position; last = time;
    if (scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight-1) { pause(); return; }
    frame = requestAnimationFrame(tick);
  }
  $('#sc-read').addEventListener('click',() => {
    const doc = current(); if (!doc) return;
    if (!spoken(doc.body)) { message('Add some spoken words to rehearse'); return; }
    $('#sc-prompter-title').textContent = doc.title || 'Rehearse your script'; $('#sc-prompter-text').textContent = spoken(doc.body); prompter.showModal(); scroll.scrollTop = 0;
  });
  $('#sc-play').addEventListener('click',() => { if (running) pause(); else { running = true; position = scroll.scrollTop; last = performance.now(); $('#sc-play').textContent = 'Pause'; frame = requestAnimationFrame(tick); } });
  $('#sc-restart').addEventListener('click',() => { pause(); scroll.scrollTop = 0; });
  $('#sc-size').addEventListener('input',e => $('#sc-prompter-text').style.fontSize = e.target.value+'px');
  $('#sc-prompter-close').addEventListener('click',() => prompter.close()); prompter.addEventListener('close',pause);
  document.addEventListener('visibilitychange',() => { if(document.hidden) pause(); });
  $('.sc-more').addEventListener('click',e => { if(e.target.closest('button')) $('.sc-more').open = false; });
  document.addEventListener('click',e => { if(!e.target.closest('.sc-more')) $('.sc-more').open = false; });
  dx.views.scripts = {draw() {
    if (key) return;
    key = 'vedhem-scripts-v1:'+dx.user.id;
    if (load()) show(docs[0]?.id || null);
  }};
})();
