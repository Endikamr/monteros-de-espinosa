// Unified keyboard and virtual touch joystick input handler.

export interface MoveVector {
  x: number;
  z: number;
  magnitude: number;
}

export class InputManager {
  private readonly keys = new Set<string>();
  private touchX = 0;
  private touchZ = 0;
  private readonly onPauseKey: () => void;
  private readonly onMuteKey: () => void;
  private readonly onCardSelectKey: (idx: number) => void;

  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundBlur: () => void;

  constructor(callbacks: {
    onPause: () => void;
    onMute: () => void;
    onCardSelect: (index: number) => void;
  }) {
    this.onPauseKey = callbacks.onPause;
    this.onMuteKey = callbacks.onMute;
    this.onCardSelectKey = callbacks.onCardSelect;

    this.boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
    this.boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
    this.boundBlur = () => this.keys.clear();

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  private handleKeyDown(e: KeyboardEvent): void {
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

    if (code === 'Escape' || code === 'Space' || code === 'KeyP') {
      if (!e.repeat) this.onPauseKey();
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      this.onMuteKey();
      return;
    }

    if (!e.repeat) {
      if (code === 'Digit1') this.onCardSelectKey(0);
      else if (code === 'Digit2') this.onCardSelectKey(1);
      else if (code === 'Digit3') this.onCardSelectKey(2);
    }

    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  public setTouchVector(x: number, z: number): void {
    this.touchX = x;
    this.touchZ = z;
  }

  public clearKeys(): void {
    this.keys.clear();
    this.touchX = 0;
    this.touchZ = 0;
  }

  public getMoveVector(out: MoveVector): MoveVector {
    let x = 0;
    let z = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;

    if (x === 0 && z === 0) {
      const mag = Math.hypot(this.touchX, this.touchZ);
      if (mag > 0.04) {
        const clamped = Math.min(1, mag);
        out.x = this.touchX / mag * clamped;
        out.z = this.touchZ / mag * clamped;
        out.magnitude = clamped;
        return out;
      }
      out.x = 0;
      out.z = 0;
      out.magnitude = 0;
      return out;
    }

    const len = Math.hypot(x, z);
    out.x = x / len;
    out.z = z / len;
    out.magnitude = 1;
    return out;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
  }
}
