const { app, BrowserWindow, Menu, clipboard, desktopCapturer, globalShortcut, ipcMain, nativeImage, screen, shell } = require('electron');
const fs = require('fs/promises');
const path = require('path');

const SHORTCUTS = ['CommandOrControl+Shift+5', 'CommandOrControl+Shift+6'];
const DEFAULT_SETTINGS = {
  shortcut: null,
  openAtLogin: false
};

let pickerWindow;
let stackWindow;
let overlayWindows = [];
let screenshots = [];
let activeShortcut = null;
let settings = { ...DEFAULT_SETTINGS };
let isQuitting = false;

const assetPath = (...parts) => path.join(__dirname, ...parts);
const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createWindow(options, route, query = {}) {
  const win = new BrowserWindow({
    show: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: assetPath('preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    ...options
  });

  win.loadFile(assetPath('index.html'), { query: { view: route, ...query } });
  win.once('ready-to-show', () => win.show());
  win.on('maximize', () => win.unmaximize());
  win.on('enter-full-screen', () => win.setFullScreen(false));
  win.on('will-resize', (event) => event.preventDefault());
  return win;
}

function ensureStackWindow() {
  if (stackWindow && !stackWindow.isDestroyed()) return stackWindow;

  stackWindow = createWindow({
    width: 292,
    height: 420,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    title: 'StackShot'
  }, 'stack');

  stackWindow.setAlwaysOnTop(true, 'floating');
  stackWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  stackWindow.on('closed', () => {
    stackWindow = null;
  });

  positionStackWindow();
  return stackWindow;
}

function positionStackWindow() {
  if (!stackWindow || stackWindow.isDestroyed()) return;

  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const { x, y, height } = display.workArea;
  const [width, winHeight] = stackWindow.getSize();
  stackWindow.setBounds({
    x: Math.round(x + 18),
    y: Math.round(y + height - winHeight - 18),
    width,
    height: winHeight
  });
}

function showPicker() {
  if (pickerWindow && !pickerWindow.isDestroyed()) {
    pickerWindow.focus();
    return;
  }

  pickerWindow = createWindow({
    width: 760,
    height: 560,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: true,
    title: 'Choose Screenshot Source'
  }, 'picker');

  pickerWindow.setAlwaysOnTop(true, 'floating');
  pickerWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  pickerWindow.on('closed', () => {
    pickerWindow = null;
  });
}

async function getSourceCards() {
  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: 320, height: 200 },
    fetchWindowIcons: true
  });

  return sources
    .filter((source) => !source.thumbnail.isEmpty())
    .map((source) => ({
      id: source.id,
      name: source.name,
      kind: source.id.startsWith('screen:') ? 'screen' : 'window',
      displayId: source.display_id,
      thumbnail: source.thumbnail.toDataURL(),
      appIcon: source.appIcon && !source.appIcon.isEmpty() ? source.appIcon.toDataURL() : null
    }));
}

async function captureSource(sourceId) {
  const source = await findFullSizeSource(sourceId);
  return addScreenshot(source.thumbnail, source.name);
}

async function findFullSizeSource(sourceId) {
  const displays = screen.getAllDisplays();
  const maxWidth = Math.max(...displays.map((display) => Math.ceil(display.size.width * display.scaleFactor)), 1920);
  const maxHeight = Math.max(...displays.map((display) => Math.ceil(display.size.height * display.scaleFactor)), 1080);

  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: maxWidth, height: maxHeight },
    fetchWindowIcons: false
  });
  const source = sources.find((item) => item.id === sourceId);
  if (!source) throw new Error('Screenshot source is no longer available.');
  return source;
}

function createOverlayWindows() {
  destroyOverlays();
  const displays = screen.getAllDisplays();

  overlayWindows = displays.map((display) => {
    const win = createWindow({
      x: display.bounds.x,
      y: display.bounds.y,
      width: display.bounds.width,
      height: display.bounds.height,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      hasShadow: false,
      movable: false,
      title: 'Select Screenshot Area'
    }, 'overlay', {
      displayId: String(display.id),
      scaleFactor: String(display.scaleFactor)
    });

    win.setAlwaysOnTop(true, 'screen-saver');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    win.setFullScreenable(false);
    return win;
  });
}

function destroyOverlays() {
  overlayWindows.forEach((win) => {
    if (!win || win.isDestroyed()) return;
    win.hide();
    win.destroy();
  });
  overlayWindows = [];
}

async function captureArea(displayId, rect) {
  const display = screen.getAllDisplays().find((item) => String(item.id) === String(displayId));
  if (!display) throw new Error('Display is no longer available.');

  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: {
      width: Math.ceil(display.size.width * display.scaleFactor),
      height: Math.ceil(display.size.height * display.scaleFactor)
    }
  });
  const source = sources.find((item) => String(item.display_id) === String(display.id)) || sources[0];
  if (!source) throw new Error('Could not capture the selected display.');

  const scale = display.scaleFactor;
  const crop = {
    x: Math.max(0, Math.round(rect.x * scale)),
    y: Math.max(0, Math.round(rect.y * scale)),
    width: Math.max(1, Math.round(rect.width * scale)),
    height: Math.max(1, Math.round(rect.height * scale))
  };
  const image = source.thumbnail.crop(crop);
  return addScreenshot(image, 'Selected area');
}

async function addScreenshot(image, name) {
  const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const png = image.toPNG();
  const filePath = path.join(app.getPath('userData'), 'captures', `${id}.png`);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, png);

  const screenshot = {
    id,
    name,
    createdAt: new Date().toISOString(),
    path: filePath,
    width: image.getSize().width,
    height: image.getSize().height,
    dataUrl: image.toDataURL()
  };

  screenshots.unshift(screenshot);
  showStackWindow();
  broadcastScreenshots();
  return screenshot;
}

async function copyScreenshot(id) {
  const item = screenshots.find((screenshot) => screenshot.id === id);
  if (!item) throw new Error('Screenshot not found.');
  const image = nativeImage.createFromPath(item.path);
  clipboard.writeImage(image);
  await removeScreenshot(id);
  return true;
}

async function deleteScreenshot(id) {
  await removeScreenshot(id);
  return true;
}

async function removeScreenshot(id) {
  const item = screenshots.find((screenshot) => screenshot.id === id);
  screenshots = screenshots.filter((screenshot) => screenshot.id !== id);
  if (item) {
    await fs.rm(item.path, { force: true });
  }
  broadcastScreenshots();
  if (!screenshots.length) hideStackWindow();
}

function broadcastScreenshots() {
  if (stackWindow && !stackWindow.isDestroyed()) {
    stackWindow.webContents.send('screenshots:updated', screenshots);
  }
}

function showStackWindow() {
  const win = ensureStackWindow();
  positionStackWindow();
  win.show();
  win.focus();
}

function hideStackWindow() {
  if (stackWindow && !stackWindow.isDestroyed()) stackWindow.hide();
}

function closePickerWindow() {
  if (pickerWindow && !pickerWindow.isDestroyed()) pickerWindow.close();
}

async function loadSettings() {
  try {
    const raw = await fs.readFile(settingsPath(), 'utf8');
    settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }
}

async function saveSettings() {
  await fs.mkdir(path.dirname(settingsPath()), { recursive: true });
  await fs.writeFile(settingsPath(), JSON.stringify(settings, null, 2));
}

async function loadStoredScreenshots() {
  const capturesDir = path.join(app.getPath('userData'), 'captures');
  await fs.mkdir(capturesDir, { recursive: true });
  const files = await fs.readdir(capturesDir).catch(() => []);
  const loaded = await Promise.all(files
    .filter((file) => file.endsWith('.png'))
    .map(async (file) => {
      const filePath = path.join(capturesDir, file);
      const stat = await fs.stat(filePath);
      const image = nativeImage.createFromPath(filePath);
      const size = image.getSize();
      return {
        id: file.replace(/\.png$/, ''),
        name: 'Saved screenshot',
        createdAt: stat.birthtime.toISOString(),
        path: filePath,
        width: size.width,
        height: size.height,
        dataUrl: image.toDataURL()
      };
    }));
  screenshots = loaded.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function registerShortcuts() {
  const candidates = settings.shortcut ? [settings.shortcut, ...SHORTCUTS] : SHORTCUTS;
  globalShortcut.unregisterAll();
  activeShortcut = null;

  for (const shortcut of candidates) {
    if (globalShortcut.register(shortcut, showPicker)) {
      activeShortcut = shortcut;
      break;
    }
  }
}

async function setShortcut(shortcut) {
  if (!shortcut || !shortcut.includes('+')) {
    throw new Error('Choose a shortcut with at least one modifier key.');
  }
  settings.shortcut = shortcut;
  await saveSettings();
  registerShortcuts();
  createAppMenu();
  broadcastSettings();
  if (activeShortcut !== shortcut) {
    throw new Error(`${shortcut} is already used by macOS or another app.`);
  }
  return activeShortcut;
}

async function setOpenAtLogin(openAtLogin) {
  if (!app.isPackaged) {
    throw new Error('Open at login is available after installing the packaged app.');
  }
  settings.openAtLogin = Boolean(openAtLogin);
  app.setLoginItemSettings({ openAtLogin: settings.openAtLogin });
  await saveSettings();
  broadcastSettings();
  return settings.openAtLogin;
}

function getSettings() {
  const loginSettings = app.isPackaged ? app.getLoginItemSettings() : { openAtLogin: false };
  return {
    shortcut: activeShortcut,
    preferredShortcut: settings.shortcut,
    openAtLogin: loginSettings.openAtLogin,
    canOpenAtLogin: app.isPackaged
  };
}

function broadcastSettings() {
  const payload = getSettings();
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('settings:updated', payload);
  }
}

function createAppMenu() {
  const shortcutLabel = activeShortcut || 'Cmd+Shift+5';
  const template = [
    {
      label: app.name,
      submenu: [
        { label: 'Capture Screenshot', accelerator: shortcutLabel, click: showPicker },
        { label: 'Hide Stack', click: hideStackWindow },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpc() {
  ipcMain.handle('sources:list', getSourceCards);
  ipcMain.handle('capture:source', async (_event, sourceId) => {
    const result = await captureSource(sourceId);
    if (pickerWindow && !pickerWindow.isDestroyed()) pickerWindow.close();
    return result;
  });
  ipcMain.handle('capture:select-area', () => {
    if (pickerWindow && !pickerWindow.isDestroyed()) pickerWindow.close();
    createOverlayWindows();
  });
  ipcMain.handle('overlay:cancel', () => {
    destroyOverlays();
  });
  ipcMain.handle('overlay:capture', async (_event, payload) => {
    destroyOverlays();
    await sleep(140);
    return captureArea(payload.displayId, payload.rect);
  });
  ipcMain.handle('screenshots:list', () => screenshots);
  ipcMain.handle('screenshots:copy', (_event, id) => copyScreenshot(id));
  ipcMain.handle('screenshots:delete', (_event, id) => deleteScreenshot(id));
  ipcMain.handle('app:show-picker', () => showPicker());
  ipcMain.handle('app:hide-stack', () => hideStackWindow());
  ipcMain.handle('app:close-picker', () => closePickerWindow());
  ipcMain.handle('app:quit', () => {
    destroyOverlays();
    isQuitting = true;
    app.quit();
  });
  ipcMain.handle('app:open-permissions', () => {
    shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
  });
  ipcMain.handle('app:shortcut', () => activeShortcut);
  ipcMain.handle('settings:get', () => getSettings());
  ipcMain.handle('settings:set-shortcut', (_event, shortcut) => setShortcut(shortcut));
  ipcMain.handle('settings:set-open-at-login', (_event, openAtLogin) => setOpenAtLogin(openAtLogin));
}

app.whenReady().then(async () => {
  registerIpc();
  await loadSettings();
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: settings.openAtLogin });
  }
  await loadStoredScreenshots();
  registerShortcuts();
  createAppMenu();

  screen.on('display-metrics-changed', positionStackWindow);
  screen.on('display-added', positionStackWindow);
  screen.on('display-removed', positionStackWindow);
});

app.on('activate', showPicker);

app.on('before-quit', () => {
  isQuitting = true;
  destroyOverlays();
});

app.on('window-all-closed', () => {
  if (isQuitting) app.quit();
});

app.on('will-quit', () => {
  destroyOverlays();
  globalShortcut.unregisterAll();
});
