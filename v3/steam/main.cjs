// 제국의 혈통 V3.6 — Steam PC / Steam Deck Electron 메인 프로세스
const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');
const { createSaveMirror, resolveAppId } = require('./saveMirror.cjs');

let steamClient = null;
let mainWin = null;

function initSteam() {
  try {
    const appId = resolveAppId(process.env, app.isPackaged, __dirname);
    if (!appId) return;
    const steamworks = require('steamworks.js');
    steamClient = steamworks.init(appId);
    console.log('[STEAM] Connected AppID:', appId);
  } catch (err) {
    console.log('[STEAM] Optional bridge offline (standalone mode):', err.message);
    steamClient = null;
  }
}

const mirror = createSaveMirror(() => path.join(app.getPath('userData'), 'steam_saves'), () => steamClient?.cloud);

function createWindow() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'icon-256.png')
    : path.join(__dirname, '..', 'assets_src', 'icons', 'icon-256.png');
  const htmlPath = app.isPackaged
    ? path.join(process.resourcesPath, 'game', 'index.html')
    : path.join(__dirname, '..', 'dist', 'index.html');

  mainWin = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0a0b0f',
    title: '제국의 혈통 — LEGACY OF EMPIRES',
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWin.webContents.on('will-navigate', event => event.preventDefault());
  mainWin.loadFile(htmlPath);
  mainWin.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11' && input.type === 'keyDown') {
      mainWin.setFullScreen(!mainWin.isFullScreen());
      event.preventDefault();
    }
  });
}

ipcMain.handle('steam:status', () => ({ available: Boolean(steamClient) }));
ipcMain.handle('steam:unlock', (_, id) => {
  try {
    if (steamClient?.achievement) {
      steamClient.achievement.activate(String(id));
      return { ok: true };
    }
  } catch (err) { return { ok: false, error: err.message }; }
  return { ok: false, offline: true };
});
ipcMain.handle('steam:save', (event, key, json) => {
  if (event.senderFrame !== mainWin?.webContents.mainFrame) return { ok: false };
  return mirror.save(key, json);
});
ipcMain.handle('steam:load', (event, key) => {
  if (event.senderFrame !== mainWin?.webContents.mainFrame) return null;
  return mirror.load(key);
});

app.whenReady().then(() => {
  initSteam();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
