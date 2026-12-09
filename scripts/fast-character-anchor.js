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

const characterCenterX = 1908;
const characterGroundY = 1930;

let maxLeft = 0, maxRight = 0, maxAbove = 0, maxBelow = 0;

const sampleIndices = [0, 9, 19, 29, 39, 49, 59, 69, 79, 89, 99];

sampleIndices.forEach(idx => {
    const data = fs.readFileSync(path.join(SOURCE_DIR, files[idx]));
    const png = PNG.sync.read(data);

    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const alpha = png.data[(png.width * y + x) << 2 + 3];
            if (alpha > 25) {
                const left = characterCenterX - x;
                const right = x - characterCenterX;
                const above = characterGroundY - y;
                const below = y - characterGroundY;

                if (left > maxLeft) maxLeft = left;
                if (right > maxRight) maxRight = right;
                if (above > maxAbove) maxAbove = above;
                if (below > maxBelow) maxBelow = below;
            }
        }
    }
});

console.log(`Max Extent Left of Character CenterX (1908): ${maxLeft}px`);
console.log(`Max Extent Right of Character CenterX (1908): ${maxRight}px`);
console.log(`Max Extent Above Character Baseline (1930): ${maxAbove}px`);
console.log(`Max Extent Below Character Baseline (1930): ${maxBelow}px`);

const maxHalfWidth = Math.max(maxLeft, maxRight) + 20; // 20px padding
const rawWidth = maxHalfWidth * 2;
const rawHeight = maxAbove + Math.max(0, maxBelow) + 30; // 30px padding

console.log(`\nSymmetric Raw Canvas: ${rawWidth} x ${rawHeight}`);
console.log(`Raw Character CenterX: ${maxHalfWidth}px (Exact Center)`);
console.log(`Raw Ground Baseline Y: ${rawHeight - 15 - Math.max(0, maxBelow)}px`);
