// 제국의 혈통 V3.6 — Electron ↔ Steamworks 안전 브릿지 (contextIsolation 준수)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('STEAM_BRIDGE', {
  isSteamAvailable: () => ipcRenderer.invoke('steam:status'),
  unlockAchievement: (id) => ipcRenderer.invoke('steam:unlock', id),
  cloudSave: (key, json) => ipcRenderer.invoke('steam:save', key, json),
  cloudLoad: (key) => ipcRenderer.invoke('steam:load', key),
});
