const { Tray, Menu, nativeImage, app } = require('electron');
const path = require('path');
const fs = require('fs');

class TrayManager {
    constructor(windowManager, launcherManagerProvider) {
        this.windowManager = windowManager;
        this.getLauncherManager = launcherManagerProvider;
        this.tray = null;
    }

    init() {
        const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
        let icon;

        if (fs.existsSync(iconPath)) {
            icon = nativeImage.createFromPath(iconPath);
        } else {
            icon = nativeImage.createEmpty();
        }

        this.tray = new Tray(icon);
        this.tray.setToolTip('Desktop Pet Launcher');

        const contextMenu = Menu.buildFromTemplate([
            {
                label: 'Show Pet',
                click: () => this.windowManager.show()
            },
            {
                label: 'Hide Pet',
                click: () => this.windowManager.hide()
            },
            { type: 'separator' },
            {
                label: 'Change Player',
                click: () => {
                    const launcherManager = this.getLauncherManager();
                    if (launcherManager) launcherManager.show();
                }
            },
            { type: 'separator' },
            {
                label: 'Celebrate',
                click: () => this.sendTrayCommand('celebrate')
            },
            {
                label: 'Pause',
                click: () => this.sendTrayCommand('pause')
            },
            {
                label: 'Resume',
                click: () => this.sendTrayCommand('resume')
            },
            { type: 'separator' },
            {
                label: 'Reset Position',
                click: () => this.windowManager.resetPosition()
            },
            { type: 'separator' },
            {
                label: 'Exit',
                click: () => app.quit()
            }
        ]);

        this.tray.setContextMenu(contextMenu);
    }

    sendTrayCommand(command) {
        const window = this.windowManager.getMainWindow();
        if (window && !window.isDestroyed()) {
            window.webContents.send('tray-command', command);
        }
    }
}

module.exports = TrayManager;
