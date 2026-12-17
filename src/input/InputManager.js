/**
 * Unified InputManager supporting keyboard (WASD / Arrows / Space / Shift / Esc)
 * as well as virtual touch/pointer inputs so mobile controls plug in seamlessly.
 */
export class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.stingQueued = false;
    this.dashQueued = false;
    this.pauseQueued = false;

    this.lastMoveDir = { x: 1, y: 0 };
    this.virtualMove = { x: 0, y: 0 };
    this.hasVirtualMove = false;

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onBlur = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  handleKeyDown(e) {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (!this.keysDown.has(code)) {
      if (code === 'Space') {
        this.stingQueued = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.dashQueued = true;
      } else if (code === 'Escape' || code === 'KeyP') {
        this.pauseQueued = true;
      }
    }
    this.keysDown.add(code);
  }

  handleKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  handleBlur() {
    this.keysDown.clear();
    this.virtualMove.x = 0;
    this.virtualMove.y = 0;
    this.hasVirtualMove = false;
  }

  setVirtualMove(x, y) {
    const mag = Math.hypot(x, y);
    if (mag > 0.08) {
      const clamped = Math.min(mag, 1);
      this.virtualMove.x = (x / mag) * clamped;
      this.virtualMove.y = (y / mag) * clamped;
      this.hasVirtualMove = true;
    } else {
      this.virtualMove.x = 0;
      this.virtualMove.y = 0;
      this.hasVirtualMove = false;
    }
  }

  triggerVirtualSting() {
    this.stingQueued = true;
  }

  triggerVirtualDash() {
    this.dashQueued = true;
  }

  triggerPause() {
    this.pauseQueued = true;
  }

  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) x -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) x += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) y -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) y += 1;

    if (x === 0 && y === 0 && this.hasVirtualMove) {
      x = this.virtualMove.x;
      y = this.virtualMove.y;
    }

    const len = Math.hypot(x, y);
    if (len > 0.001) {
      const nx = x / len;
      const ny = y / len;
      this.lastMoveDir.x = nx;
      this.lastMoveDir.y = ny;
      const magnitude = Math.min(len, 1);
      return { x: nx * magnitude, y: ny * magnitude, active: true };
    }

    return { x: 0, y: 0, active: false };
  }

  getFacingDirection() {
    return { x: this.lastMoveDir.x, y: this.lastMoveDir.y };
  }

  consumeSting() {
    const val = this.stingQueued;
    this.stingQueued = false;
    return val;
  }

  consumeDash() {
    const val = this.dashQueued;
    this.dashQueued = false;
    return val;
  }

  consumePause() {
    const val = this.pauseQueued;
    this.pauseQueued = false;
    return val;
  }

  clearActionQueues() {
    this.stingQueued = false;
    this.dashQueued = false;
    this.pauseQueued = false;
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
