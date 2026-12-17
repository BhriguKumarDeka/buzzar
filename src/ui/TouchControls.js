/**
 * Mobile virtual joystick and Sting/Dash action buttons wired to InputManager.
 */
export class TouchControls {
  constructor() {
    this.root = document.getElementById('touch-controls');
    this.joystick = document.getElementById('touch-joystick');
    this.knob = document.getElementById('touch-knob');
    this.stingBtn = document.getElementById('touch-sting');
    this.dashBtn = document.getElementById('touch-dash');
  }

  bind(inputMgr) {
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if ((isCoarsePointer || 'ontouchstart' in window) && window.innerWidth <= 1024) {
      this.root.classList.remove('hidden');
    }

    let activeTouchId = null;

    const updateStick = (clientX, clientY) => {
      const rect = this.joystick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      inputMgr.setVirtualMove(dx / maxR, dy / maxR);
    };

    const resetStick = () => {
      activeTouchId = null;
      this.knob.style.transform = 'translate(-50%, -50%)';
      inputMgr.setVirtualMove(0, 0);
    };

    this.joystick.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.root.classList.remove('hidden');
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      updateStick(t.clientX, t.clientY);
    });

    this.joystick.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          updateStick(t.clientX, t.clientY);
        }
      }
    });

    this.joystick.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) resetStick();
      }
    });
    this.joystick.addEventListener('touchcancel', resetStick);

    this.stingBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      inputMgr.triggerVirtualSting();
    });

    this.dashBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      inputMgr.triggerVirtualDash();
    });
  }
}
