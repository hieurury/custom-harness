(() => {
  'use strict';

  if (window.__hxProjectBulkDeleteCleanup) {
    try { window.__hxProjectBulkDeleteCleanup(); } catch { /* ignore */ }
  }

  const SELECTORS = {
    projectHeader: '[data-testid="project-header"], [data-project-card="true"]',
    sidebarScroll: '[data-testid="conversation-list-sidebar"], [data-sidebar-scroll-container="true"]',
    optionsBtn: 'button[aria-label="Project options"], button[aria-label="Workspace options"], [aria-label="Project options"], [aria-label="Workspace options"], button[aria-haspopup="menu"]',
    deleteMenuItem: '[data-testid="group-header-delete-item"], [role="menuitem"]',
    settingsDeleteBtn: 'button[data-testid="delete-project-button"]',
    sidecarOverlay: '[data-testid="sidecar-workspace-overlay"]',
    menu: '[role="menu"]',
    dialog: '[role="dialog"], [role="alertdialog"]',
  };

  const DELETE_PROJECT_LABEL_RE = /^(?:(?:delete|remove)\s+(?:project|workspace)|(?:xóa|xoá)\s+(?:dự\s+án|workspace))$/i;
  const GROUP_LABEL_RE = /\b(?:group|nhóm)\b/i;
  const EXCLUDED_IDS = new Set(['standalone', 'all', 'pinned', 'main-section-header']);
  const HARNESS_CONTAINERS = '#hx-delproj-root, #hx-root, #hx-ob-root';

  const ICONS = {
    single: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M3 4h10M6 4V2.5h4V4M4.5 4l.6 9.5h5.8L11.5 4"/></svg>',
    multi: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><rect x="2" y="2.5" width="4.5" height="4.5"/><path d="M3.2 4.8l1 1 1.6-2"/><rect x="2" y="9.5" width="4.5" height="4.5"/><path d="M8.5 4.8H14M8.5 11.8H14"/></svg>',
    close: '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><rect x="3" y="3" width="2" height="2"/><rect x="5" y="5" width="2" height="2"/><rect x="7" y="7" width="2" height="2"/><rect x="9" y="9" width="2" height="2"/><rect x="11" y="11" width="2" height="2"/><rect x="11" y="3" width="2" height="2"/><rect x="9" y="5" width="2" height="2"/><rect x="5" y="9" width="2" height="2"/><rect x="3" y="11" width="2" height="2"/></svg>',
    search: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2L13.5 13.5"/></svg>',
    alert: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><path d="M8 2L14 13.5H2L8 2z"/><path d="M8 6.5v3.2M8 11.5h.01"/></svg>',
  };

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'checked' || k === 'disabled' || k === 'value') el[k] = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }

  function normalizeText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function cssEscape(value) {
    const s = String(value || '');
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(s);
    return s.replace(/["\\#.:[\]]/g, '\\$&');
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  function isInsideHarness(el) {
    return Boolean(el && el.closest && el.closest(HARNESS_CONTAINERS));
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isValidProjectId(id) {
    if (!id) return false;
    if (EXCLUDED_IDS.has(id)) return false;
    if (id.startsWith('convgroup:')) return false;
    return true;
  }

  function getHeaderWrapper(headerEl) {
    if (!headerEl) return null;
    const parent = headerEl.parentElement;
    return (
      (parent && parent.closest('.group\\/header')) ||
      headerEl.closest('[data-sidebar-section-drop-id]') ||
      (parent && parent.parentElement) ||
      parent
    );
  }

  function extractProjectContextFromHeader(headerEl) {
    if (!headerEl) return null;
    const dropHost = headerEl.closest('[data-sidebar-section-drop-id]');
    const rawId = dropHost ? dropHost.getAttribute('data-sidebar-section-drop-id') || '' : '';
    const id = isValidProjectId(rawId) ? rawId : '';
    const label = normalizeText(
      headerEl.getAttribute('data-project-label') ||
      headerEl.querySelector('.truncate')?.textContent ||
      headerEl.textContent
    );
    if (!id && !label) return null;
    const icon = headerEl.getAttribute('data-project-icon') || 'folder';
    const wrapper = getHeaderWrapper(headerEl);
    const isManagedSidecar = Boolean(wrapper && wrapper.querySelector(SELECTORS.sidecarOverlay));
    const hasOptionsBtn = Boolean(wrapper && wrapper.querySelector(SELECTORS.optionsBtn));
    return {
      id,
      label,
      icon,
      isArchived: icon === 'archived',
      isManagedSidecar,
      hasOptionsBtn,
      ts: Date.now(),
    };
  }

  function extractProjectLabelFromSettingsBtn(btnEl) {
    let cur = btnEl ? btnEl.parentElement : null;
    for (let i = 0; i < 5 && cur; i += 1) {
      const text = normalizeText(cur.textContent);
      if (/permanently delete/i.test(text)) {
        const strong = cur.querySelector('strong');
        if (strong) {
          const name = normalizeText(strong.textContent);
          if (name) return name;
        }
        break;
      }
      cur = cur.parentElement;
    }
    return '';
  }

  function isDeleteProjectTrigger(target) {
    if (!target || target.nodeType !== 1 || isInsideHarness(target)) return null;
    const settingsBtn = target.closest(SELECTORS.settingsDeleteBtn);
    if (settingsBtn && !isInsideHarness(settingsBtn)) {
      if (settingsBtn.disabled || settingsBtn.getAttribute('aria-disabled') === 'true') return null;
      return { el: settingsBtn, kind: 'button' };
    }
    const menuItem = target.closest(SELECTORS.deleteMenuItem);
    if (!menuItem || isInsideHarness(menuItem)) return null;
    if (menuItem.disabled || menuItem.getAttribute('aria-disabled') === 'true') return null;
    const label = normalizeText(menuItem.textContent);
    if (!label || GROUP_LABEL_RE.test(label)) return null;
    if (!DELETE_PROJECT_LABEL_RE.test(label)) return null;
    return { el: menuItem, kind: 'menuitem' };
  }

  /* ---------------------------------------------------------------- state */
  const root = h('div', { id: 'hx-delproj-root', class: 'hx-delproj-root' });
  document.body.appendChild(root);

  let disposed = false;
  let lastProjectContext = null;
  let activeTriggerEl = null;
  let activeTriggerKind = null;
  let activeProjectCtx = null;
  let bypassTriggerEl = null;
  let submenuEl = null;
  let submenuOpenTimer = null;
  let submenuCloseTimer = null;
  let isPointerDownInSubmenu = false;
  let modalEl = null;
  let modalState = null; // { step, projects, selectedIds, search, results, running, cancelRequested, totalTarget, completedCount, currentCtx }
  let isExecutingBulkDelete = false;
  let markRaf = null;
  let mo = null;

  function clearSubmenuTimers() {
    if (submenuOpenTimer) { clearTimeout(submenuOpenTimer); submenuOpenTimer = null; }
    if (submenuCloseTimer) { clearTimeout(submenuCloseTimer); submenuCloseTimer = null; }
  }

  function closeSubmenu(opts = {}) {
    clearSubmenuTimers();
    if (submenuEl) {
      try { submenuEl.remove(); } catch { /* ignore */ }
      submenuEl = null;
    }
    isPointerDownInSubmenu = false;
    if (opts.restoreFocus && activeTriggerEl && activeTriggerEl.isConnected) {
      try { activeTriggerEl.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    activeTriggerEl = null;
    activeTriggerKind = null;
    activeProjectCtx = null;
  }

  function closeStrayMenus() {
    const menus = Array.from(document.querySelectorAll(SELECTORS.menu)).filter((m) => !isInsideHarness(m) && isElementVisible(m));
    for (const m of menus) {
      try {
        m.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      } catch { /* ignore */ }
    }
    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    } catch { /* ignore */ }
  }

  function positionSubmenu(menu, anchorEl, kind) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;
    const gap = 4;
    const a = anchorEl.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const mw = mr.width || 240;
    const mh = mr.height || 104;

    let left;
    let top;
    if (kind === 'menuitem') {
      left = a.right + gap;
      if (left + mw > vw - margin && a.left - gap - mw >= margin) {
        left = a.left - gap - mw;
      }
      top = a.top - 4;
    } else {
      left = a.right - mw;
      if (left < margin) left = a.left;
      top = a.bottom + gap;
      if (top + mh > vh - margin && a.top - gap - mh >= margin) {
        top = a.top - gap - mh;
      }
    }

    left = Math.max(margin, Math.min(left, vw - mw - margin));
    top = Math.max(margin, Math.min(top, vh - mh - margin));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  function resolveTriggerContext(triggerEl, kind) {
    if (kind === 'button') {
      const label = extractProjectLabelFromSettingsBtn(triggerEl);
      if (label) return { id: '', label, icon: 'folder', ts: Date.now() };
      return lastProjectContext ? { ...lastProjectContext } : null;
    }
    if (lastProjectContext && Date.now() - lastProjectContext.ts < 60000) {
      return { ...lastProjectContext };
    }
    return null;
  }

  function openSubmenu(triggerEl, kind, opts = {}) {
    if (disposed || isExecutingBulkDelete || modalEl) return;
    if (!triggerEl || !triggerEl.isConnected) return;
    clearSubmenuTimers();

    const ctx = resolveTriggerContext(triggerEl, kind);
    if (submenuEl && activeTriggerEl === triggerEl) {
      if (opts.focusFirst) {
        submenuEl.querySelector('.hx-delproj-subitem')?.focus();
      }
      return;
    }

    closeSubmenu();
    activeTriggerEl = triggerEl;
    activeTriggerKind = kind;
    activeProjectCtx = ctx;

    const currentDesc = ctx && ctx.label
      ? `Xóa "${ctx.label}"`
      : 'Xóa dự án đang mở menu này';

    const btnSingle = h('button', {
      type: 'button',
      class: 'hx-delproj-subitem is-danger',
      role: 'menuitem',
      'data-hx-action': 'current',
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleChooseCurrentProject();
      },
    },
    h('span', { class: 'hx-delproj-subitem-icon', html: ICONS.single }),
    h('span', { class: 'hx-delproj-subitem-text' },
      h('span', { class: 'hx-delproj-subitem-title' }, 'Dự án hiện tại'),
      h('span', { class: 'hx-delproj-subitem-desc' }, currentDesc)
    ));

    const btnMulti = h('button', {
      type: 'button',
      class: 'hx-delproj-subitem',
      role: 'menuitem',
      'data-hx-action': 'multi',
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleChooseMultipleProjects();
      },
    },
    h('span', { class: 'hx-delproj-subitem-icon', html: ICONS.multi }),
    h('span', { class: 'hx-delproj-subitem-text' },
      h('span', { class: 'hx-delproj-subitem-title' }, 'Nhiều dự án'),
      h('span', { class: 'hx-delproj-subitem-desc' }, 'Chọn nhiều dự án để xóa hàng loạt')
    ));

    const menu = h('div', {
      class: 'hx-delproj-submenu',
      role: 'menu',
      'aria-label': 'Tùy chọn xóa dự án',
    }, btnSingle, btnMulti);

    // Keep Base UI's underlying menu open while interacting inside our submenu
    menu.addEventListener('pointerdown', (e) => {
      isPointerDownInSubmenu = true;
      e.stopPropagation();
    }, true);
    menu.addEventListener('mousedown', (e) => {
      isPointerDownInSubmenu = true;
      e.stopPropagation();
    }, false);
    menu.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      setTimeout(() => { isPointerDownInSubmenu = false; }, 120);
    }, false);
    menu.addEventListener('mouseup', (e) => {
      e.stopPropagation();
    }, false);
    menu.addEventListener('click', (e) => {
      e.stopPropagation();
      isPointerDownInSubmenu = false;
    }, false);
    menu.addEventListener('pointerenter', () => {
      if (submenuCloseTimer) { clearTimeout(submenuCloseTimer); submenuCloseTimer = null; }
    });
    menu.addEventListener('keydown', (e) => {
      const items = [btnSingle, btnMulti];
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        items[(idx + 1 + items.length) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === 'Escape' || e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        closeSubmenu({ restoreFocus: true });
      }
    });

    submenuEl = menu;
    root.appendChild(menu);
    positionSubmenu(menu, triggerEl, kind);

    if (opts.focusFirst) {
      btnSingle.focus();
    }
  }

  async function handleChooseCurrentProject() {
    const triggerEl = activeTriggerEl;
    const ctx = activeProjectCtx ? { ...activeProjectCtx } : null;
    closeSubmenu();

    if (triggerEl && triggerEl.isConnected) {
      bypassTriggerEl = triggerEl;
      try {
        triggerEl.click();
      } finally {
        bypassTriggerEl = null;
      }
      return;
    }

    if (ctx) {
      await openMenuAndClickDeleteForContext(ctx);
    }
  }

  async function handleChooseMultipleProjects() {
    const ctx = activeProjectCtx ? { ...activeProjectCtx } : null;
    closeSubmenu();
    closeStrayMenus();
    await nextFrame();
    await openBulkDeleteModal(ctx);
  }

  /* --------------------------------------------------- project discovery */
  function getSidebarScrollContainer() {
    const explicit = document.querySelector(SELECTORS.sidebarScroll);
    if (explicit) return explicit;
    const firstHeader = document.querySelector(SELECTORS.projectHeader);
    let cur = firstHeader ? firstHeader.parentElement : null;
    while (cur && cur !== document.body) {
      const style = window.getComputedStyle(cur);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && cur.scrollHeight >= cur.clientHeight) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function collectDomProjectHeaders() {
    const map = new Map();
    const headers = document.querySelectorAll(SELECTORS.projectHeader);
    for (const headerEl of headers) {
      if (isInsideHarness(headerEl)) continue;
      const info = extractProjectContextFromHeader(headerEl);
      if (!info) continue;
      const key = info.id || `label:${info.label}`;
      if (!map.has(key)) map.set(key, info);
    }
    return map;
  }

  function extractProjectsFromReactFiber() {
    const sidebar = document.querySelector(SELECTORS.sidebarScroll);
    if (!sidebar) return [];
    const fiberKey = Object.keys(sidebar).find(
      (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
    );
    if (!fiberKey) return [];

    let fiber = sidebar[fiberKey];
    for (let depth = 0; depth < 14 && fiber; depth += 1) {
      const props = fiber.memoizedProps;
      if (props && Array.isArray(props.items) && props.items.some((it) => it && it.type === 'header')) {
        const groupBy = props.subtitleContext && props.subtitleContext.groupBy;
        if (groupBy && groupBy !== 'project' && groupBy !== 'repo') {
          return [];
        }
        const results = [];
        const seen = new Set();
        for (const item of props.items) {
          if (!item || item.type !== 'header') continue;
          const rawId = String(item.id || '');
          const id = rawId.startsWith('header-') ? rawId.slice(7) : rawId;
          if (!isValidProjectId(id) || seen.has(id)) continue;
          seen.add(id);
          const label = normalizeText(typeof item.label === 'string' ? item.label : id);
          results.push({
            id,
            label: label || id,
            conversationCount: typeof item.count === 'number' ? item.count : null,
            icon: 'folder',
            isArchived: false,
            isManagedSidecar: false,
            hasOptionsBtn: null,
          });
        }
        return results;
      }
      fiber = fiber.return;
    }
    return [];
  }

  async function discoverProjects(currentCtx) {
    const domMap = collectDomProjectHeaders();
    const domByLabel = new Map();
    for (const info of domMap.values()) {
      if (info.label && !domByLabel.has(info.label)) domByLabel.set(info.label, info);
    }

    let list = extractProjectsFromReactFiber();
    if (list.length > 0) {
      for (const proj of list) {
        const domInfo = domMap.get(proj.id) || domByLabel.get(proj.label);
        if (domInfo) {
          proj.icon = domInfo.icon;
          proj.isArchived = domInfo.isArchived;
          proj.isManagedSidecar = domInfo.isManagedSidecar;
          proj.hasOptionsBtn = domInfo.hasOptionsBtn;
          if (!proj.label && domInfo.label) proj.label = domInfo.label;
        }
      }
    } else {
      // Pure-DOM fallback: scan visible headers and scroll virtualized container if scrollable
      const collected = new Map(domMap);
      const scroller = getSidebarScrollContainer();
      if (scroller && scroller.scrollHeight > scroller.clientHeight + 20) {
        const origScrollTop = scroller.scrollTop;
        const step = Math.max(120, Math.floor(scroller.clientHeight * 0.75));
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        try {
          let steps = 0;
          for (let y = 0; y <= maxScroll && steps < 60; y += step, steps += 1) {
            scroller.scrollTop = y;
            await nextFrame();
            for (const [k, v] of collectDomProjectHeaders().entries()) {
              if (!collected.has(k)) collected.set(k, v);
            }
          }
          scroller.scrollTop = maxScroll;
          await nextFrame();
          for (const [k, v] of collectDomProjectHeaders().entries()) {
            if (!collected.has(k)) collected.set(k, v);
          }
        } finally {
          scroller.scrollTop = origScrollTop;
          await nextFrame();
        }
      }
      list = Array.from(collected.values()).map((info) => ({
        id: info.id,
        label: info.label || info.id,
        conversationCount: null,
        icon: info.icon || 'folder',
        isArchived: Boolean(info.isArchived),
        isManagedSidecar: Boolean(info.isManagedSidecar),
        hasOptionsBtn: info.hasOptionsBtn,
      }));
    }

    return list.map((p, idx) => {
      const key = p.id || `label:${p.label || idx}`;
      const isCurrent = Boolean(
        currentCtx && (
          (currentCtx.id && p.id && p.id === currentCtx.id) ||
          (!currentCtx.id && currentCtx.label && normalizeText(p.label) === normalizeText(currentCtx.label))
        )
      );
      const cannotDeleteReason = p.isManagedSidecar
        ? 'Quản lý bởi tiện ích/tự động hóa'
        : (p.hasOptionsBtn === false ? 'Không có tùy chọn xóa' : '');
      return {
        ...p,
        key,
        isCurrent,
        canDelete: !cannotDeleteReason,
        cannotDeleteReason,
      };
    });
  }

  /* --------------------------------------------------- native UI helpers */
  function findProjectHeaderEl(proj) {
    if (proj.id) {
      const dropHost = document.querySelector(`[data-sidebar-section-drop-id="${cssEscape(proj.id)}"]`);
      if (dropHost && !isInsideHarness(dropHost)) {
        const header = dropHost.querySelector(SELECTORS.projectHeader);
        if (header) return header;
      }
    }
    if (proj.label) {
      const targetLabel = normalizeText(proj.label);
      const headers = document.querySelectorAll(SELECTORS.projectHeader);
      for (const header of headers) {
        if (isInsideHarness(header)) continue;
        const dropHost = header.closest('[data-sidebar-section-drop-id]');
        const dropId = dropHost ? dropHost.getAttribute('data-sidebar-section-drop-id') || '' : '';
        if (dropId && !isValidProjectId(dropId)) continue;
        const info = extractProjectContextFromHeader(header);
        if (info && info.label === targetLabel) {
          if (proj.id && info.id && info.id !== proj.id) continue;
          return header;
        }
      }
    }
    return null;
  }

  async function locateProjectHeader(proj) {
    const direct = findProjectHeaderEl(proj);
    if (direct) return direct;

    const scroller = getSidebarScrollContainer();
    if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 20) return null;

    const step = Math.max(120, Math.floor(scroller.clientHeight * 0.75));
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    let steps = 0;
    for (let y = 0; y <= maxScroll && steps < 60; y += step, steps += 1) {
      scroller.scrollTop = y;
      await nextFrame();
      await sleep(20);
      const found = findProjectHeaderEl(proj);
      if (found) return found;
    }
    scroller.scrollTop = maxScroll;
    await nextFrame();
    await sleep(20);
    return findProjectHeaderEl(proj);
  }

  function getVisibleNativeMenus() {
    return Array.from(document.querySelectorAll(SELECTORS.menu)).filter(
      (m) => !isInsideHarness(m) && isElementVisible(m)
    );
  }

  function findDeleteMenuItemInNativeMenus() {
    for (const menu of getVisibleNativeMenus()) {
      const items = menu.querySelectorAll(SELECTORS.deleteMenuItem);
      for (const item of items) {
        const match = isDeleteProjectTrigger(item);
        if (match && match.kind === 'menuitem') return match.el;
      }
    }
    return null;
  }

  function findNativeDeleteDialog() {
    const dialogs = document.querySelectorAll(SELECTORS.dialog);
    for (const d of dialogs) {
      if (isInsideHarness(d) || !isElementVisible(d)) continue;
      const text = normalizeText(d.textContent);
      if (/are you sure you want to delete/i.test(text) || /^delete\s+(?:project|workspace)\b/i.test(text)) {
        const hasDeleteBtn = Boolean(findDialogDeleteButton(d));
        if (hasDeleteBtn) return d;
      }
    }
    return null;
  }

  function findDialogDeleteButton(dialog) {
    const btns = Array.from(dialog.querySelectorAll('button'));
    const auto = btns.find(
      (b) => b.getAttribute('data-autofocus') === 'true' && /^delete$/i.test(normalizeText(b.textContent))
    );
    if (auto) return auto;
    return btns.find((b) => /^(?:delete|xóa|xoá)$/i.test(normalizeText(b.textContent))) || null;
  }

  function findDialogCancelButton(dialog) {
    const btns = Array.from(dialog.querySelectorAll('button'));
    return btns.find((b) => /^(?:cancel|hủy|huỷ|close)$/i.test(normalizeText(b.textContent))) || null;
  }

  function findDeleteErrorToast(projLabel) {
    const direct = document.querySelector('[tag="delete-project-error"], [data-tag="delete-project-error"]');
    if (direct && isElementVisible(direct)) {
      return normalizeText(direct.textContent) || 'Xóa dự án thất bại';
    }
    const candidates = document.querySelectorAll('[role="status"], [data-sonner-toast], [data-toast]');
    for (const el of candidates) {
      if (isInsideHarness(el) || !isElementVisible(el)) continue;
      const text = normalizeText(el.textContent);
      if (/failed to delete\s+(?:project|workspace)/i.test(text)) {
        if (!projLabel || text.toLowerCase().includes(projLabel.toLowerCase()) || !/\bfor\b/i.test(text)) {
          return text;
        }
      }
    }
    return '';
  }

  async function waitFor(predicate, timeoutMs, intervalMs = 40) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (disposed) return null;
      const res = predicate();
      if (res) return res;
      await sleep(intervalMs);
    }
    return predicate() || null;
  }

  function dispatchOpenMenuPointerSequence(btn) {
    const rect = btn.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2);
    const y = Math.round(rect.top + rect.height / 2);
    const base = { bubbles: true, cancelable: true, button: 0, buttons: 1, clientX: x, clientY: y, view: window };
    try {
      if (typeof PointerEvent === 'function') {
        btn.dispatchEvent(new PointerEvent('pointerdown', { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
      }
    } catch { /* ignore */ }
    btn.dispatchEvent(new MouseEvent('mousedown', base));
    try {
      if (typeof PointerEvent === 'function') {
        btn.dispatchEvent(new PointerEvent('pointerup', { ...base, buttons: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
      }
    } catch { /* ignore */ }
    btn.dispatchEvent(new MouseEvent('mouseup', { ...base, buttons: 0 }));
  }

  async function openProjectOptionsMenu(headerEl) {
    const wrapper = getHeaderWrapper(headerEl);
    const optionsBtn = wrapper ? wrapper.querySelector(SELECTORS.optionsBtn) : null;

    if (optionsBtn) {
      dispatchOpenMenuPointerSequence(optionsBtn);
      let opened = await waitFor(() => getVisibleNativeMenus().length > 0, 180, 30);
      if (opened) return true;

      optionsBtn.click();
      opened = await waitFor(() => getVisibleNativeMenus().length > 0, 220, 30);
      if (opened) return true;
    }

    // Fallback: context menu on the project header
    const rect = headerEl.getBoundingClientRect();
    headerEl.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      button: 2,
      clientX: Math.round(rect.left + Math.min(40, rect.width / 2)),
      clientY: Math.round(rect.top + rect.height / 2),
      view: window,
    }));
    const ctxOpened = await waitFor(() => getVisibleNativeMenus().length > 0, 300, 30);
    return Boolean(ctxOpened);
  }

  async function openMenuAndClickDeleteForContext(ctx) {
    const headerEl = await locateProjectHeader(ctx);
    if (!headerEl) return false;
    try { headerEl.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch { /* ignore */ }
    await nextFrame();
    closeStrayMenus();
    await nextFrame();

    const opened = await openProjectOptionsMenu(headerEl);
    if (!opened) return false;

    const deleteItem = await waitFor(() => findDeleteMenuItemInNativeMenus(), 1200, 40);
    if (!deleteItem) {
      closeStrayMenus();
      return false;
    }
    bypassTriggerEl = deleteItem;
    try {
      deleteItem.click();
    } finally {
      bypassTriggerEl = null;
    }
    return true;
  }

  function isProjectStillInSidebar(proj) {
    if (findProjectHeaderEl(proj)) return true;
    if (proj.id) {
      const fiberList = extractProjectsFromReactFiber();
      if (fiberList.length > 0 && fiberList.some((p) => p.id === proj.id)) return true;
    }
    return false;
  }

  async function deleteSingleProjectViaNativeUi(proj) {
    const headerEl = await locateProjectHeader(proj);
    if (!headerEl) {
      return { status: 'skipped', reason: 'Không tìm thấy dự án trên thanh bên' };
    }

    try { headerEl.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch { /* ignore */ }
    await nextFrame();
    closeStrayMenus();
    await sleep(40);

    const menuOpened = await openProjectOptionsMenu(headerEl);
    if (!menuOpened) {
      return { status: 'failed', reason: 'Không mở được menu tùy chọn dự án' };
    }

    // Wait for delete item; exit early if menu has settled with other items and no delete option
    let deleteItem = null;
    const itemDeadline = Date.now() + 1200;
    let firstPopulatedAt = 0;
    while (Date.now() < itemDeadline) {
      if (disposed) return { status: 'failed', reason: 'Đã hủy' };
      deleteItem = findDeleteMenuItemInNativeMenus();
      if (deleteItem) break;
      const menus = getVisibleNativeMenus();
      if (menus.some((m) => m.querySelectorAll('[role="menuitem"]').length > 0)) {
        if (!firstPopulatedAt) firstPopulatedAt = Date.now();
        if (Date.now() - firstPopulatedAt >= 250) break;
      }
      await sleep(40);
    }

    if (!deleteItem) {
      closeStrayMenus();
      await sleep(60);
      return { status: 'skipped', reason: 'Dự án không hỗ trợ xóa' };
    }

    bypassTriggerEl = deleteItem;
    try {
      deleteItem.click();
    } finally {
      bypassTriggerEl = null;
    }

    const dialog = await waitFor(() => findNativeDeleteDialog(), 2000, 40);
    if (!dialog) {
      closeStrayMenus();
      return { status: 'failed', reason: 'Không mở được hộp thoại xác nhận xóa' };
    }

    // Safety check: ensure native dialog target matches the intended project name
    const strongEl = dialog.querySelector('strong');
    const confirmName = strongEl ? normalizeText(strongEl.textContent) : '';
    const expectedName = normalizeText(proj.label);
    if (confirmName && expectedName && confirmName !== expectedName) {
      const cancelBtn = findDialogCancelButton(dialog);
      if (cancelBtn) cancelBtn.click();
      else dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await waitFor(() => !findNativeDeleteDialog(), 800, 40);
      return { status: 'failed', reason: `Tên dự án xác nhận không khớp ("${confirmName}")` };
    }

    const confirmBtn = findDialogDeleteButton(dialog);
    if (!confirmBtn) {
      const cancelBtn = findDialogCancelButton(dialog);
      if (cancelBtn) cancelBtn.click();
      return { status: 'failed', reason: 'Không tìm thấy nút Delete trong hộp thoại gốc' };
    }

    confirmBtn.click();

    const completed = await waitFor(() => {
      const dialogClosed = !dialog.isConnected || !findNativeDeleteDialog();
      const errToast = findDeleteErrorToast(proj.label);
      if (errToast) return { ok: false, errToast };
      const gone = !isProjectStillInSidebar(proj);
      if (dialogClosed && gone) return { ok: true };
      return null;
    }, 4500, 50);

    await sleep(200);

    if (completed && completed.ok) {
      return { status: 'deleted', reason: '' };
    }
    if (completed && !completed.ok) {
      return { status: 'failed', reason: completed.errToast };
    }

    const lateErr = findDeleteErrorToast(proj.label);
    const stillOpen = findNativeDeleteDialog();
    if (stillOpen) {
      const cancelBtn = findDialogCancelButton(stillOpen);
      if (cancelBtn) cancelBtn.click();
    }
    if (!isProjectStillInSidebar(proj) && !lateErr) {
      return { status: 'deleted', reason: '' };
    }
    return { status: 'failed', reason: lateErr || 'Dự án vẫn còn trên thanh bên sau khi xóa' };
  }

  /* --------------------------------------------------- bulk delete modal */
  function closeBulkModal() {
    if (isExecutingBulkDelete) return;
    if (modalEl) {
      try { modalEl.remove(); } catch { /* ignore */ }
      modalEl = null;
    }
    modalState = null;
    document.body.classList.remove('hx-bulk-deleting');
  }

  async function openBulkDeleteModal(currentCtx) {
    if (disposed || isExecutingBulkDelete) return;
    closeSubmenu();
    const projects = await discoverProjects(currentCtx);
    modalState = {
      step: 'select',
      projects,
      selectedIds: new Set(),
      search: '',
      results: [],
      running: false,
      cancelRequested: false,
      totalTarget: 0,
      completedCount: 0,
      currentCtx,
    };
    renderModal();
  }

  function getFilteredProjects() {
    if (!modalState) return [];
    const q = normalizeText(modalState.search).toLowerCase();
    if (!q) return modalState.projects;
    return modalState.projects.filter((p) => p.label.toLowerCase().includes(q) || (p.id && p.id.toLowerCase().includes(q)));
  }

  function getSelectedProjects() {
    if (!modalState) return [];
    return modalState.projects.filter((p) => p.canDelete && modalState.selectedIds.has(p.key));
  }

  function renderModal() {
    if (modalEl) {
      try { modalEl.remove(); } catch { /* ignore */ }
      modalEl = null;
    }
    if (!modalState) return;

    const backdrop = h('div', {
      class: 'hx-delproj-backdrop',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'Xóa nhiều dự án',
      onmousedown: (e) => {
        if (e.target === backdrop && !isExecutingBulkDelete) closeBulkModal();
      },
    });

    const panel = h('div', { class: 'hx-delproj-modal' });

    if (modalState.step === 'select') renderSelectStep(panel);
    else if (modalState.step === 'confirm') renderConfirmStep(panel);
    else if (modalState.step === 'running') renderRunningStep(panel);
    else renderDoneStep(panel);

    backdrop.appendChild(panel);
    modalEl = backdrop;
    root.appendChild(backdrop);
  }

  function renderSelectStep(panel) {
    const deletableTotal = modalState.projects.filter((p) => p.canDelete).length;

    const head = h('div', { class: 'hx-delproj-head' },
      h('div', { class: 'hx-delproj-title-wrap' },
        h('div', { class: 'hx-delproj-title' }, 'Xóa nhiều dự án'),
        h('span', { class: 'hx-delproj-pill' }, `${modalState.projects.length} dự án`)
      ),
      h('button', {
        type: 'button',
        class: 'hx-x',
        title: 'Đóng (Esc)',
        html: ICONS.close,
        onclick: () => closeBulkModal(),
      })
    );

    const searchInput = h('input', {
      type: 'text',
      class: 'hx-delproj-search-input',
      placeholder: 'Tìm dự án...',
      value: modalState.search,
      'aria-label': 'Tìm dự án',
    });

    const countEl = h('span', { class: 'hx-delproj-count' });
    const listWrap = h('div', { class: 'hx-delproj-list' });
    const deleteBtn = h('button', {
      type: 'button',
      class: 'hx-delproj-btn hx-delproj-btn-danger',
      onclick: () => {
        if (getSelectedProjects().length === 0) return;
        modalState.step = 'confirm';
        renderModal();
      },
    });

    const updateDynamic = () => {
      const filtered = getFilteredProjects();
      const selectedCount = getSelectedProjects().length;
      countEl.textContent = `Đã chọn: ${selectedCount} / ${deletableTotal}`;
      deleteBtn.disabled = selectedCount === 0;
      deleteBtn.textContent = selectedCount > 0 ? `Xóa (${selectedCount})` : 'Xóa (0)';

      listWrap.textContent = '';
      if (modalState.projects.length === 0) {
        listWrap.appendChild(h('div', { class: 'hx-delproj-empty' },
          h('div', { class: 'hx-delproj-empty-title' }, 'Không tìm thấy dự án nào trên thanh bên'),
          h('div', { class: 'hx-delproj-empty-desc' }, 'Hãy đảm bảo thanh bên đang mở và đang nhóm theo Dự án (Projects / Workspaces), sau đó bấm Quét lại.'),
          h('button', {
            type: 'button',
            class: 'hx-delproj-btn',
            onclick: async () => {
              modalState.projects = await discoverProjects(modalState.currentCtx);
              modalState.selectedIds.clear();
              renderModal();
            },
          }, 'Quét lại')
        ));
        return;
      }

      if (filtered.length === 0) {
        listWrap.appendChild(h('div', { class: 'hx-delproj-empty' },
          h('div', { class: 'hx-delproj-empty-title' }, 'Không có dự án khớp từ khóa')
        ));
        return;
      }

      for (const proj of filtered) {
        const isChecked = proj.canDelete && modalState.selectedIds.has(proj.key);
        const cb = h('input', {
          type: 'checkbox',
          class: 'hx-delproj-checkbox',
          checked: isChecked,
          disabled: !proj.canDelete,
          'data-project-key': proj.key,
          onchange: () => {
            if (!proj.canDelete) return;
            if (cb.checked) modalState.selectedIds.add(proj.key);
            else modalState.selectedIds.delete(proj.key);
            row.classList.toggle('is-selected', cb.checked);
            const nextCount = getSelectedProjects().length;
            countEl.textContent = `Đã chọn: ${nextCount} / ${deletableTotal}`;
            deleteBtn.disabled = nextCount === 0;
            deleteBtn.textContent = nextCount > 0 ? `Xóa (${nextCount})` : 'Xóa (0)';
          },
        });

        const badges = h('div', { class: 'hx-delproj-badges' },
          proj.isCurrent ? h('span', { class: 'hx-delproj-badge is-current' }, 'Hiện tại') : null,
          proj.isArchived ? h('span', { class: 'hx-delproj-badge is-archived' }, 'Lưu trữ') : null,
          !proj.canDelete ? h('span', { class: 'hx-delproj-badge is-disabled', title: proj.cannotDeleteReason }, 'Không thể xóa') : null,
          proj.conversationCount != null
            ? h('span', { class: 'hx-delproj-meta' }, `${proj.conversationCount} hội thoại`)
            : null
        );

        const row = h('label', {
          class: 'hx-delproj-row' + (isChecked ? ' is-selected' : '') + (!proj.canDelete ? ' is-disabled' : ''),
        },
        cb,
        h('span', { class: 'hx-delproj-row-name', title: proj.label }, proj.label),
        badges
        );
        listWrap.appendChild(row);
      }
    };

    searchInput.addEventListener('input', () => {
      modalState.search = searchInput.value;
      updateDynamic();
    });

    const toolbar = h('div', { class: 'hx-delproj-toolbar' },
      h('div', { class: 'hx-delproj-search-wrap' },
        h('span', { class: 'hx-delproj-search-icon', html: ICONS.search }),
        searchInput
      ),
      h('div', { class: 'hx-delproj-toolbar-actions' },
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn hx-delproj-btn-sm',
          onclick: () => {
            for (const p of getFilteredProjects()) {
              if (p.canDelete) modalState.selectedIds.add(p.key);
            }
            updateDynamic();
          },
        }, 'Chọn tất cả'),
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn hx-delproj-btn-sm',
          onclick: () => {
            modalState.selectedIds.clear();
            updateDynamic();
          },
        }, 'Bỏ chọn'),
        countEl
      )
    );

    const body = h('div', { class: 'hx-delproj-body' }, toolbar, listWrap);

    const foot = h('div', { class: 'hx-delproj-foot' },
      h('div', { class: 'hx-delproj-warn-inline' },
        'Hội thoại bên trong các dự án đã chọn cũng sẽ bị xóa vĩnh viễn.'
      ),
      h('div', { class: 'hx-delproj-foot-btns' },
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn',
          onclick: () => closeBulkModal(),
        }, 'Hủy'),
        deleteBtn
      )
    );

    panel.append(head, body, foot);
    updateDynamic();
    setTimeout(() => { try { searchInput.focus({ preventScroll: true }); } catch { /* ignore */ } }, 20);
  }

  function renderConfirmStep(panel) {
    const selected = getSelectedProjects();
    const head = h('div', { class: 'hx-delproj-head' },
      h('div', { class: 'hx-delproj-title-wrap' },
        h('span', { class: 'hx-delproj-head-alert', html: ICONS.alert }),
        h('div', { class: 'hx-delproj-title' }, `Xác nhận xóa ${selected.length} dự án?`)
      ),
      h('button', {
        type: 'button',
        class: 'hx-x',
        title: 'Đóng (Esc)',
        html: ICONS.close,
        onclick: () => closeBulkModal(),
      })
    );

    const body = h('div', { class: 'hx-delproj-body' },
      h('div', { class: 'hx-delproj-confirm-callout' },
        'Hành động này không thể hoàn tác. Toàn bộ dự án và các hội thoại bên trong sẽ bị xóa vĩnh viễn.'
      ),
      h('div', { class: 'hx-delproj-confirm-list' },
        selected.map((p, idx) => h('div', { class: 'hx-delproj-confirm-item' },
          h('span', { class: 'hx-delproj-confirm-idx' }, `${idx + 1}.`),
          h('span', { class: 'hx-delproj-row-name' }, p.label),
          p.isCurrent ? h('span', { class: 'hx-delproj-badge is-current' }, 'Hiện tại') : null
        ))
      )
    );

    const foot = h('div', { class: 'hx-delproj-foot is-end' },
      h('div', { class: 'hx-delproj-foot-btns' },
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn',
          onclick: () => {
            modalState.step = 'select';
            renderModal();
          },
        }, 'Quay lại'),
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn hx-delproj-btn-danger',
          onclick: () => runBulkDelete(),
        }, `Xác nhận xóa ${selected.length} dự án`)
      )
    );

    panel.append(head, body, foot);
  }

  function statusLabel(status) {
    if (status === 'deleted') return 'Đã xóa';
    if (status === 'skipped') return 'Bỏ qua';
    if (status === 'failed') return 'Lỗi';
    if (status === 'running') return 'Đang xóa...';
    if (status === 'stopped') return 'Đã dừng';
    return 'Chờ';
  }

  let progressRefs = null;

  function updateRunningDom() {
    if (!progressRefs || !modalState) return;
    const { titleEl, fillEl, listEl, stopBtn } = progressRefs;
    const pct = modalState.totalTarget > 0
      ? Math.round((modalState.completedCount / modalState.totalTarget) * 100)
      : 0;
    titleEl.textContent = `Đang xóa ${modalState.completedCount} / ${modalState.totalTarget} dự án...`;
    fillEl.style.width = `${pct}%`;
    stopBtn.disabled = modalState.cancelRequested;
    stopBtn.textContent = modalState.cancelRequested ? 'Đang dừng...' : 'Dừng lại';

    listEl.textContent = '';
    for (const r of modalState.results) {
      listEl.appendChild(h('div', { class: `hx-delproj-result-row is-${r.status}` },
        h('span', { class: 'hx-delproj-row-name' }, r.label),
        h('span', { class: `hx-delproj-status is-${r.status}` }, statusLabel(r.status)),
        r.reason ? h('span', { class: 'hx-delproj-reason', title: r.reason }, r.reason) : null
      ));
    }
  }

  function renderRunningStep(panel) {
    const titleEl = h('div', { class: 'hx-delproj-title' }, `Đang xóa 0 / ${modalState.totalTarget} dự án...`);
    const fillEl = h('div', { class: 'hx-delproj-progress-fill', style: 'width:0%' });
    const listEl = h('div', { class: 'hx-delproj-result-list' });
    const stopBtn = h('button', {
      type: 'button',
      class: 'hx-delproj-btn',
      onclick: () => {
        if (!modalState) return;
        modalState.cancelRequested = true;
        updateRunningDom();
      },
    }, 'Dừng lại');

    progressRefs = { titleEl, fillEl, listEl, stopBtn };

    panel.append(
      h('div', { class: 'hx-delproj-head' },
        h('div', { class: 'hx-delproj-title-wrap' }, titleEl)
      ),
      h('div', { class: 'hx-delproj-body' },
        h('div', { class: 'hx-delproj-progress-track' }, fillEl),
        h('div', { class: 'hx-delproj-running-note' }, 'Vui lòng giữ nguyên cửa sổ cho đến khi hoàn tất. Bạn có thể bấm Dừng lại để ngưng sau dự án hiện tại.'),
        listEl
      ),
      h('div', { class: 'hx-delproj-foot is-end' },
        h('div', { class: 'hx-delproj-foot-btns' }, stopBtn)
      )
    );
    updateRunningDom();
  }

  async function runBulkDelete() {
    if (!modalState || isExecutingBulkDelete) return;
    const targets = getSelectedProjects();
    if (targets.length === 0) return;

    isExecutingBulkDelete = true;
    modalState.step = 'running';
    modalState.running = true;
    modalState.cancelRequested = false;
    modalState.totalTarget = targets.length;
    modalState.completedCount = 0;
    modalState.results = targets.map((p) => ({
      key: p.key,
      id: p.id,
      label: p.label,
      status: 'pending',
      reason: '',
    }));

    document.body.classList.add('hx-bulk-deleting');
    renderModal();

    try {
      for (let i = 0; i < targets.length; i += 1) {
        if (disposed) break;
        if (modalState.cancelRequested) {
          for (let j = i; j < modalState.results.length; j += 1) {
            modalState.results[j].status = 'stopped';
            modalState.results[j].reason = 'Người dùng đã dừng';
          }
          break;
        }

        const proj = targets[i];
        modalState.results[i].status = 'running';
        updateRunningDom();

        const res = await deleteSingleProjectViaNativeUi(proj);
        modalState.results[i].status = res.status;
        modalState.results[i].reason = res.reason || '';
        modalState.completedCount += 1;
        updateRunningDom();
      }
    } finally {
      closeStrayMenus();
      isExecutingBulkDelete = false;
      progressRefs = null;
      document.body.classList.remove('hx-bulk-deleting');
    }

    if (disposed || !modalState) return;
    modalState.running = false;
    modalState.step = 'done';
    renderModal();
  }

  function renderDoneStep(panel) {
    const deletedCount = modalState.results.filter((r) => r.status === 'deleted').length;
    const skippedCount = modalState.results.filter((r) => r.status === 'skipped').length;
    const failedCount = modalState.results.filter((r) => r.status === 'failed').length;
    const stoppedCount = modalState.results.filter((r) => r.status === 'stopped').length;

    const parts = [`Đã xóa ${deletedCount} / ${modalState.totalTarget} dự án`];
    if (skippedCount) parts.push(`${skippedCount} bỏ qua`);
    if (failedCount) parts.push(`${failedCount} lỗi`);
    if (stoppedCount) parts.push(`${stoppedCount} đã dừng`);

    const head = h('div', { class: 'hx-delproj-head' },
      h('div', { class: 'hx-delproj-title-wrap' },
        h('div', { class: 'hx-delproj-title' }, 'Hoàn tất xóa hàng loạt')
      ),
      h('button', {
        type: 'button',
        class: 'hx-x',
        title: 'Đóng (Esc)',
        html: ICONS.close,
        onclick: () => closeBulkModal(),
      })
    );

    const summary = h('div', { class: 'hx-delproj-summary' }, parts.join(' • '));
    const listEl = h('div', { class: 'hx-delproj-result-list' },
      modalState.results.map((r) => h('div', { class: `hx-delproj-result-row is-${r.status}` },
        h('span', { class: 'hx-delproj-row-name' }, r.label),
        h('span', { class: `hx-delproj-status is-${r.status}` }, statusLabel(r.status)),
        r.reason ? h('span', { class: 'hx-delproj-reason', title: r.reason }, r.reason) : null
      ))
    );

    const foot = h('div', { class: 'hx-delproj-foot is-end' },
      h('div', { class: 'hx-delproj-foot-btns' },
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn',
          onclick: async () => {
            modalState.projects = await discoverProjects(modalState.currentCtx);
            modalState.selectedIds.clear();
            modalState.search = '';
            modalState.step = 'select';
            renderModal();
          },
        }, 'Quay lại chọn tiếp'),
        h('button', {
          type: 'button',
          class: 'hx-delproj-btn hx-delproj-btn-primary',
          onclick: () => closeBulkModal(),
        }, 'Đóng')
      )
    );

    panel.append(head, h('div', { class: 'hx-delproj-body' }, summary, listEl), foot);
  }

  /* --------------------------------------------------- DOM marking & hooks */
  function markDeleteProjectTriggers() {
    markRaf = null;
    if (disposed) return;

    const candidates = document.querySelectorAll(SELECTORS.deleteMenuItem);
    for (const el of candidates) {
      if (isInsideHarness(el)) continue;
      const match = isDeleteProjectTrigger(el);
      if (match && match.kind === 'menuitem') {
        if (el.getAttribute('data-hx-delproj-trigger') !== 'true') {
          el.setAttribute('data-hx-delproj-trigger', 'true');
        }
      } else if (el.hasAttribute('data-hx-delproj-trigger')) {
        el.removeAttribute('data-hx-delproj-trigger');
      }
    }

    if (submenuEl && activeTriggerEl && !activeTriggerEl.isConnected && !isPointerDownInSubmenu) {
      closeSubmenu();
    }
  }

  function scheduleMarkTriggers() {
    if (markRaf || disposed) return;
    markRaf = requestAnimationFrame(markDeleteProjectTriggers);
  }

  const onPointerOrContextCapture = (e) => {
    if (disposed || isExecutingBulkDelete) return;
    const t = e.target;
    if (!t || t.nodeType !== 1 || isInsideHarness(t)) return;

    // Close submenu on outside press (when pressing outside both submenu and trigger)
    if (submenuEl && e.type === 'pointerdown') {
      if (!submenuEl.contains(t) && !(activeTriggerEl && activeTriggerEl.contains(t))) {
        closeSubmenu();
      }
    }

    // Track last project header interacted with (left-click on options btn or right-click on card)
    const directHeader = t.closest(SELECTORS.projectHeader);
    if (directHeader && !isInsideHarness(directHeader)) {
      const ctx = extractProjectContextFromHeader(directHeader);
      if (ctx) lastProjectContext = ctx;
      return;
    }

    const optBtn = t.closest(SELECTORS.optionsBtn);
    if (optBtn && !isInsideHarness(optBtn)) {
      const wrap =
        optBtn.closest('.group\\/header') ||
        optBtn.closest('[data-sidebar-section-drop-id]') ||
        (optBtn.parentElement && optBtn.parentElement.parentElement) ||
        optBtn.parentElement;
      const header = wrap ? wrap.querySelector(SELECTORS.projectHeader) : null;
      if (header) {
        const ctx = extractProjectContextFromHeader(header);
        if (ctx) lastProjectContext = ctx;
      }
      return;
    }

    const dropHost = t.closest('[data-sidebar-section-drop-id]');
    if (dropHost && !isInsideHarness(dropHost)) {
      const header = dropHost.querySelector(SELECTORS.projectHeader);
      if (header) {
        const ctx = extractProjectContextFromHeader(header);
        if (ctx) lastProjectContext = ctx;
      }
    }
  };

  const onInterceptMouseUp = (e) => {
    if (disposed || isExecutingBulkDelete) return;
    if (e.button !== 0 && e.button !== 2) return;
    const match = isDeleteProjectTrigger(e.target);
    if (!match || match.kind !== 'menuitem') return;
    if (match.el === bypassTriggerEl) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    openSubmenu(match.el, 'menuitem');
  };

  const onInterceptClick = (e) => {
    if (disposed || isExecutingBulkDelete) return;
    const match = isDeleteProjectTrigger(e.target);
    if (!match) return;
    if (match.el === bypassTriggerEl) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    openSubmenu(match.el, match.kind);
  };

  const onInterceptKeyDown = (e) => {
    if (disposed) return;

    if (modalEl) {
      if (e.key === 'Escape' && !isExecutingBulkDelete) {
        e.preventDefault();
        e.stopPropagation();
        closeBulkModal();
      }
      return;
    }

    if (isExecutingBulkDelete) return;

    const match = isDeleteProjectTrigger(e.target);
    if (match && match.el !== bypassTriggerEl) {
      if (match.kind === 'menuitem' && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openSubmenu(match.el, 'menuitem', { focusFirst: true });
        return;
      }
      if (match.kind === 'button' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openSubmenu(match.el, 'button', { focusFirst: true });
        return;
      }
    }

    if (submenuEl && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeSubmenu({ restoreFocus: true });
    }
  };

  const onPointerOver = (e) => {
    if (disposed || isExecutingBulkDelete || modalEl) return;
    const t = e.target;
    if (!t || t.nodeType !== 1) return;

    if (submenuEl && submenuEl.contains(t)) {
      if (submenuCloseTimer) { clearTimeout(submenuCloseTimer); submenuCloseTimer = null; }
      return;
    }

    const match = isDeleteProjectTrigger(t);
    if (match && match.kind === 'menuitem') {
      if (submenuCloseTimer) { clearTimeout(submenuCloseTimer); submenuCloseTimer = null; }
      if (submenuEl && activeTriggerEl === match.el) return;
      if (submenuOpenTimer) clearTimeout(submenuOpenTimer);
      submenuOpenTimer = setTimeout(() => {
        submenuOpenTimer = null;
        if (!disposed && !isExecutingBulkDelete && !modalEl && match.el.isConnected) {
          openSubmenu(match.el, 'menuitem');
        }
      }, 90);
      return;
    }

    if (submenuOpenTimer) {
      clearTimeout(submenuOpenTimer);
      submenuOpenTimer = null;
    }

    if (submenuEl && activeTriggerKind === 'menuitem') {
      const otherItem = t.closest('[role="menuitem"]');
      const parentMenu = activeTriggerEl ? activeTriggerEl.closest(SELECTORS.menu) : null;
      if (otherItem && otherItem !== activeTriggerEl && (!parentMenu || parentMenu.contains(otherItem))) {
        if (!submenuCloseTimer) {
          submenuCloseTimer = setTimeout(() => {
            submenuCloseTimer = null;
            if (!isPointerDownInSubmenu) closeSubmenu();
          }, 120);
        }
      }
    }
  };

  const onResizeOrScroll = () => {
    if (submenuEl && activeTriggerEl && activeTriggerEl.isConnected) {
      positionSubmenu(submenuEl, activeTriggerEl, activeTriggerKind);
    }
  };

  document.addEventListener('pointerdown', onPointerOrContextCapture, true);
  document.addEventListener('contextmenu', onPointerOrContextCapture, true);
  document.addEventListener('mouseup', onInterceptMouseUp, true);
  document.addEventListener('click', onInterceptClick, true);
  document.addEventListener('keydown', onInterceptKeyDown, true);
  document.addEventListener('pointerover', onPointerOver, true);
  window.addEventListener('resize', onResizeOrScroll);
  window.addEventListener('scroll', onResizeOrScroll, true);

  mo = new MutationObserver(() => scheduleMarkTriggers());
  mo.observe(document.body, { childList: true, subtree: true });
  markDeleteProjectTriggers();

  window.__hxProjectBulkDeleteCleanup = () => {
    disposed = true;
    clearSubmenuTimers();
    if (markRaf) { cancelAnimationFrame(markRaf); markRaf = null; }
    if (mo) { mo.disconnect(); mo = null; }
    document.removeEventListener('pointerdown', onPointerOrContextCapture, true);
    document.removeEventListener('contextmenu', onPointerOrContextCapture, true);
    document.removeEventListener('mouseup', onInterceptMouseUp, true);
    document.removeEventListener('click', onInterceptClick, true);
    document.removeEventListener('keydown', onInterceptKeyDown, true);
    document.removeEventListener('pointerover', onPointerOver, true);
    window.removeEventListener('resize', onResizeOrScroll);
    window.removeEventListener('scroll', onResizeOrScroll, true);
    document.body.classList.remove('hx-bulk-deleting');
    document.querySelectorAll('[data-hx-delproj-trigger]').forEach((el) => el.removeAttribute('data-hx-delproj-trigger'));
    root.remove();
    submenuEl = null;
    modalEl = null;
    modalState = null;
    progressRefs = null;
    activeTriggerEl = null;
    activeProjectCtx = null;
    bypassTriggerEl = null;
  };
})();
