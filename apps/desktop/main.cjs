const { app, BrowserWindow, session, ipcMain } = require('electron');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const { createServer } = require(app.isPackaged
  ? path.join(process.resourcesPath, 'server.cjs')
  : path.join(__dirname, 'server.cjs'));

app.setName('La Porte');
let serverPort = 3001;
let gameServer;
let serverStatus = { available: false, localUrl: '', lanUrls: [], error: 'NETWORK' };
async function startGameServer() {
  const probe = net.createServer();
  try {
    await new Promise((resolve, reject) => {
      probe.once('error', reject);
      probe.listen(serverPort, '0.0.0.0', resolve);
    });
  } catch {
    serverPort = 0;
  } finally {
    if (probe.listening) await new Promise(resolve => probe.close(resolve));
  }
  if (!serverPort) {
    const probe = net.createServer();
    await new Promise((resolve, reject) => {
      probe.once('error', reject);
      probe.listen(0, '0.0.0.0', resolve);
    });
    serverPort = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
  }
  const addresses = [...new Set(Object.values(os.networkInterfaces()).flat()
    .filter(info => info && info.family === 'IPv4' && !info.internal)
    .map(info => `http://${info.address}:${serverPort}`))];
  const origins = ['null', `http://localhost:${serverPort}`, `http://127.0.0.1:${serverPort}`, ...addresses];
  const clientRoot = app.isPackaged
    ? path.join(process.resourcesPath, 'client')
    : path.join(__dirname, '../client/dist');
  gameServer = await createServer({
    database: path.join(app.getPath('userData'), 'la-porte.sqlite'),
    origins,
    clientRoot,
    logger: false
  });
  try {
    await gameServer.app.listen({ port: serverPort, host: '0.0.0.0' });
    serverStatus = {
      available: true,
      localUrl: `http://127.0.0.1:${serverPort}`,
      lanUrls: addresses,
      error: ''
    };
  } catch (error) {
    await gameServer.close();
    gameServer = undefined;
    throw error;
  }
}
function configureSession(target) {
  target.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  target.webRequest.onHeadersReceived((details, callback) => callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': [
        "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src http: https: ws: wss:; object-src 'none'; base-uri 'none'"
      ]
    }
  }));
}

let guestWindowCount = 0;
const gameWindows = new Set();
function createWindow(guest = false) {
  const browserSession = guest ? session.fromPartition(`guest-${++guestWindowCount}`) : session.defaultSession;
  configureSession(browserSession);
  const window = new BrowserWindow({
    width: 1180, height: 820, minWidth: 380, minHeight: 600,
    backgroundColor: '#f5f1e7', autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false, contextIsolation: true, sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'), session: browserSession
    }
  });
  gameWindows.add(window.webContents);
  window.webContents.once('destroyed', () => gameWindows.delete(window.webContents));
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  const root = app.isPackaged ? path.join(process.resourcesPath, 'client') : path.join(__dirname, '../client/dist');
  void window.loadFile(path.join(root, 'index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  const ready = app.whenReady().then(async () => {
    try { await startGameServer(); }
    catch { /* Local games remain available if the server fails to start. */ }
    createWindow();
  });
  app.on('second-instance', () => { void ready.then(() => createWindow(true)); });
  ipcMain.handle('laporte:server-info', () => serverStatus);
  ipcMain.handle('laporte:guest-window', event => {
    if (gameWindows.has(event.sender) && event.senderFrame === event.sender.mainFrame) createWindow(true);
  });
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) void ready.then(() => createWindow()); });
  app.on('before-quit', () => {
    if (gameServer) void gameServer.close();
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
