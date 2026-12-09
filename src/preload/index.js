const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopPet', {
    dragWindow: (deltaX, deltaY) => {
        ipcRenderer.send('drag-delta', { deltaX, deltaY });
    },
    setIgnoreMouseEvents: (ignore, options) => {
        ipcRenderer.send('set-mouse-ignore', { ignore, ...options });
    },
    showContextMenu: () => {
        ipcRenderer.send('show-context-menu');
    },
    notifyReady: () => {
        ipcRenderer.send('pet-ready');
    },
    getActivePlayerAssets: () => ipcRenderer.invoke('get-active-player-assets'),
    onReloadPlayer: (callback) => {
        ipcRenderer.on('reload-player', (event, data) => callback(data));
    },
    onTrayCommand: (callback) => {
        ipcRenderer.on('tray-command', (event, command) => callback(command));
    }
});
