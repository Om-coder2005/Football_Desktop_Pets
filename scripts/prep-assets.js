const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const SOURCE_BASE_DIR = path.join(__dirname, '../assets-source');
const RUNTIME_BASE_DIR = path.join(__dirname, '../assets');
const PLAYERS_MANIFEST = path.join(RUNTIME_BASE_DIR, 'players.json');

const ALPHA_THRESHOLD = 25;
const TARGET_HEIGHT = 240;

console.log('--- Step 1: Validating Player Catalog ---');
if (!fs.existsSync(PLAYERS_MANIFEST)) {
    console.error(`Error: Catalog ${PLAYERS_MANIFEST} not found!`);
    process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(PLAYERS_MANIFEST, 'utf8'));
console.log(`Found ${catalog.players.length} registered player(s) in assets/players.json.`);

catalog.players.forEach(player => {
    console.log(`\n========================================`);
    console.log(`Processing Player: ${player.name} (${player.id})`);
    console.log(`========================================`);

    const playerSourceDir = path.join(SOURCE_BASE_DIR, player.id, 'celebration');
    if (!fs.existsSync(playerSourceDir)) {
        console.error(`Error: Source directory ${playerSourceDir} does not exist!`);
        return;
    }

    const files = fs.readdirSync(playerSourceDir).filter(f => f.toLowerCase().endsWith('.png'));
    files.sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
        const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
        return numA - numB;
    });

    if (files.length === 0) {
        console.error(`Error: No PNG frames found in ${playerSourceDir}!`);
        return;
    }

    console.log(`Found ${files.length} frames for ${player.id}.`);

    // Output paths
    const playerRuntimeDir = path.join(RUNTIME_BASE_DIR, player.id);
    const framesOutputDir = path.join(playerRuntimeDir, 'frames');
    const metaOutputFile = path.join(playerRuntimeDir, 'meta.json');
    const previewOutputFile = path.join(playerRuntimeDir, 'preview.png');

    fs.mkdirSync(framesOutputDir, { recursive: true });

    // Inspect Frame 1 for Character Standing Anchor & Ground Baseline
    const f1Data = fs.readFileSync(path.join(playerSourceDir, files[0]));
    const f1Png = PNG.sync.read(f1Data);

    let f1MinX = Infinity, f1MaxX = -Infinity, f1MinY = Infinity, f1MaxY = -Infinity;
    for (let y = 0; y < f1Png.height; y++) {
        for (let x = 0; x < f1Png.width; x++) {
            const idx = (f1Png.width * y + x) * 4;
            if (f1Png.data[idx + 3] > ALPHA_THRESHOLD) {
                if (x < f1MinX) f1MinX = x;
                if (x > f1MaxX) f1MaxX = x;
                if (y < f1MinY) f1MinY = y;
                if (y > f1MaxY) f1MaxY = y;
            }
        }
    }

    const CHARACTER_CENTER_X = Math.round((f1MinX + f1MaxX) / 2);
    const CHARACTER_GROUND_Y = f1MaxY;

    console.log(`Standing Anchor (Frame 1): CenterX=${CHARACTER_CENTER_X}, GroundY=${CHARACTER_GROUND_Y}`);

    // Compute symmetric canvas extents across all frames
    let maxLeftExtent = 0;
    let maxRightExtent = 0;
    let maxAboveExtent = 0;
    let maxBelowExtent = 0;

    const decodedFrames = [];

    files.forEach((file) => {
        const data = fs.readFileSync(path.join(playerSourceDir, file));
        const png = PNG.sync.read(data);
        decodedFrames.push(png);

        for (let y = 0; y < png.height; y++) {
            for (let x = 0; x < png.width; x++) {
                const idx = (png.width * y + x) * 4;
                if (png.data[idx + 3] > ALPHA_THRESHOLD) {
                    const left = CHARACTER_CENTER_X - x;
                    const right = x - CHARACTER_CENTER_X;
                    const above = CHARACTER_GROUND_Y - y;
                    const below = y - CHARACTER_GROUND_Y;

                    if (left > maxLeftExtent) maxLeftExtent = left;
                    if (right > maxRightExtent) maxRightExtent = right;
                    if (above > maxAboveExtent) maxAboveExtent = above;
                    if (below > maxBelowExtent) maxBelowExtent = below;
                }
            }
        }
    });

    const PADDING = 15;
    const maxHalfWidth = Math.max(maxLeftExtent, maxRightExtent) + PADDING;
    const rawCanvasWidth = maxHalfWidth * 2;
    const rawCanvasHeight = maxAboveExtent + Math.max(0, maxBelowExtent) + PADDING * 2;

    const cropOriginX = CHARACTER_CENTER_X - maxHalfWidth;
    const cropOriginY = CHARACTER_GROUND_Y - maxAboveExtent - PADDING;

    const scaleFactor = TARGET_HEIGHT / rawCanvasHeight;
    const TARGET_WIDTH = Math.round(rawCanvasWidth * scaleFactor);

    const targetCharacterCenterX = Math.round(maxHalfWidth * scaleFactor);
    const targetGroundY = Math.round((CHARACTER_GROUND_Y - cropOriginY) * scaleFactor);

    console.log(`Raw Canvas: ${rawCanvasWidth}x${rawCanvasHeight} -> Target Runtime Canvas: ${TARGET_WIDTH}x${TARGET_HEIGHT}`);
    console.log(`Target Character CenterX: ${targetCharacterCenterX}px (50% Center), GroundY: ${targetGroundY}px`);

    // Generate aligned runtime frames
    decodedFrames.forEach((srcPng, index) => {
        const scaledPng = new PNG({ width: TARGET_WIDTH, height: TARGET_HEIGHT });
        scaledPng.data.fill(0);

        // Detect if current source frame is half-resolution relative to Frame 1
        const srcHeight = srcPng.height;
        const refRatio = f1Png.height / srcHeight; // e.g. 1.0 or ~2.06

        for (let y = 0; y < TARGET_HEIGHT; y++) {
            const outRowIdx = TARGET_WIDTH * y;

            const refY = cropOriginY + (y / scaleFactor);
            const srcY = Math.floor(refY / refRatio);

            if (srcY >= 0 && srcY < srcPng.height) {
                for (let x = 0; x < TARGET_WIDTH; x++) {
                    const refX = cropOriginX + (x / scaleFactor);
                    const srcX = Math.floor(refX / refRatio);

                    if (srcX >= 0 && srcX < srcPng.width) {
                        const srcIdx = (srcPng.width * srcY + srcX) * 4;
                        const outIdx = (outRowIdx + x) * 4;

                        scaledPng.data[outIdx] = srcPng.data[srcIdx];
                        scaledPng.data[outIdx + 1] = srcPng.data[srcIdx + 1];
                        scaledPng.data[outIdx + 2] = srcPng.data[srcIdx + 2];
                        scaledPng.data[outIdx + 3] = srcPng.data[srcIdx + 3];
                    }
                }
            }
        }

        const frameNumStr = String(index + 1).padStart(3, '0');
        const frameFileName = `frame-${frameNumStr}.png`;
        fs.writeFileSync(path.join(framesOutputDir, frameFileName), PNG.sync.write(scaledPng));

        // Save preview.png from Frame 1
        if (index === 0) {
            fs.writeFileSync(previewOutputFile, PNG.sync.write(scaledPng));
        }
    });

    const metaData = {
        id: player.id,
        name: player.name,
        frameCount: decodedFrames.length,
        width: TARGET_WIDTH,
        height: TARGET_HEIGHT,
        characterCenterX: targetCharacterCenterX,
        groundY: targetGroundY,
        fps: player.activities?.celebrate?.fps || 20,
        loop: player.activities?.celebrate?.loop || false,
        scaleFactor: scaleFactor
    };

    fs.writeFileSync(metaOutputFile, JSON.stringify(metaData, null, 2));
    console.log(`Saved runtime assets & meta.json for ${player.id}`);
});

console.log('\n--- Asset preparation pipeline complete! ---');
