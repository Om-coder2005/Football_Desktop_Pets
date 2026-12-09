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

// Frame 1 to 5 are neutral/initial standing poses before effects trigger
let totalCenterX = 0;
let totalGroundY = 0;
const count = 5;

for (let i = 0; i < count; i++) {
    const data = fs.readFileSync(path.join(SOURCE_DIR, files[i]));
    const png = PNG.sync.read(data);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const idx = (png.width * y + x) << 2;
            if (png.data[idx + 3] > 25) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    const cX = Math.round((minX + maxX) / 2);
    totalCenterX += cX;
    totalGroundY += maxY;
    console.log(`Frame ${i+1}: character X[${minX}..${maxX}] -> CenterX=${cX}, GroundY=${maxY}`);
}

const characterCenterX = Math.round(totalCenterX / count);
const characterGroundY = Math.round(totalGroundY / count);

console.log(`\n=== DEDICATED CHARACTER ANCHOR ===`);
console.log(`Character CenterX: ${characterCenterX}`);
console.log(`Character GroundY (Baseline): ${characterGroundY}`);

// Now calculate maximum extents across ALL 100 frames relative to (characterCenterX, characterGroundY)
let maxLeft = 0;
let maxRight = 0;
let maxAbove = 0;
let maxBelow = 0;

files.forEach((file, index) => {
    const data = fs.readFileSync(path.join(SOURCE_DIR, file));
    const png = PNG.sync.read(data);

    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const idx = (png.width * y + x) << 2;
            if (png.data[idx + 3] > 25) {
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

console.log(`\n=== MAXIMUM VISUAL EXTENTS ACROSS ALL 100 FRAMES ===`);
console.log(`Max Extent Left: ${maxLeft}px`);
console.log(`Max Extent Right: ${maxRight}px`);
console.log(`Max Extent Above Baseline: ${maxAbove}px`);
console.log(`Max Extent Below Baseline: ${maxBelow}px`);

// SYMMETRIC CANVAS:
// To ensure Character CenterX is EXACTLY at the horizontal center of the runtime canvas:
const halfCanvasWidth = Math.max(maxLeft, maxRight) + 15;
const rawCanvasWidth = halfCanvasWidth * 2;
const rawCanvasHeight = maxAbove + Math.max(0, maxBelow) + 20;
const groundBaselineYInCanvas = rawCanvasHeight - 10 - Math.max(0, maxBelow);

console.log(`\n=== RECOMMENDED UNIFORM CANVAS METRICS (Raw 3840x2160 Space) ===`);
console.log(`Raw Canvas Width: ${rawCanvasWidth}px`);
console.log(`Raw Canvas Height: ${rawCanvasHeight}px`);
console.log(`Character CenterX in Canvas: ${halfCanvasWidth}px (EXACTLY 50% CENTER)`);
console.log(`Ground Baseline Y in Canvas: ${groundBaselineYInCanvas}px`);
