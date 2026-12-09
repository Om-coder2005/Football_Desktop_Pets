const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '../assets-source');
const destDir = path.join(__dirname, '../assets-source/argentina10/celebration');

fs.mkdirSync(destDir, { recursive: true });

const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.png'));

files.sort((a, b) => {
    const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
    const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
    return numA - numB;
});

files.forEach((file, index) => {
    const frameNum = String(index + 1).padStart(3, '0');
    const oldPath = path.join(srcDir, file);
    const newPath = path.join(destDir, `frame-${frameNum}.png`);
    fs.copyFileSync(oldPath, newPath);
});

console.log(`Copied ${files.length} frames to assets-source/argentina10/celebration/frame-001.png .. 100.png`);
