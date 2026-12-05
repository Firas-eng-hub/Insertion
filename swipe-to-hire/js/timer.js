"use strict";

SwipeToHire.Clock = class {
  frame = 0;
  deadline = null;
  onTick = null;

  start(milliseconds, onTick) {
    this.stop();
    this.deadline = performance.now() + milliseconds;
    this.onTick = onTick;
    this.frame = requestAnimationFrame(this.tick);
  }

  tick = () => {
    const remaining = this.remaining();
    if (remaining === 0) {
      const onTick = this.onTick;
      this.stop();
      onTick(0);
      return;
    }
    this.onTick(remaining);
    if (this.deadline !== null) this.frame = requestAnimationFrame(this.tick);
  };

  remaining() {
    return this.deadline === null ? 0 : Math.max(0, this.deadline - performance.now());
  }

  stop() {
    const remaining = this.remaining();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.deadline = null;
    this.onTick = null;
    return remaining;
  }

  get running() {
    return this.deadline !== null;
  }
};
