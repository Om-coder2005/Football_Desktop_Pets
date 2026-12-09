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

// Frame 1 is neutral pose - character alone with no GOAT text or particles!
const frame1Data = fs.readFileSync(path.join(SOURCE_DIR, files[0]));
const frame1Png = PNG.sync.read(frame1Data);

let f1MinX = Infinity, f1MaxX = -Infinity, f1MinY = Infinity, f1MaxY = -Infinity;

for (let y = 0; y < frame1Png.height; y++) {
    for (let x = 0; x < frame1Png.width; x++) {
        const alpha = frame1Png.data[(frame1Png.width * y + x) << 2 + 3];
        if (alpha > 25) {
            if (x < f1MinX) f1MinX = x;
            if (x > f1MaxX) f1MaxX = x;
            if (y < f1MinY) f1MinY = y;
            if (y > f1MaxY) f1MaxY = y;
        }
    }
}

const characterCenterX = Math.round((f1MinX + f1MaxX) / 2);
const characterGroundY = f1MaxY;
const characterWidth = f1MaxX - f1MinX + 1;
const characterHeight = f1MaxY - f1MinY + 1;

console.log(`=== Character Anchor from Frame 1 (Neutral Pose) ===`);
console.log(`Character Bounds: X[${f1MinX}..${f1MaxX}] (${characterWidth}px), Y[${f1MinY}..${f1MaxY}] (${characterHeight}px)`);
console.log(`Fixed Character CenterX: ${characterCenterX}`);
console.log(`Fixed Character GroundY: ${characterGroundY}`);

// Now check all 100 frames relative to this fixed character center!
let maxLeftOffset = 0;  // How far left content extends from characterCenterX
let maxRightOffset = 0; // How far right content extends from characterCenterX
let maxTopOffset = 0;   // How far up content extends from characterGroundY
let maxBottomOffset = 0;// How far down content extends from characterGroundY

files.forEach((file, idx) => {
    const filePath = path.join(SOURCE_DIR, file);
    const data = fs.readFileSync(filePath);
    const png = PNG.sync.read(data);

    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const alpha = png.data[(png.width * y + x) << 2 + 3];
            if (alpha > 25) {
                const leftDist = characterCenterX - x;
                const rightDist = x - characterCenterX;
                const topDist = characterGroundY - y;
                const bottomDist = y - characterGroundY;

                if (leftDist > maxLeftOffset) maxLeftOffset = leftDist;
                if (rightDist > maxRightOffset) maxRightOffset = rightDist;
                if (topDist > maxTopOffset) maxTopOffset = topDist;
                if (bottomDist > maxBottomOffset) maxBottomOffset = bottomDist;
            }
        }
    }
});

console.log(`\n=== Symmetric Canvas Dimensions Around Character Center & Baseline ===`);
console.log(`Max extent LEFT of character center: ${maxLeftOffset}px`);
console.log(`Max extent RIGHT of character center: ${maxRightOffset}px`);
console.log(`Max extent ABOVE ground baseline: ${maxTopOffset}px`);
console.log(`Max extent BELOW ground baseline: ${maxBottomOffset}px`);

// To guarantee FIXED character center, symmetric half-width = max(maxLeftOffset, maxRightOffset) + padding
const halfWidth = Math.max(maxLeftOffset, maxRightOffset) + 10;
const canvasFullWidth = halfWidth * 2;
const canvasFullHeight = maxTopOffset + Math.max(0, maxBottomOffset) + 20;

console.log(`\nREQUIRED FIXED ANCHOR RUNTIME CANVAS:`);
console.log(`Full Width: ${canvasFullWidth}px (Character CenterX is EXACTLY at ${halfWidth}px)`);
console.log(`Full Height: ${canvasFullHeight}px (Ground Baseline is EXACTLY at ${canvasFullHeight - 10}px)`);
