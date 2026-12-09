const { BrowserWindow, screen, ipcMain, Menu, app } = require('electron');
const path = require('path');
const fs = require('fs');

class WindowManager {
    constructor(positionStore, playerStore, launcherManagerProvider) {
        this.positionStore = positionStore;
        this.playerStore = playerStore;
        this.getLauncherManager = launcherManagerProvider;
        this.mainWindow = null;

        this.windowWidth = 180;
        this.windowHeight = 240;
    }

    getAssetPath(relativePath) {
        return path.join(app.getAppPath(), 'assets', relativePath);
    }

    loadPlayerMetadata(playerId) {
        const metaPath = this.getAssetPath(path.join(playerId, 'meta.json'));
        try {
            if (fs.existsSync(metaPath)) {
                return JSON.parse(fs.readFileSync(metaPath, 'utf8'));
            }
        } catch (e) {
            console.warn(`[WindowManager] Could not load metadata for ${playerId}:`, e);
        }
        return {
            id: playerId,
            width: 180,
            height: 240,
            frameCount: 100,
            fps: 20
        };
    }

    createWindow(overridePlayerId = null) {
        const activePlayerId = overridePlayerId || this.playerStore.loadActivePlayerId();
        const meta = this.loadPlayerMetadata(activePlayerId);

        if (meta.width && meta.height) {
            this.windowWidth = meta.width;
            this.windowHeight = meta.height;
        }

        // Reuse existing window if alive to prevent window destruction/recreation overhead
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.setSize(this.windowWidth, this.windowHeight);
            this.reloadPlayer(activePlayerId);
            this.show();
            return this.mainWindow;
        }

        const primaryDisplay = screen.getPrimaryDisplay();
        const { workArea } = primaryDisplay;

        const defaultPos = this.getClampedDefaultPosition(workArea, this.windowWidth, this.windowHeight);
        const savedPos = this.positionStore.loadPosition();

        let startX = savedPos ? savedPos.x : defaultPos.x;
        let startY = savedPos ? savedPos.y : defaultPos.y;

        const minX = workArea.x;
        const maxX = Math.max(workArea.x, workArea.x + workArea.width - this.windowWidth);
        const minY = workArea.y;
        const maxY = Math.max(workArea.y, workArea.y + workArea.height - this.windowHeight);

        startX = Math.max(minX, Math.min(maxX, startX));
        startY = Math.max(minY, Math.min(maxY, startY));

        this.mainWindow = new BrowserWindow({
            title: '',
            width: this.windowWidth,
            height: this.windowHeight,
            x: startX,
            y: startY,
            transparent: true,
            frame: false,
            alwaysOnTop: true,
            resizable: false,
            skipTaskbar: true,
            hasShadow: false,
            show: false,
            backgroundColor: '#00000000',
            webPreferences: {
                contextIsolation: true,
                nodeIntegration: false,
                preload: path.join(__dirname, '../preload/index.js')
            }
        });

        this.mainWindow.setIgnoreMouseEvents(true, { forward: true });
        this.mainWindow.loadFile(path.join(__dirname, '../renderer/pet/index.html'));

        this.setupIPC();
        return this.mainWindow;
    }

    setupIPC() {
        // Safe IPC asset resolution for Renderer
        ipcMain.handle('get-active-player-assets', () => {
            const activePlayerId = this.playerStore.loadActivePlayerId();
            const meta = this.loadPlayerMetadata(activePlayerId);
            
            const frameUrls = [];
            for (let i = 1; i <= meta.frameCount; i++) {
                const frameNum = String(i).padStart(3, '0');
                const relPath = path.join(activePlayerId, 'frames', `frame-${frameNum}.png`);
                const fullPath = this.getAssetPath(relPath);
                const fileUrl = 'file://' + fullPath.replace(/\\/g, '/');
                frameUrls.push(fileUrl);
            }

            return {
                playerId: activePlayerId,
                meta: meta,
                frames: frameUrls
            };
        });

        // Show window immediately once renderer signals Frame 1 is rendered
        ipcMain.on('pet-ready', () => {
            if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                this.mainWindow.show();
            }
        });

        ipcMain.on('drag-delta', (event, { deltaX, deltaY }) => {
            if (!this.mainWindow || this.mainWindow.isDestroyed()) return;
            const [currentX, currentY] = this.mainWindow.getPosition();
            const newX = Math.round(currentX + deltaX);
            const newY = Math.round(currentY + deltaY);
            
            this.mainWindow.setPosition(newX, newY);
            this.positionStore.savePosition({ x: newX, y: newY });
        });

        ipcMain.on('set-mouse-ignore', (event, { ignore, forward }) => {
            if (!this.mainWindow || this.mainWindow.isDestroyed()) return;
            this.mainWindow.setIgnoreMouseEvents(!!ignore, { forward: !!forward });
        });

        ipcMain.on('show-context-menu', () => {
            if (!this.mainWindow || this.mainWindow.isDestroyed()) return;

            const contextMenu = Menu.buildFromTemplate([
                {
                    label: 'Celebrate',
                    click: () => {
                        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                            this.mainWindow.webContents.send('tray-command', 'celebrate');
                        }
                    }
                },
                {
                    label: 'Pause',
                    click: () => {
                        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                            this.mainWindow.webContents.send('tray-command', 'pause');
                        }
                    }
                },
                {
                    label: 'Resume',
                    click: () => {
                        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                            this.mainWindow.webContents.send('tray-command', 'resume');
                        }
                    }
                },
                { type: 'separator' },
                {
                    label: 'Change Player',
                    click: () => {
                        const launcherManager = this.getLauncherManager();
                        if (launcherManager) launcherManager.show();
                    }
                },
                {
                    label: 'Reset Position',
                    click: () => this.resetPosition()
                },
                {
                    label: 'Hide Pet',
                    click: () => this.hide()
                },
                { type: 'separator' },
                {
                    label: 'Exit',
                    click: () => app.quit()
                }
            ]);

            contextMenu.popup({ window: this.mainWindow });
        });
    }

    reloadPlayer(playerId) {
        if (!this.mainWindow || this.mainWindow.isDestroyed()) return;

        const meta = this.loadPlayerMetadata(playerId);
        if (meta.width && meta.height) {
            this.windowWidth = meta.width;
            this.windowHeight = meta.height;
            this.mainWindow.setSize(this.windowWidth, this.windowHeight);
        }

        // Notify renderer to reset activity & load new player's assets
        this.mainWindow.webContents.send('reload-player', { playerId });
    }

    getClampedDefaultPosition(workArea, winWidth, winHeight) {
        const { x, y, width, height } = workArea;
        let targetX = Math.round(x + (width - winWidth) / 2);
        let targetY = Math.round(y + height - winHeight - 20);

        const minX = x;
        const maxX = Math.max(x, x + width - winWidth);
        const minY = y;
        const maxY = Math.max(y, y + height - winHeight);

        targetX = Math.max(minX, Math.min(maxX, targetX));
        targetY = Math.max(minY, Math.min(maxY, targetY));

        return { x: targetX, y: targetY };
    }

    resetPosition() {
        if (!this.mainWindow || this.mainWindow.isDestroyed()) return;

        const primaryDisplay = screen.getPrimaryDisplay();
        const { x, y, width, height } = primaryDisplay.workArea;
        const [winWidth, winHeight] = this.mainWindow.getSize();

        let petX = Math.round(x + (width - winWidth) / 2);
        let petY = Math.round(y + height - winHeight - 20);

        const minX = x;
        const maxX = Math.max(x, x + width - winWidth);
        const minY = y;
        const maxY = Math.max(y, y + height - winHeight);

        petX = Math.max(minX, Math.min(maxX, petX));
        petY = Math.max(minY, Math.min(maxY, petY));

        console.log('[Reset Position]', {
            displayWorkArea: { x, y, width, height },
            windowSize: { width: winWidth, height: winHeight },
            targetPosition: { x: petX, y: petY }
        });

        this.mainWindow.setPosition(petX, petY);
        this.mainWindow.show();
        this.positionStore.savePosition({ x: petX, y: petY });
    }

    show() {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.show();
        }
    }

    hide() {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.hide();
        }
    }

    getMainWindow() {
        return this.mainWindow;
    }
}

module.exports = WindowManager;
