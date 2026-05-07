const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stackShot', {
  listSources: () => ipcRenderer.invoke('sources:list'),
  captureSource: (sourceId) => ipcRenderer.invoke('capture:source', sourceId),
  selectArea: () => ipcRenderer.invoke('capture:select-area'),
  cancelOverlay: () => ipcRenderer.invoke('overlay:cancel'),
  captureOverlay: (payload) => ipcRenderer.invoke('overlay:capture', payload),
  listScreenshots: () => ipcRenderer.invoke('screenshots:list'),
  copyScreenshot: (id) => ipcRenderer.invoke('screenshots:copy', id),
  deleteScreenshot: (id) => ipcRenderer.invoke('screenshots:delete', id),
  showPicker: () => ipcRenderer.invoke('app:show-picker'),
  hideStack: () => ipcRenderer.invoke('app:hide-stack'),
  closePicker: () => ipcRenderer.invoke('app:close-picker'),
  quit: () => ipcRenderer.invoke('app:quit'),
  openPermissions: () => ipcRenderer.invoke('app:open-permissions'),
  getShortcut: () => ipcRenderer.invoke('app:shortcut'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setShortcut: (shortcut) => ipcRenderer.invoke('settings:set-shortcut', shortcut),
  setOpenAtLogin: (openAtLogin) => ipcRenderer.invoke('settings:set-open-at-login', openAtLogin),
  onSettingsUpdated: (callback) => {
    const listener = (_event, settings) => callback(settings);
    ipcRenderer.on('settings:updated', listener);
    return () => ipcRenderer.removeListener('settings:updated', listener);
  },
  onScreenshotsUpdated: (callback) => {
    const listener = (_event, screenshots) => callback(screenshots);
    ipcRenderer.on('screenshots:updated', listener);
    return () => ipcRenderer.removeListener('screenshots:updated', listener);
  },
  onOverlayDisplay: (callback) => {
    const listener = (_event, display) => callback(display);
    ipcRenderer.on('overlay:display', listener);
    return () => ipcRenderer.removeListener('overlay:display', listener);
  }
});
