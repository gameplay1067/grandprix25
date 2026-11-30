import type { InputState } from '../types/GameTypes.js';

type InputAction = keyof InputState;
type KeyBindingMap = Partial<Record<InputAction, string>>;

export interface InputManagerCallbacks {
  readonly onEscape?: () => void;
  readonly onCameraChange?: () => void;
  readonly onResetVehicle?: () => void;
  readonly onTogglePerformance?: () => void;
  readonly onFocusLost?: () => void;
  readonly readBindings?: () => KeyBindingMap;
}

type MutableInputState = InputState & Record<string, boolean>;

function normalizeKey(key: string): string {
  return key === ' ' ? ' ' : key.toLowerCase();
}

/** Owns keyboard state and releases all keys whenever the window loses focus. */
export class InputManager {
  public readonly state: MutableInputState = {
    accelerate: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    nitro: false,
  };

  private attached = false;
  private callbacks: InputManagerCallbacks = {};

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const key = normalizeKey(event.key);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }

    this.state[key] = true;
    const bindings: KeyBindingMap = this.callbacks.readBindings?.() ?? (window.__UR_SETTINGS__?.read() as KeyBindingMap | undefined) ?? {};
    for (const [action, boundKey] of Object.entries(bindings)) {
      if (boundKey && normalizeKey(boundKey) === key) {
        this.state[action] = true;
      }
    }

    switch (key) {
      case 'escape': this.callbacks.onEscape?.(); break;
      case 'c': this.callbacks.onCameraChange?.(); break;
      case 'r': this.callbacks.onResetVehicle?.(); break;
      case 'f3': this.callbacks.onTogglePerformance?.(); break;
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const key = normalizeKey(event.key);
    this.state[key] = false;
    const bindings: KeyBindingMap = this.callbacks.readBindings?.() ?? (window.__UR_SETTINGS__?.read() as KeyBindingMap | undefined) ?? {};
    for (const [action, boundKey] of Object.entries(bindings)) {
      if (boundKey && normalizeKey(boundKey) === key) {
        this.state[action] = false;
      }
    }
  };

  private readonly handleFocusLost = (): void => {
    this.clear();
    this.callbacks.onFocusLost?.();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) this.handleFocusLost();
  };

  public attach(callbacks: InputManagerCallbacks = {}): void {
    if (this.attached) return;
    this.callbacks = callbacks;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleFocusLost);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.attached = true;
  }

  public clear(): void {
    for (const key of Object.keys(this.state)) this.state[key] = false;
  }

  public dispose(): void {
    if (!this.attached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleFocusLost);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.clear();
    this.callbacks = {};
    this.attached = false;
  }
}
