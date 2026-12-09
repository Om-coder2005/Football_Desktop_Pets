const { BrowserWindow, ipcMain, app } = require('electron');
const path = require('path');
const fs = require('fs');

class LauncherManager {
    constructor(playerStore, windowManagerProvider) {
        this.playerStore = playerStore;
        this.getWindowManager = windowManagerProvider;
        this.launcherWindow = null;
        this.playersCatalog = null;

        this.loadCatalog();
    }

    loadCatalog() {
        const catalogPath = path.join(app.getAppPath(), 'assets/players.json');
        try {
            if (fs.existsSync(catalogPath)) {
                this.playersCatalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
            }
        } catch (e) {
            console.error('Failed to load players.json catalog:', e);
        }

        if (!this.playersCatalog || !Array.isArray(this.playersCatalog.players)) {
            // Fallback catalog if file fails to load
            this.playersCatalog = {
                players: [
                    {
                        id: 'argentina10',
                        name: 'Argentina #10',
                        number: '10',
                        country: 'Argentina',
                        description: 'The GOAT performing the legendary celebration.',
                        assetsDir: 'argentina10'
                    }
                ]
            };
        }
    }

    isValidPlayerId(playerId) {
        if (!playerId || typeof playerId !== 'string') return false;
        return this.playersCatalog.players.some(p => p.id === playerId.trim());
    }

    createWindow() {
        if (this.launcherWindow && !this.launcherWindow.isDestroyed()) {
            this.launcherWindow.show();
            this.launcherWindow.focus();
            return this.launcherWindow;
        }

        try {
            this.launcherWindow = new BrowserWindow({
                width: 560,
                height: 620,
                resizable: false,
                center: true,
                frame: false, // Custom retro title bar
                show: false,
                backgroundColor: '#11172A',
                webPreferences: {
                    contextIsolation: true,
                    nodeIntegration: false,
                    preload: path.join(__dirname, '../preload/launcherPreload.js')
                }
            });

            let hasShown = false;
            const safeShow = (reason) => {
                if (hasShown) return;
                if (this.launcherWindow && !this.launcherWindow.isDestroyed()) {
                    hasShown = true;
                    console.log(`[STARTUP ${Date.now()}] launcher shown via ${reason}`);
                    this.launcherWindow.show();
                    this.launcherWindow.focus();
                }
            };

            this.launcherWindow.webContents.on('did-finish-load', () => {
                console.log(`[STARTUP ${Date.now()}] launcher did-finish-load`);
                safeShow('did-finish-load');
            });

            this.launcherWindow.once('ready-to-show', () => {
                console.log(`[STARTUP ${Date.now()}] launcher ready-to-show`);
                safeShow('ready-to-show');
            });

            this.launcherWindow.loadFile(path.join(__dirname, '../renderer/launcher/index.html'));
        } catch (err) {
            console.error('[STARTUP ERROR] Failed to create launcher window:', err);
        }

        return this.launcherWindow;
    }

    setupIPC() {
        ipcMain.handle('get-players-catalog', () => {
            const activePlayerId = this.playerStore.loadActivePlayerId();
            const validatedActiveId = this.isValidPlayerId(activePlayerId) ? activePlayerId : 'argentina10';
            
            const playersWithAbsoluteUrls = (this.playersCatalog.players || []).map(p => {
                const dir = p.assetsDir || p.id;
                const fullPath = path.join(app.getAppPath(), 'assets', dir, 'frames', 'frame-001.png');
                const fileUrl = 'file://' + fullPath.replace(/\\/g, '/');
                return {
                    ...p,
                    resolvedPreviewUrl: fileUrl
                };
            });

            return {
                catalog: { players: playersWithAbsoluteUrls },
                activePlayerId: validatedActiveId
            };
        });
            if (!this.isValidPlayerId(selectedId)) {
                console.warn(`[Launcher] Invalid player ID requested: ${selectedId}`);
                return;
            }

            console.log(`[Launcher] Player selected: ${selectedId}`);
            this.playerStore.saveActivePlayerId(selectedId);

            const windowManager = this.getWindowManager();
            if (windowManager) {
                const petWindow = windowManager.getMainWindow();
                if (!petWindow || petWindow.isDestroyed()) {
                    windowManager.createWindow(selectedId);
                } else {
                    windowManager.reloadPlayer(selectedId);
                    windowManager.show();
                }
            }

            this.hide();
        });

        ipcMain.on('close-launcher', () => {
            this.hide();
        });
    }

    show() {
        if (this.launcherWindow && !this.launcherWindow.isDestroyed()) {
            this.launcherWindow.show();
            this.launcherWindow.focus();
        } else {
            this.createWindow();
        }
    }

    hide() {
        if (this.launcherWindow && !this.launcherWindow.isDestroyed()) {
            this.launcherWindow.hide();
        }
    }
}

module.exports = LauncherManager;
