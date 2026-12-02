// STARFALL HARVEST — keyboard, mouse and touch input.
// One clear job: turn raw device events into one clean input state the
// game loop reads every frame.
'use strict';

const Input = {
  left: false,
  right: false,
  fire: false,
  mouseX: null, // canvas x the pointer wants, or null when keyboard drives
  mouseDown: false,
  enterPressed: false,
  pausePressed: false,
  mutePressed: false,
  restartPressed: false,
  anyGesture: false,

  attach(canvas) {
    const markGesture = () => { Input.anyGesture = true; };
    window.addEventListener('keydown', (e) => {
      markGesture();
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') Input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') Input.right = true;
      if (e.code === 'Space') { Input.fire = true; Input._spaceHeld = true; e.preventDefault(); }
      if (e.code === 'Enter') Input.enterPressed = true;
      if (e.code === 'KeyP') Input.pausePressed = true;
      if (e.code === 'KeyM') Input.mutePressed = true;
      if (e.code === 'KeyR') Input.restartPressed = true;
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') Input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') Input.right = false;
      if (e.code === 'Space') { Input.fire = false; Input._spaceHeld = false; }
    });
    const pointerMove = (e) => {
      markGesture();
      const rect = canvas.getBoundingClientRect();
      Input.mouseX = ((e.clientX - rect.left) / rect.width) * CFG.W;
    };
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointerdown', (e) => {
      markGesture();
      pointerMove(e);
      Input.mouseDown = true;
      Input.fire = true;
    });
    window.addEventListener('pointerup', () => {
      Input.mouseDown = false;
      if (!Input._spaceHeld) Input.fire = false;
    });
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    window.addEventListener('blur', () => {
      Input.left = false;
      Input.right = false;
      Input.fire = false;
      Input.mouseDown = false;
    });
  },

  // Edge-triggered keys are consumed by the game once per frame.
  consumeEnter() {
    const v = Input.enterPressed;
    Input.enterPressed = false;
    return v;
  },
  consumePause() {
    const v = Input.pausePressed;
    Input.pausePressed = false;
    return v;
  },
  consumeMute() {
    const v = Input.mutePressed;
    Input.mutePressed = false;
    return v;
  },
  consumeRestart() {
    const v = Input.restartPressed;
    Input.restartPressed = false;
    return v;
  }
};
