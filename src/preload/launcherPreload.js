const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcherAPI', {
    getPlayers: () => ipcRenderer.invoke('get-players-catalog'),
    selectPlayer: (playerId) => ipcRenderer.send('select-player', playerId),
    closeLauncher: () => ipcRenderer.send('close-launcher')
});
