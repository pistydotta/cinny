import { quantize } from './controls';
import { Input, NO_INPUT } from './engine/types';

export type TouchAction = 'sprint' | 'pass' | 'shoot' | 'through' | 'lob';
export type TouchControl = TouchAction | 'stick';

// Each finger owns one control until release, even when it slides outside the button.
export class TouchPad {
  private fingers = new Map<number, TouchControl>();

  private taps = new Set<TouchAction>();

  held = { ...NO_INPUT };

  press(id: number, control: TouchControl): boolean {
    if (this.fingers.has(id) || [...this.fingers.values()].includes(control)) return false;
    this.fingers.set(id, control);
    if (control !== 'stick') {
      this.held[control] = true;
      this.taps.add(control);
    }
    return true;
  }

  move(id: number, x: number, z: number): void {
    if (this.fingers.get(id) !== 'stick') return;
    [this.held.mx, this.held.mz] = quantize(x, z);
  }

  release(id: number, cancelled = false): void {
    const control = this.fingers.get(id);
    if (!control) return;
    this.fingers.delete(id);
    if (control === 'stick') {
      this.held.mx = 0;
      this.held.mz = 0;
    } else {
      this.held[control] = false;
      if (cancelled) this.taps.delete(control);
    }
  }

  // A tap between ticks must reach the engine even on a fast display or a stalled connection.
  input(): Input | undefined {
    if (!this.fingers.size && !this.taps.size) return undefined;
    const input = { ...this.held };
    this.taps.forEach((action) => {
      input[action] = true;
    });
    return input;
  }

  sent(): void {
    this.taps.clear();
  }

  clear(): void {
    this.fingers.clear();
    this.taps.clear();
    this.held = { ...NO_INPUT };
  }
}
