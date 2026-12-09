const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const SOURCE_DIR = path.join(__dirname, '../assets-source');
const files = fs.readdirSync(SOURCE_DIR).filter(f => f.toLowerCase().endsWith('.png'));

files.sort((a, b) => {
    const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
    const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
    return numA - numB;
});

// Sample 15 key frames
const sampleIndices = [0, 5, 10, 15, 20, 25, 30, 40, 50, 55, 60, 70, 80, 90, 99];

sampleIndices.forEach(idx => {
    const file = files[idx];
    const filePath = path.join(SOURCE_DIR, file);
    const data = fs.readFileSync(filePath);
    const png = PNG.sync.read(data);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const alpha = png.data[(png.width * y + x) << 2 + 3];
            if (alpha > 25) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    const centerX = Math.round((minX + maxX) / 2);
    const width = maxX - minX + 1;
    const height = maxY - minY + 1;

    console.log(`Frame ${(idx+1).toString().padStart(3, ' ')}: minX=${minX}, maxX=${maxX}, centerX=${centerX}, width=${width}, minY=${minY}, maxY=${maxY}, height=${height}`);
});
