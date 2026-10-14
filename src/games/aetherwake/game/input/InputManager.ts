export interface ControlState {
  throttleUp: boolean;
  throttleDown: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  ascend: boolean;
  descend: boolean;
  camPanLeft: boolean;
  camPanRight: boolean;
  camPanUp: boolean;
  camPanDown: boolean;
  camReset: boolean;
  firePort: boolean;
  fireStarboard: boolean;
  fireHarpoon: boolean;
  toggleCamera: boolean;
  pause: boolean;
}

export class InputManager {
  private keys: Record<string, boolean> = {};
  private consumedKeys: Record<string, boolean> = {};
  private manualTriggers: Record<string, boolean> = {};

  private lastSample: ControlState | null = null;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  public attach() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('visibilitychange', this.handleBlur);
  }

  public detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('visibilitychange', this.handleBlur);
    this.keys = {};
    this.consumedKeys = {};
    this.manualTriggers = {};
    this.lastSample = null;
  }

  private handleBlur() {
    this.keys = {};
    this.consumedKeys = {};
  }

  /**
   * Programmatically trigger an action (e.g. from HUD buttons)
   */
  public trigger(action: 'firePort' | 'fireStarboard' | 'fireHarpoon' | 'camReset') {
    this.manualTriggers[action] = true;
  }

  private consumeManualTrigger(action: string): boolean {
    if (this.manualTriggers[action]) {
      this.manualTriggers[action] = false;
      return true;
    }
    return false;
  }

  private handleKeyDown(e: KeyboardEvent) {
    // Avoid interfering with browser shortcuts like F12, F5, Ctrl+R
    if (e.key === 'F5' || e.key === 'F12' || (e.ctrlKey && e.key === 'r')) return;

    // Prevent default scrolling for game keys
    if (['Space', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyR', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    this.keys[e.code] = true;
    this.keys[e.key.toLowerCase()] = true;
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys[e.code] = false;
    this.keys[e.key.toLowerCase()] = false;
    this.consumedKeys[e.code] = false;
    this.consumedKeys[e.key.toLowerCase()] = false;
  }

  /**
   * Check if a key was just pressed (edge-triggered)
   */
  public isJustPressed(codeOrKey: string): boolean {
    const isDown = !!(this.keys[codeOrKey] || this.keys[codeOrKey.toLowerCase()]);
    const alreadyConsumed = !!(this.consumedKeys[codeOrKey] || this.consumedKeys[codeOrKey.toLowerCase()]);

    if (isDown && !alreadyConsumed) {
      this.consumedKeys[codeOrKey] = true;
      this.consumedKeys[codeOrKey.toLowerCase()] = true;
      return true;
    }
    return false;
  }

  /**
   * Sample the continuous and edge-triggered inputs for this frame
   */
  public sample(): ControlState {
    const isDown = (key: string, code: string) => !!(this.keys[key] || this.keys[code]);

    // Ship flight controls - purely W/S/A/D and R/F
    const throttleUp = isDown('w', 'KeyW');
    const throttleDown = isDown('s', 'KeyS');
    const turnLeft = isDown('a', 'KeyA');
    const turnRight = isDown('d', 'KeyD');
    const ascend = isDown('r', 'KeyR') || isDown('e', 'KeyE');
    const descend = isDown('f', 'KeyF') || isDown('q', 'KeyQ');

    // Camera panning controls - Arrow keys
    const camPanLeft = isDown('arrowleft', 'ArrowLeft');
    const camPanRight = isDown('arrowright', 'ArrowRight');
    const camPanUp = isDown('arrowup', 'ArrowUp');
    const camPanDown = isDown('arrowdown', 'ArrowDown');
    const camReset = this.isJustPressed('home') || this.isJustPressed('KeyV') || this.consumeManualTrigger('camReset');

    // Firing controls: responds immediately on tap, hold, or UI trigger
    const firePort = this.isJustPressed('j') || this.isJustPressed('KeyJ') || isDown('j', 'KeyJ') || this.consumeManualTrigger('firePort');
    const fireStarboard = this.isJustPressed('k') || this.isJustPressed('KeyK') || isDown('k', 'KeyK') || this.consumeManualTrigger('fireStarboard');
    const fireHarpoon = this.isJustPressed('l') || this.isJustPressed('KeyL') || this.isJustPressed('Space') || this.isJustPressed(' ') || isDown('l', 'KeyL') || isDown(' ', 'Space') || this.consumeManualTrigger('fireHarpoon');
    const toggleCamera = this.isJustPressed('c') || this.isJustPressed('KeyC');
    const pause = this.isJustPressed('Escape') || this.isJustPressed('p') || this.isJustPressed('KeyP');

    const state: ControlState = {
      throttleUp,
      throttleDown,
      turnLeft,
      turnRight,
      ascend,
      descend,
      camPanLeft,
      camPanRight,
      camPanUp,
      camPanDown,
      camReset,
      firePort,
      fireStarboard,
      fireHarpoon,
      toggleCamera,
      pause,
    };

    this.lastSample = state;
    return state;
  }

  /**
   * Return the latest sampled state without consuming new edge triggers
   */
  public getLatestSample(): ControlState {
    if (!this.lastSample) {
      return this.sample();
    }
    return this.lastSample;
  }
}

export const inputManager = new InputManager();
