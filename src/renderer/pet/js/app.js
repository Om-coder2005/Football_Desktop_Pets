document.addEventListener('DOMContentLoaded', async () => {
    const canvas = document.getElementById('pet-canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    let pet = null;
    let currentFrames = [];
    let currentMeta = null;

    async function loadActivePlayer() {
        if (!window.desktopPet || !window.desktopPet.getActivePlayerAssets) {
            console.error('desktopPet API unavailable');
            return;
        }

        const assetsData = await window.desktopPet.getActivePlayerAssets();
        currentMeta = assetsData.meta;
        const frameUrls = assetsData.frames || [];

        if (!frameUrls.length) return;

        // 1. FAST PATH: Load Frame 1 FIRST so character displays instantly (<10ms)
        const frame1 = new Image();
        await new Promise((resolve) => {
            frame1.onload = () => resolve(frame1);
            frame1.onerror = () => resolve(null);
            frame1.src = frameUrls[0];
        });

        // Initialize or update Pet instance with Frame 1
        if (!pet) {
            pet = new window.Pet(canvas, currentMeta);
        } else {
            if (pet.currentActivity) {
                pet.currentActivity.stop();
                pet.currentActivity = null;
            }
            canvas.width = currentMeta.width;
            canvas.height = currentMeta.height;
            pet.meta = currentMeta;
        }

        currentFrames = [frame1];
        pet.setIdleFrame(frame1);

        pet.onPetClicked = () => {
            playCelebration(false);
        };

        // Instantly signal main process that pet Frame 1 is rendered and ready to show!
        if (window.desktopPet && window.desktopPet.notifyReady) {
            window.desktopPet.notifyReady();
        }

        // 2. BACKGROUND PATH: Asynchronously preload remaining frames for celebration activity
        preloadRemainingFrames(frameUrls);
    }

    function preloadRemainingFrames(frameUrls) {
        const remainingPromises = [];
        const frames = [currentFrames[0]];

        for (let i = 1; i < frameUrls.length; i++) {
            const img = new Image();
            const promise = new Promise((resolve) => {
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
            });
            img.src = frameUrls[i];
            frames.push(img);
            remainingPromises.push(promise);
        }

        Promise.all(remainingPromises).then(() => {
            currentFrames = frames;
            console.log(`[PetRenderer] Preloaded all ${frames.length} frames in background.`);
        });
    }

    function playCelebration(loop = false) {
        if (!pet || !currentFrames.length) return;
        const celebration = new window.CelebrationActivity(currentFrames, {
            fps: currentMeta?.fps || 20,
            loop: loop,
            onComplete: () => {
                console.log('GOAT Celebration playback complete.');
            }
        });
        pet.setActivity(celebration);
    }

    // 1. Initial Load of Active Player
    await loadActivePlayer();

    // 2. Alpha Pixel Hit-Testing for Click-Through Pass-Through (RAF Coalesced)
    let lastIgnoreState = null;
    let pendingMousePos = null;
    let hitTestRafId = null;

    function processHitTest() {
        hitTestRafId = null;
        if (!pendingMousePos) return;

        const { clientX, clientY } = pendingMousePos;
        pendingMousePos = null;

        const rect = canvas.getBoundingClientRect();
        const x = Math.floor(clientX - rect.left);
        const y = Math.floor(clientY - rect.top);

        let isOverOpaquePixel = false;

        if (x >= 0 && x < canvas.width && y >= 0 && y < canvas.height) {
            try {
                const pixel = ctx.getImageData(x, y, 1, 1).data;
                const alpha = pixel[3];
                isOverOpaquePixel = alpha > 10;
            } catch (err) {
                isOverOpaquePixel = true;
            }
        }

        const shouldIgnore = !isOverOpaquePixel;

        if (shouldIgnore !== lastIgnoreState) {
            lastIgnoreState = shouldIgnore;
            if (window.desktopPet && window.desktopPet.setIgnoreMouseEvents) {
                window.desktopPet.setIgnoreMouseEvents(shouldIgnore, { forward: true });
            }
        }
    }

    window.addEventListener('mousemove', (e) => {
        pendingMousePos = { clientX: e.clientX, clientY: e.clientY };
        if (!hitTestRafId) {
            hitTestRafId = requestAnimationFrame(processHitTest);
        }
    });

    window.addEventListener('mouseleave', () => {
        if (hitTestRafId) {
            cancelAnimationFrame(hitTestRafId);
            hitTestRafId = null;
        }
        pendingMousePos = null;
        if (lastIgnoreState !== true) {
            lastIgnoreState = true;
            if (window.desktopPet && window.desktopPet.setIgnoreMouseEvents) {
                window.desktopPet.setIgnoreMouseEvents(true, { forward: true });
            }
        }
    });

    // 3. Right-Click Context Menu Trigger
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();

        const rect = canvas.getBoundingClientRect();
        const x = Math.floor(e.clientX - rect.left);
        const y = Math.floor(e.clientY - rect.top);

        if (x >= 0 && x < canvas.width && y >= 0 && y < canvas.height) {
            try {
                const pixel = ctx.getImageData(x, y, 1, 1).data;
                if (pixel[3] > 10) {
                    if (window.desktopPet && window.desktopPet.showContextMenu) {
                        window.desktopPet.showContextMenu();
                    }
                }
            } catch (err) {
                if (window.desktopPet && window.desktopPet.showContextMenu) {
                    window.desktopPet.showContextMenu();
                }
            }
        }
    });

    // 4. System Tray Commands
    if (window.desktopPet && window.desktopPet.onTrayCommand) {
        window.desktopPet.onTrayCommand((command) => {
            switch (command) {
                case 'celebrate':
                    playCelebration(false);
                    break;
                case 'pause':
                    if (pet && pet.currentActivity) pet.currentActivity.pause();
                    break;
                case 'resume':
                    if (pet && pet.currentActivity) pet.currentActivity.resume();
                    break;
            }
        });
    }

    // 5. Dynamic Player Reloading IPC Handler
    if (window.desktopPet && window.desktopPet.onReloadPlayer) {
        window.desktopPet.onReloadPlayer(async ({ playerId }) => {
            console.log(`[PetRenderer] Switching active player to: ${playerId}`);
            await loadActivePlayer();
        });
    }

    // 6. Main Renderer Loop
    function loop(timestamp) {
        if (pet) {
            pet.render(timestamp);
        }
        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
});
