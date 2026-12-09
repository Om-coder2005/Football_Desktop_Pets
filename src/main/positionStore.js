const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class PositionStore {
    constructor() {
        const baseDir = app.isPackaged 
            ? path.dirname(app.getPath('exe'))
            : app.getAppPath();
        
        this.primaryPath = path.join(baseDir, 'position.json');
        this.fallbackPath = path.join(app.getPath('userData'), 'position.json');
        this.activePath = this.primaryPath;
    }

    loadPosition() {
        const pathsToTry = [this.primaryPath, this.fallbackPath];
        for (const targetPath of pathsToTry) {
            try {
                if (fs.existsSync(targetPath)) {
                    const data = fs.readFileSync(targetPath, 'utf8');
                    const parsed = JSON.parse(data);
                    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
                        this.activePath = targetPath;
                        return { x: Math.round(parsed.x), y: Math.round(parsed.y) };
                    }
                }
            } catch (err) {
                console.error(`Failed to load position from ${targetPath}:`, err);
            }
        }
        return null;
    }

    savePosition(pos) {
        if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') return;
        const data = JSON.stringify({ x: Math.round(pos.x), y: Math.round(pos.y) }, null, 2);

        const targetPath = (this.activePath === this.fallbackPath) ? this.fallbackPath : this.primaryPath;
        try {
            fs.writeFileSync(targetPath, data, 'utf8');
            this.activePath = targetPath;
        } catch (err) {
            if ((err.code === 'EACCES' || err.code === 'EPERM') && targetPath !== this.fallbackPath) {
                console.warn(`[PositionStore] Protected directory (${err.code}). Falling back to userData path.`);
                try {
                    fs.writeFileSync(this.fallbackPath, data, 'utf8');
                    this.activePath = this.fallbackPath;
                } catch (fallbackErr) {
                    console.error('[PositionStore] Failed to save to fallback path:', fallbackErr);
                }
            } else {
                console.error(`[PositionStore] Failed to save position to ${targetPath}:`, err);
            }
        }
    }
}

module.exports = PositionStore;
