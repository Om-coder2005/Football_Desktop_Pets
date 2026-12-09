class Activity {
    constructor({ name, animationPlayer, transform = { offsetX: 0, offsetY: 0, scale: 1, rotation: 0 }, onComplete = null }) {
        this.name = name;
        this.animationPlayer = animationPlayer;
        this.transform = transform;
        this.onComplete = onComplete;
        this.isFinished = false;

        if (this.animationPlayer) {
            const originalOnComplete = this.animationPlayer.onComplete;
            this.animationPlayer.onComplete = () => {
                this.isFinished = true;
                if (typeof originalOnComplete === 'function') originalOnComplete();
                if (typeof this.onComplete === 'function') this.onComplete();
            };
        }
    }

    start() {
        this.isFinished = false;
        if (this.animationPlayer) {
            this.animationPlayer.play();
        }
    }

    pause() {
        if (this.animationPlayer) {
            this.animationPlayer.pause();
        }
    }

    resume() {
        if (this.animationPlayer) {
            this.animationPlayer.play();
        }
    }

    stop() {
        if (this.animationPlayer) {
            this.animationPlayer.stop();
        }
        this.isFinished = true;
    }

    update(timestamp) {
        if (this.animationPlayer) {
            this.animationPlayer.update(timestamp);
        }
    }

    getCurrentFrame() {
        return this.animationPlayer ? this.animationPlayer.getCurrentFrame() : null;
    }

    getTransform() {
        return this.transform;
    }
}

class CelebrationActivity extends Activity {
    constructor(frames, { fps = 20, loop = false, onComplete = null } = {}) {
        const player = new AnimationPlayer({
            name: 'celebration',
            frames: frames,
            fps: fps,
            loop: loop
        });

        super({
            name: 'celebration',
            animationPlayer: player,
            transform: { offsetX: 0, offsetY: 0, scale: 1, rotation: 0 },
            onComplete: onComplete
        });

        // Vertical displacement compensation metrics:
        // Standing ground baseline is at Y = 236px.
        // During jump frames (frames 27-39, index 26-38), the character in the source sequence
        // rises up to 39px above the baseline. Dampening by 0.65 keeps the jump natural and desktop-friendly.
        this.groundY = 236;
        this.dampeningFactor = 0.65;
        
        this.jumpDisplacements = {
            26: 231, 27: 221, 28: 213, 29: 206, 30: 201,
            31: 198, 32: 197, 33: 197, 34: 198, 35: 202,
            36: 207, 37: 217, 38: 227
        };
    }

    getTransform() {
        if (!this.animationPlayer) return this.transform;

        const frameIdx = this.animationPlayer.currentFrameIndex;
        let offsetY = 0;

        if (this.jumpDisplacements[frameIdx] !== undefined) {
            const shift = this.groundY - this.jumpDisplacements[frameIdx];
            offsetY = Math.round(shift * this.dampeningFactor);
        }

        return {
            offsetX: 0,
            offsetY: offsetY,
            scale: 1,
            rotation: 0
        };
    }
}

window.Activity = Activity;
window.CelebrationActivity = CelebrationActivity;
