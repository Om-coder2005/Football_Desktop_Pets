class Pet {
    constructor(canvas, meta) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.meta = meta;

        this.canvas.width = meta.width;
        this.canvas.height = meta.height;

        this.currentActivity = null;
        this.idleFrame = null;
        this.lastRenderedFrame = null;
        this.isStaticIdle = false;

        // Mouse drag tracking state
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.hasMovedFar = false;

        this.setupDragEvents();
    }

    setIdleFrame(frame) {
        this.idleFrame = frame;
        this.isStaticIdle = false;
    }

    setActivity(activity) {
        if (this.currentActivity) {
            this.currentActivity.stop();
        }
        this.currentActivity = activity;
        this.isStaticIdle = false;
        if (this.currentActivity) {
            this.currentActivity.start();
        }
    }

    setupDragEvents() {
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return; // Left click only
            this.isDragging = true;
            this.hasMovedFar = false;
            this.dragStartX = e.screenX;
            this.dragStartY = e.screenY;
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            const deltaX = e.screenX - this.dragStartX;
            const deltaY = e.screenY - this.dragStartY;

            if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
                this.hasMovedFar = true;
            }

            if (deltaX !== 0 || deltaY !== 0) {
                this.dragStartX = e.screenX;
                this.dragStartY = e.screenY;
                
                // Authority is native main process!
                if (window.desktopPet && window.desktopPet.dragWindow) {
                    window.desktopPet.dragWindow(deltaX, deltaY);
                }
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (this.isDragging) {
                this.isDragging = false;
                // If user just clicked without dragging significantly, trigger celebration!
                if (!this.hasMovedFar) {
                    this.onCharacterClick();
                }
            }
        });
    }

    onCharacterClick() {
        if (this.onPetClicked) {
            this.onPetClicked();
        }
    }

    render(timestamp) {
        let frameToRender = null;
        let transform = { offsetX: 0, offsetY: 0, scale: 1, rotation: 0 };
        let isActiveActivity = false;

        if (this.currentActivity && !this.currentActivity.isFinished) {
            this.currentActivity.update(timestamp);
            frameToRender = this.currentActivity.getCurrentFrame();
            transform = this.currentActivity.getTransform();
            isActiveActivity = true;
            this.isStaticIdle = false;
        } else {
            frameToRender = this.idleFrame;
        }

        // Static idle optimization: skip canvas re-clearing & re-drawing if already rendered static idle frame
        if (!isActiveActivity && this.isStaticIdle && this.lastRenderedFrame === frameToRender) {
            return;
        }

        if (frameToRender) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.save();
            
            // Apply activity transform offset if present
            if (transform.offsetX || transform.offsetY || transform.rotation || transform.scale !== 1) {
                this.ctx.translate(transform.offsetX, transform.offsetY);
                if (transform.rotation) this.ctx.rotate(transform.rotation);
                if (transform.scale !== 1) this.ctx.scale(transform.scale, transform.scale);
            }

            this.ctx.drawImage(frameToRender, 0, 0);
            this.ctx.restore();

            this.lastRenderedFrame = frameToRender;
            if (!isActiveActivity) {
                this.isStaticIdle = true;
            }
        }
    }
}

window.Pet = Pet;
