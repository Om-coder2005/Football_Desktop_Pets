class AnimationPlayer {
    constructor({ name, frames = [], fps = 20, loop = false, onComplete = null }) {
        this.name = name;
        this.frames = frames;
        this.fps = fps;
        this.loop = loop;
        this.onComplete = onComplete;

        this.currentFrameIndex = 0;
        this.isPlaying = false;
        this.lastFrameTime = 0;
    }

    setFrames(frames) {
        this.frames = frames;
    }

    play() {
        this.isPlaying = true;
        this.lastFrameTime = performance.now();
    }

    pause() {
        this.isPlaying = false;
    }

    stop() {
        this.isPlaying = false;
        this.currentFrameIndex = 0;
    }

    update(timestamp) {
        if (!this.isPlaying || this.frames.length === 0) return;

        const interval = 1000 / this.fps;
        const elapsed = timestamp - this.lastFrameTime;

        if (elapsed >= interval) {
            this.lastFrameTime = timestamp - (elapsed % interval);
            
            if (this.currentFrameIndex < this.frames.length - 1) {
                this.currentFrameIndex++;
            } else {
                if (this.loop) {
                    this.currentFrameIndex = 0;
                } else {
                    this.isPlaying = false;
                    if (typeof this.onComplete === 'function') {
                        this.onComplete();
                    }
                }
            }
        }
    }

    getCurrentFrame() {
        if (this.frames.length === 0) return null;
        return this.frames[this.currentFrameIndex];
    }
}

window.AnimationPlayer = AnimationPlayer;
