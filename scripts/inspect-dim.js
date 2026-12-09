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

const sampleFile = path.join(SOURCE_DIR, files[0]);
const data = fs.readFileSync(sampleFile);
const png = PNG.sync.read(data);

console.log(`Source File: ${files[0]}`);
console.log(`Raw Width: ${png.width}, Raw Height: ${png.height}`);
