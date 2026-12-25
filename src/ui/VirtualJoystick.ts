// Responsive floating virtual touch joystick that appears wherever the thumb lands.

export class VirtualJoystick {
  private readonly base: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private activePointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  private readonly maxRadius = 46;
  private enabled = false;
  private readonly onVector: (x: number, z: number) => void;

  private readonly boundDown: (e: PointerEvent) => void;
  private readonly boundMove: (e: PointerEvent) => void;
  private readonly boundUp: (e: PointerEvent) => void;

  constructor(onVector: (x: number, z: number) => void) {
    this.onVector = onVector;

    this.base = document.createElement('div');
    this.base.className = 'joystick-base';
    this.knob = document.createElement('div');
    this.knob.className = 'joystick-knob';
    this.base.appendChild(this.knob);
    document.body.appendChild(this.base);

    this.boundDown = (e) => this.handleDown(e);
    this.boundMove = (e) => this.handleMove(e);
    this.boundUp = (e) => this.handleUp(e);

    window.addEventListener('pointerdown', this.boundDown, { passive: true });
    window.addEventListener('pointermove', this.boundMove, { passive: true });
    window.addEventListener('pointerup', this.boundUp, { passive: true });
    window.addEventListener('pointercancel', this.boundUp, { passive: true });
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.reset();
  }

  private handleDown(e: PointerEvent): void {
    if (!this.enabled) return;
    // Ignore mouse clicks on desktop; activate for touch/pen
    if (e.pointerType === 'mouse') return;
    // Ignore clicks on UI buttons/modals
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, input, select, .modal-panel')) return;
    if (this.activePointerId !== null) return;

    this.activePointerId = e.pointerId;
    this.originX = e.clientX;
    this.originY = e.clientY;
    this.base.style.display = 'block';
    this.base.style.left = `${this.originX}px`;
    this.base.style.top = `${this.originY}px`;
    this.knob.style.transform = 'translate(0px, 0px)';
    this.onVector(0, 0);
  }

  private handleMove(e: PointerEvent): void {
    if (e.pointerId !== this.activePointerId) return;
    const dx = e.clientX - this.originX;
    const dy = e.clientY - this.originY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(this.maxRadius, dist);
    const nx = dist > 0.001 ? dx / dist : 0;
    const ny = dist > 0.001 ? dy / dist : 0;

    this.knob.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
    this.onVector(nx * (clamped / this.maxRadius), ny * (clamped / this.maxRadius));
  }

  private handleUp(e: PointerEvent): void {
    if (e.pointerId !== this.activePointerId) return;
    this.reset();
  }

  public reset(): void {
    this.activePointerId = null;
    this.base.style.display = 'none';
    this.knob.style.transform = 'translate(0px, 0px)';
    this.onVector(0, 0);
  }

  public dispose(): void {
    window.removeEventListener('pointerdown', this.boundDown);
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
    window.removeEventListener('pointercancel', this.boundUp);
    this.base.remove();
  }
}
