const { app } = require('electron');
const PositionStore = require('./positionStore');
const PlayerStore = require('./playerStore');
const WindowManager = require('./windowManager');
const LauncherManager = require('./launcherManager');
const TrayManager = require('./trayManager');

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    console.log('[App] Another instance is already running. Exiting.');
    app.quit();
} else {
    let positionStore;
    let playerStore;
    let windowManager;
    let launcherManager;
    let trayManager;

    app.on('second-instance', () => {
        console.log('[App] Second instance detected. Bringing existing Launcher to foreground.');
        if (launcherManager) {
            launcherManager.show();
        } else if (windowManager) {
            windowManager.show();
        }
    });

    app.whenReady().then(() => {
        positionStore = new PositionStore();
        playerStore = new PlayerStore();

        windowManager = new WindowManager(
            positionStore,
            playerStore,
            () => launcherManager
        );

        launcherManager = new LauncherManager(
            playerStore,
            () => windowManager
        );
        launcherManager.setupIPC();

        trayManager = new TrayManager(
            windowManager,
            () => launcherManager
        );
        trayManager.init();

        // Launcher-First Startup Flow:
        // Double-clicking EXE opens the Player Selection Launcher window.
        launcherManager.createWindow();

        app.on('activate', () => {
            if (launcherManager) {
                launcherManager.show();
            }
        });
    });

    app.on('window-all-closed', () => {
        // Do not quit automatically if background tray is active, unless on non-Darwin and all windows closed
        if (process.platform !== 'darwin' && (!trayManager || !trayManager.tray)) {
            app.quit();
        }
    });
}
