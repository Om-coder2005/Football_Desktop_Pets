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

console.log(`Analyzing ${files.length} raw source frames in assets-source/...`);

const frameAnalysis = [];

files.forEach((file, index) => {
    const filePath = path.join(SOURCE_DIR, file);
    const data = fs.readFileSync(filePath);
    const png = PNG.sync.read(data);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let totalSolidPixels = 0;

    for (let y = 0; y < png.height; y++) {
        for (let x = 0; x < png.width; x++) {
            const idx = (png.width * y + x) << 2;
            const alpha = png.data[idx + 3];
            if (alpha > 25) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
                totalSolidPixels++;
            }
        }
    }

    const centerX = minX !== Infinity ? Math.round((minX + maxX) / 2) : 0;
    const width = minX !== Infinity ? (maxX - minX + 1) : 0;
    const height = minY !== Infinity ? (maxY - minY + 1) : 0;

    frameAnalysis.push({
        frame: index + 1,
        filename: file,
        minX, maxX, minY, maxY,
        centerX, width, height,
        groundY: maxY
    });
});

console.log('Sample Frame Bounds Analysis:');
console.log('Frame 1 (Neutral):', frameAnalysis[0]);
console.log('Frame 10:', frameAnalysis[9]);
console.log('Frame 25:', frameAnalysis[24]);
console.log('Frame 50:', frameAnalysis[49]);
console.log('Frame 75:', frameAnalysis[74]);
console.log('Frame 100:', frameAnalysis[99]);

// Check variation in raw source bounds
const centerXs = frameAnalysis.map(f => f.centerX);
const groundYs = frameAnalysis.map(f => f.groundY);

console.log(`\nRaw Source CenterX range: min=${Math.min(...centerXs)}, max=${Math.max(...centerXs)}, delta=${Math.max(...centerXs) - Math.min(...centerXs)}`);
console.log(`Raw Source GroundY (maxY) range: min=${Math.min(...groundYs)}, max=${Math.max(...groundYs)}, delta=${Math.max(...groundYs) - Math.min(...groundYs)}`);
