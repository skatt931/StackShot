const api = window.stackShot;
const params = new URLSearchParams(window.location.search);
const view = params.get('view') || 'picker';
const app = document.getElementById('app');
let shortcutRecorderActive = false;

function formatTime(iso) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(iso));
}

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function icon(name) {
  const icons = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="10" height="10" rx="2"></rect><path d="M5 15V7a2 2 0 0 1 2-2h8"></path></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M6 6l1 15h10l1-15"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>',
    power: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v10"></path><path d="M18.4 6.6a9 9 0 1 1-12.8 0"></path></svg>',
    crop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14"></path><path d="M18 22V8a2 2 0 0 0-2-2H2"></path></svg>',
    screen: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"></rect><path d="M8 20h8"></path><path d="M12 16v4"></path></svg>',
    window: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"></rect><path d="M4 9h16"></path></svg>'
  };
  return icons[name] || icons.screen;
}

function toAccelerator(event) {
  const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  const normalized = {
    Meta: 'Command',
    Control: 'Control',
    Alt: 'Alt',
    Option: 'Alt',
    Shift: 'Shift',
    Escape: 'Esc',
    ' ': 'Space'
  }[key] || key;

  if (['Command', 'Control', 'Alt', 'Shift'].includes(normalized)) return null;

  const parts = [];
  if (event.metaKey) parts.push('Command');
  if (event.ctrlKey) parts.push('Control');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  parts.push(normalized);
  return parts.length > 1 ? parts.join('+') : null;
}

function renderSettingsBlock(settings) {
  return `
    <div class="settings-block">
      <button class="shortcut-button" id="record-shortcut">
        <span>
          <strong>Shortcut</strong>
          <small id="shortcut-label">${settings.shortcut || 'Not registered'}</small>
        </span>
        <em>Change</em>
      </button>
      <label class="toggle-row">
        <span>
          <strong>Open in background at login</strong>
          <small>${settings.canOpenAtLogin ? 'Start silently so the shortcut is always ready' : 'Available after installing the app'}</small>
        </span>
        <input type="checkbox" id="login-toggle" ${settings.openAtLogin ? 'checked' : ''} ${settings.canOpenAtLogin ? '' : 'disabled'}>
      </label>
      <p class="settings-error" id="settings-error"></p>
    </div>
  `;
}

function attachSettingsHandlers() {
  const recordButton = document.getElementById('record-shortcut');
  const loginToggle = document.getElementById('login-toggle');
  const error = document.getElementById('settings-error');
  const label = document.getElementById('shortcut-label');
  if (!recordButton || !loginToggle || !error || !label) return;

  recordButton.addEventListener('click', () => {
    shortcutRecorderActive = true;
    error.textContent = '';
    label.textContent = 'Press shortcut...';
    recordButton.classList.add('recording');
  });

  loginToggle.addEventListener('change', async () => {
    error.textContent = '';
    try {
      await api.setOpenAtLogin(loginToggle.checked);
    } catch (err) {
      loginToggle.checked = false;
      error.textContent = err.message;
    }
  });

  window.addEventListener('keydown', async (event) => {
    if (!shortcutRecorderActive) return;
    event.preventDefault();
    if (event.key === 'Escape') {
      shortcutRecorderActive = false;
      recordButton.classList.remove('recording');
      const settings = await api.getSettings();
      label.textContent = settings.shortcut || 'Not registered';
      return;
    }

    const accelerator = toAccelerator(event);
    if (!accelerator) {
      error.textContent = 'Use a modifier, like Command, Control, Alt, or Shift.';
      return;
    }

    try {
      await api.setShortcut(accelerator);
      shortcutRecorderActive = false;
      recordButton.classList.remove('recording');
      label.textContent = accelerator;
    } catch (err) {
      shortcutRecorderActive = false;
      recordButton.classList.remove('recording');
      const settings = await api.getSettings();
      label.textContent = settings.shortcut || 'Not registered';
      error.textContent = err.message;
    }
  });

  api.onSettingsUpdated((settings) => {
    label.textContent = settings.shortcut || 'Not registered';
    loginToggle.checked = settings.openAtLogin;
  });
}

async function renderPicker() {
  const settings = await api.getSettings();
  app.className = 'picker-shell';
  app.innerHTML = `
    <section class="picker-panel">
      <header class="picker-header">
        <div>
          <p class="eyebrow">StackShot</p>
          <h1>Choose what to capture</h1>
          <p class="subtle">Use ${settings.shortcut || 'the app shortcut'} to reopen this picker.</p>
        </div>
        <div class="window-actions">
          <button class="ghost-button" id="permissions">Permissions</button>
          <button class="icon-button" id="close-picker" title="Close picker">${icon('close')}</button>
          <button class="icon-button danger" id="quit-app" title="Quit app">${icon('power')}</button>
        </div>
      </header>
      <div class="primary-actions">
        <button class="area-button" id="select-area">
          ${icon('crop')}
          <span>Select area</span>
        </button>
      </div>
      <div class="source-toolbar">
        <span>Click a space or window below to capture it immediately</span>
        <button class="icon-button" id="refresh" title="Refresh sources">${icon('plus')}</button>
      </div>
      <div class="sources" id="sources">
        <div class="loading">Looking for capturable screens...</div>
      </div>
      ${renderSettingsBlock(settings)}
    </section>
  `;

  document.getElementById('select-area').addEventListener('click', () => api.selectArea());
  document.getElementById('refresh').addEventListener('click', loadSources);
  document.getElementById('permissions').addEventListener('click', () => api.openPermissions());
  document.getElementById('close-picker').addEventListener('click', () => api.closePicker());
  document.getElementById('quit-app').addEventListener('click', () => api.quit());
  attachSettingsHandlers();
  await loadSources();
}

async function loadSources() {
  const container = document.getElementById('sources');
  container.innerHTML = '<div class="loading">Looking for capturable screens...</div>';
  try {
    const sources = await api.listSources();
    container.innerHTML = '';
    for (const source of sources) {
      const button = el('button', 'source-card');
      button.innerHTML = `
        <img src="${source.thumbnail}" alt="">
        <span class="source-meta">
          <span class="source-title">${source.name}</span>
          <span class="source-kind">${icon(source.kind)}${source.kind}</span>
        </span>
      `;
      button.addEventListener('click', () => api.captureSource(source.id));
      container.appendChild(button);
    }
    if (!sources.length) {
      container.innerHTML = '<div class="empty">No sources are available. Check Screen Recording permission.</div>';
    }
  } catch (error) {
    container.innerHTML = `
      <div class="empty">
        <strong>Screen access is blocked.</strong>
        <span>Open macOS Screen Recording settings, enable this app, then restart it.</span>
      </div>
    `;
  }
}

async function renderStack() {
  const settings = await api.getSettings();
  app.className = 'stack-shell';
  app.innerHTML = `
    <section class="stack-panel">
      <header class="stack-header">
        <div>
          <p class="eyebrow">Stack</p>
          <h1>Screenshots</h1>
        </div>
        <div class="window-actions">
          <button class="icon-button" id="hide-stack" title="Hide stack">${icon('close')}</button>
          <button class="icon-button danger" id="quit-app" title="Quit app">${icon('power')}</button>
        </div>
      </header>
      <button class="capture-button" id="new-shot">
        ${icon('crop')}
        <span>
          <strong>Capture screenshot</strong>
          <small>Area, screen, or window${settings.shortcut ? ` · ${settings.shortcut}` : ''}</small>
        </span>
      </button>
      <div class="stack-list" id="stack-list"></div>
    </section>
  `;
  document.getElementById('new-shot').addEventListener('click', () => api.showPicker());
  document.getElementById('hide-stack').addEventListener('click', () => api.hideStack());
  document.getElementById('quit-app').addEventListener('click', () => api.quit());
  api.onScreenshotsUpdated(renderScreenshotList);
  renderScreenshotList(await api.listScreenshots());
}

function renderScreenshotList(screenshots) {
  const list = document.getElementById('stack-list');
  if (!list) return;
  list.innerHTML = '';

  if (!screenshots.length) {
    list.innerHTML = `
      <div class="empty small">
        <strong>No screenshots yet</strong>
        <span>Press Capture screenshot above. New shots stay here until you copy or delete them.</span>
      </div>
    `;
    return;
  }

  for (const shot of screenshots) {
    const item = el('article', 'shot-card');
    item.innerHTML = `
      <img src="${shot.dataUrl}" alt="">
      <div class="shot-info">
        <span>${shot.width} x ${shot.height}</span>
        <span>${formatTime(shot.createdAt)}</span>
      </div>
      <div class="shot-actions">
        <button class="icon-button" title="Copy screenshot" data-action="copy">${icon('copy')}</button>
        <button class="icon-button danger" title="Delete screenshot" data-action="delete">${icon('trash')}</button>
      </div>
    `;
    item.querySelector('[data-action="copy"]').addEventListener('click', async () => {
      await api.copyScreenshot(shot.id);
      item.classList.add('copied');
      setTimeout(() => item.classList.remove('copied'), 700);
    });
    item.querySelector('[data-action="delete"]').addEventListener('click', () => api.deleteScreenshot(shot.id));
    list.appendChild(item);
  }
}

function renderOverlay() {
  app.className = 'overlay-shell';
  const display = {
    id: params.get('displayId'),
    scaleFactor: Number(params.get('scaleFactor') || 1)
  };
  app.innerHTML = `
    <button class="overlay-hint" id="cancel-overlay">Drag to select area. Esc cancels.</button>
    <div class="selection" id="selection"></div>
  `;

  const selection = document.getElementById('selection');
  let start = null;
  let current = null;

  api.onOverlayDisplay((payload) => {
    display.id = payload.id;
    display.scaleFactor = payload.scaleFactor;
  });

  document.getElementById('cancel-overlay').addEventListener('click', () => api.cancelOverlay());

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') api.cancelOverlay();
  });

  window.addEventListener('mousedown', (event) => {
    start = { x: event.clientX, y: event.clientY };
    current = start;
    selection.classList.add('active');
    drawSelection(start, current);
  });

  window.addEventListener('mousemove', (event) => {
    if (!start) return;
    current = { x: event.clientX, y: event.clientY };
    drawSelection(start, current);
  });

  window.addEventListener('mouseup', async (event) => {
    if (!start || !display.id) {
      selection.classList.remove('active');
      start = null;
      await api.cancelOverlay();
      return;
    }
    current = { x: event.clientX, y: event.clientY };
    const rect = normalizeRect(start, current);
    start = null;
    if (rect.width < 8 || rect.height < 8) {
      selection.classList.remove('active');
      return;
    }
    try {
      await api.captureOverlay({ displayId: display.id, rect });
    } catch {
      await api.cancelOverlay();
    }
  });

  window.addEventListener('blur', () => {
    if (start) api.cancelOverlay();
  });
}

function normalizeRect(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}

function drawSelection(a, b) {
  const rect = normalizeRect(a, b);
  selection.style.left = `${rect.x}px`;
  selection.style.top = `${rect.y}px`;
  selection.style.width = `${rect.width}px`;
  selection.style.height = `${rect.height}px`;
}

if (view === 'stack') renderStack();
if (view === 'picker') renderPicker();
if (view === 'overlay') renderOverlay();
