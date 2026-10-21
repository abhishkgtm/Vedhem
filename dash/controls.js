// Custom, select-only comboboxes. Native selects only store form values;
// every visible trigger and option is rendered by Vedhem (including on mobile).
(() => {
  const controls = new WeakMap();
  let active = null, serial = 0, search = '', searchTimer;
  const available = control => [...control.select.options].filter(option => !option.hidden && !option.disabled && !option.parentElement.disabled);
  const sync = control => {
    const {select, trigger, value} = control;
    value.textContent = select.selectedOptions[0]?.textContent || 'Choose an option';
    trigger.disabled = select.disabled;
    trigger.setAttribute('aria-required', String(select.required));
    if (active === control && select.disabled) close(false);
  };
  const close = (restoreFocus = false) => {
    if (!active) return;
    const control = active; active = null;
    if (control.menu.hidePopover && control.menu.matches(':popover-open')) control.menu.hidePopover();
    control.menu.hidden = true;
    control.trigger.setAttribute('aria-expanded', 'false');
    control.trigger.removeAttribute('aria-activedescendant');
    search = ''; clearTimeout(searchTimer);
    if (restoreFocus && control.trigger.isConnected) control.trigger.focus({preventScroll:true});
  };
  const position = control => {
    const rect = control.trigger.getBoundingClientRect(), viewport = window.visualViewport;
    const leftEdge = viewport?.offsetLeft || 0, topEdge = viewport?.offsetTop || 0;
    const width = viewport?.width || innerWidth, height = viewport?.height || innerHeight;
    const menuWidth = Math.min(Math.max(rect.width, 190), width - 24);
    const below = topEdge + height - rect.bottom - 16, above = rect.top - topEdge - 16;
    const up = below < Math.min(control.menu.scrollHeight, 260) && above > below;
    control.menu.style.width = menuWidth + 'px';
    control.menu.style.maxHeight = Math.max(60, Math.min(300, up ? above : below)) + 'px';
    control.menu.style.left = Math.max(leftEdge + 12, Math.min(rect.left, leftEdge + width - menuWidth - 12)) + 'px';
    control.menu.style.top = (up ? rect.top - control.menu.getBoundingClientRect().height - 6 : rect.bottom + 6) + 'px';
  };
  const highlight = (control, index) => {
    const options = [...control.menu.children];
    if (!options.length) return;
    control.index = (index + options.length) % options.length;
    options.forEach((option, i) => option.classList.toggle('is-active', i === control.index));
    const option = options[control.index];
    control.trigger.setAttribute('aria-activedescendant', option.id);
    // Scroll only the option list, never the surrounding page or dialog.
    const top = option.offsetTop, bottom = top + option.offsetHeight;
    if (top < control.menu.scrollTop) control.menu.scrollTop = top;
    else if (bottom > control.menu.scrollTop + control.menu.clientHeight) control.menu.scrollTop = bottom - control.menu.clientHeight;
  };
  const choose = (control, index) => {
    const option = control.options[index];
    if (!option || control.select.disabled) return;
    const changed = control.select.value !== option.value;
    control.select.value = option.value;
    sync(control); close(true);
    if (changed) {
      control.select.dispatchEvent(new Event('input', {bubbles:true}));
      control.select.dispatchEvent(new Event('change', {bubbles:true}));
    }
  };
  const open = control => {
    if (control.select.disabled) return;
    close(); sync(control);
    control.options = available(control);
    if (!control.options.length) return;
    control.menu.replaceChildren(...control.options.map((option, index) => {
      const row = document.createElement('div');
      row.id = control.menu.id + '-' + index;
      row.className = 'glass-option'; row.role = 'option'; row.dataset.value = option.value;
      row.setAttribute('aria-selected', String(option.selected));
      const label = document.createElement('span'); label.textContent = option.textContent;
      const check = document.createElement('span'); check.className = 'glass-check'; check.textContent = '✓'; check.setAttribute('aria-hidden','true');
      row.append(label, check);
      row.addEventListener('pointermove', () => highlight(control, index));
      row.addEventListener('pointerdown', event => event.preventDefault());
      row.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); choose(control, index); });
      return row;
    }));
    active = control; control.menu.hidden = false;
    control.trigger.setAttribute('aria-expanded', 'true');
    if (control.menu.showPopover) control.menu.showPopover();
    position(control);
    highlight(control, Math.max(0, control.options.findIndex(option => option.selected)));
    control.trigger.focus({preventScroll:true});
  };
  const enhance = select => {
    if (select.multiple || select.size > 1) return;
    if (controls.has(select)) { sync(controls.get(select)); return; }
    const id = select.id || (select.id = 'select-' + ++serial);
    const name = select.getAttribute('aria-label') || [...(select.labels || [])].map(label => {
      const clone = label.cloneNode(true); clone.querySelectorAll('select').forEach(node => node.remove()); return clone.textContent.trim();
    }).join(' ') || 'Choose an option';
    const wrapper = document.createElement('span'); wrapper.className = 'glass-select';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.id = id + '-control'; trigger.className = 'glass-select-trigger';
    trigger.setAttribute('role','combobox'); trigger.setAttribute('aria-haspopup','listbox'); trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label', name); trigger.setAttribute('aria-controls', id + '-options');
    if (select.hasAttribute('aria-labelledby')) trigger.setAttribute('aria-labelledby', select.getAttribute('aria-labelledby'));
    const value = document.createElement('span'); value.className = 'glass-select-value';
    // The chevron occupies a separate flex slot, with 16px of padding after it.
    trigger.innerHTML = '<svg class="glass-chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 6 3.5 3.5L11.5 6"/></svg>';
    trigger.prepend(value);
    const menu = document.createElement('div'); menu.id = id + '-options'; menu.className = 'glass-menu'; menu.role = 'listbox'; menu.hidden = true;
    menu.setAttribute('aria-label',name); menu.setAttribute('popover','manual');
    const control = {select, trigger, value, menu, index:0, options:[]}; controls.set(select, control);
    [...(select.labels || [])].forEach(label => { if (label.htmlFor === id) label.htmlFor = trigger.id; });
    select.before(wrapper); wrapper.append(select, trigger, menu);
    select.hidden = true; select.tabIndex = -1; select.setAttribute('aria-hidden','true');
    trigger.addEventListener('click', event => { event.preventDefault(); active === control ? close() : open(control); });
    trigger.addEventListener('keydown', event => {
      const expanded = active === control;
      if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
        event.preventDefault(); if (!expanded) open(control);
        const count = control.options.length;
        highlight(control, event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : expanded ? control.index + (event.key === 'ArrowDown' ? 1 : -1) : control.index);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); expanded ? choose(control, control.index) : open(control);
      } else if (event.key === 'Escape' && expanded) {
        event.preventDefault(); event.stopPropagation(); close(true);
      } else if (event.key === 'Tab') close();
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault(); if (!expanded) open(control);
        clearTimeout(searchTimer); search += event.key.toLowerCase();
        const index = control.options.findIndex(option => option.textContent.trim().toLowerCase().startsWith(search));
        if (index >= 0) highlight(control, index);
        searchTimer = setTimeout(() => {search = '';}, 700);
      }
    });
    select.addEventListener('change', () => sync(control));
    select.addEventListener('invalid', event => { event.preventDefault(); trigger.focus(); });
    sync(control);
  };
  const refresh = (root = document) => {
    if (root.matches?.('select')) enhance(root);
    root.querySelectorAll('select').forEach(enhance);
  };
  window.dxSelects = {refresh, close};
  refresh();
  new MutationObserver(records => {
    if (active && (!active.trigger.isConnected || !active.trigger.getClientRects().length)) close();
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target.matches('select,option,optgroup')) {
          const select = record.target.closest('select'); if (select) enhance(select);
        }
      } else for (const node of record.addedNodes) if (node.nodeType === 1) refresh(node);
    }
  }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['disabled','selected','hidden']});
  document.addEventListener('pointerdown', event => { if (active && !active.trigger.contains(event.target) && !active.menu.contains(event.target)) close(); });
  document.addEventListener('focusin', event => { if (active && event.target !== active.trigger && !active.menu.contains(event.target)) close(); });
  document.addEventListener('scroll', event => {
    if (!active || active.menu.contains(event.target)) return;
    const rect = active.trigger.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) close(); else position(active);
  }, true);
  document.addEventListener('close', () => close(), true);
  addEventListener('resize', () => close());
  addEventListener('hashchange', () => close());
  window.visualViewport?.addEventListener('resize', () => close());
})();
