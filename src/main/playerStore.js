const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class PlayerStore {
    constructor() {
        const baseDir = app.isPackaged 
            ? path.dirname(app.getPath('exe'))
            : app.getAppPath();
        
        this.primaryPath = path.join(baseDir, 'player.json');
        this.fallbackPath = path.join(app.getPath('userData'), 'player.json');
        this.activePath = this.primaryPath;
    }

    loadActivePlayerId() {
        const pathsToTry = [this.primaryPath, this.fallbackPath];
        for (const targetPath of pathsToTry) {
            try {
                if (fs.existsSync(targetPath)) {
                    const data = fs.readFileSync(targetPath, 'utf8');
                    const parsed = JSON.parse(data);
                    if (typeof parsed.activePlayerId === 'string' && parsed.activePlayerId.trim() !== '') {
                        this.activePath = targetPath;
                        return parsed.activePlayerId.trim();
                    }
                }
            } catch (err) {
                console.error(`Failed to load player selection from ${targetPath}:`, err);
            }
        }
        return 'argentina10'; // Default fallback player
    }

    saveActivePlayerId(playerId) {
        if (!playerId || typeof playerId !== 'string') return;
        const data = JSON.stringify({ activePlayerId: playerId.trim() }, null, 2);

        // Try primary path first unless fallback was already established
        const targetPath = (this.activePath === this.fallbackPath) ? this.fallbackPath : this.primaryPath;
        try {
            fs.writeFileSync(targetPath, data, 'utf8');
            this.activePath = targetPath;
        } catch (err) {
            if ((err.code === 'EACCES' || err.code === 'EPERM') && targetPath !== this.fallbackPath) {
                console.warn(`[PlayerStore] Protected directory (${err.code}). Falling back to userData path.`);
                try {
                    fs.writeFileSync(this.fallbackPath, data, 'utf8');
                    this.activePath = this.fallbackPath;
                } catch (fallbackErr) {
                    console.error('[PlayerStore] Failed to save to fallback path:', fallbackErr);
                }
            } else {
                console.error(`[PlayerStore] Failed to save player selection to ${targetPath}:`, err);
            }
        }
    }
}

module.exports = PlayerStore;
