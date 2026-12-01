const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('laPorteDesktop', {
  getServerInfo: () => ipcRenderer.invoke('laporte:server-info'),
  openGuestWindow: () => ipcRenderer.invoke('laporte:guest-window')
});
