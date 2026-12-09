const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const FRAMES_DIR = path.join(__dirname, '../assets/frames');
const meta = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/meta.json'), 'utf8'));

console.log(`Runtime Canvas: ${meta.width}x${meta.height}, GroundY: ${meta.groundY}`);

for (let i = 1; i <= meta.frameCount; i++) {
    const frameNum = String(i).padStart(3, '0');
    const filePath = path.join(FRAMES_DIR, `frame-${frameNum}.png`);
    const png = PNG.sync.read(fs.readFileSync(filePath));

    let minY = Infinity, maxY = -Infinity;
    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const idx = (png.width * y + x) * 4;
            if (png.data[idx + 3] > 25) {
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    // Only log key frames or frames with significant vertical shifts
    if (i === 1 || i % 10 === 0 || minY < 50 || maxY < meta.groundY - 15) {
        console.log(`Frame ${i.toString().padStart(3, ' ')}: minY=${minY}, maxY=${maxY}, height=${maxY - minY + 1}`);
    }
}
