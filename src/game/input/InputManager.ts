import type { InputState } from '../types/GameTypes.js';

type InputAction = keyof InputState;
type KeyBindingMap = Partial<Record<InputAction, string>>;

const INPUT_ACTIONS: readonly InputAction[] = [
  'accelerate',
  'brake',
  'left',
  'right',
  'drift',
  'nitro',
];

const DEFAULT_KEY_BINDINGS: Readonly<Record<InputAction, string>> = Object.freeze({
  accelerate: 'w',
  brake: 's',
  left: 'a',
  right: 'd',
  drift: ' ',
  nitro: 'shift',
});

const NAVIGATION_KEYS = new Set([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

export interface InputManagerCallbacks {
  readonly onEscape?: () => void;
  readonly onCameraChange?: () => void;
  readonly onResetVehicle?: () => void;
  readonly onTogglePerformance?: () => void;
  readonly onFocusLost?: () => void;
  readonly readBindings?: () => KeyBindingMap;
}

function normalizeKey(key: string): string {
  if (key === ' ' || key === 'Spacebar' || key.toLowerCase() === 'space') return ' ';
  return key.trim().toLowerCase();
}

/** Converts KeyboardEvent.code into the same tokens used by saved key bindings. */
function normalizeCode(code: string): string {
  if (code === 'Space') return ' ';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'control';
  if (code === 'AltLeft' || code === 'AltRight') return 'alt';
  if (code === 'MetaLeft' || code === 'MetaRight') return 'meta';
  return normalizeKey(code);
}

function eventTokens(event: KeyboardEvent): readonly string[] {
  const tokens = new Set<string>();
  if (event.key) tokens.add(normalizeKey(event.key));
  if (event.code) tokens.add(normalizeCode(event.code));
  return [...tokens].filter(Boolean);
}

function physicalKeyId(event: KeyboardEvent, tokens: readonly string[]): string {
  return event.code || tokens[0] || '';
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (target === null || typeof target !== 'object' || !('tagName' in target)) return false;
  const element = target as HTMLElement;
  const tagName = typeof element.tagName === 'string' ? element.tagName.toLowerCase() : '';
  return tagName === 'input' || tagName === 'textarea' || tagName === 'select' || element.isContentEditable === true;
}

/**
 * Tracks physical keys independently. Actions are derived from all currently
 * pressed keys, so releasing W cannot accidentally clear a still-held D key.
 */
export class InputManager {
  /** Stable object reference read by the fixed-step game loop. */
  public readonly state: InputState = {
    accelerate: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    nitro: false,
  };

  private attached = false;
  private focusLost = false;
  private callbacks: InputManagerCallbacks = {};
  private readonly pressedPhysicalKeys = new Set<string>();
  private readonly tokensByPhysicalKey = new Map<string, readonly string[]>();
  private readonly pressedTokenCounts = new Map<string, number>();

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const tokens = eventTokens(event);
    if (tokens.length === 0) return;

    const bindings = this.readBindings();
    const boundTokens = new Set(
      Object.values(bindings)
        .filter((value): value is string => typeof value === 'string' && value.length > 0)
        .map(normalizeKey),
    );
    const editable = isEditableTarget(event.target);
    if (!editable && (tokens.some(token => boundTokens.has(token)) || tokens.some(token => NAVIGATION_KEYS.has(token)))) {
      event.preventDefault();
    }

    // UI controls retain their native keyboard behavior. The key-up path still
    // removes previously held keys if focus moves into an editable control.
    if (editable) return;

    const physicalId = physicalKeyId(event, tokens);
    const wasPressed = this.pressedPhysicalKeys.has(physicalId);
    if (!wasPressed) {
      this.pressedPhysicalKeys.add(physicalId);
      this.tokensByPhysicalKey.set(physicalId, tokens);
      for (const token of tokens) {
        this.pressedTokenCounts.set(token, (this.pressedTokenCounts.get(token) ?? 0) + 1);
      }
      this.syncActionState(bindings);
    }

    // Key repeat maintains the held state but must not repeat one-shot actions.
    if (wasPressed || event.repeat) return;

    const primaryKey = tokens[0];
    switch (primaryKey) {
      case 'escape': this.callbacks.onEscape?.(); break;
      case 'c': this.callbacks.onCameraChange?.(); break;
      case 'r': this.callbacks.onResetVehicle?.(); break;
      case 'f3': this.callbacks.onTogglePerformance?.(); break;
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const tokens = eventTokens(event);
    if (tokens.length === 0) return;

    const physicalId = physicalKeyId(event, tokens);
    const registeredTokens = this.tokensByPhysicalKey.get(physicalId) ?? tokens;
    if (this.pressedPhysicalKeys.delete(physicalId)) {
      this.tokensByPhysicalKey.delete(physicalId);
      for (const token of registeredTokens) {
        const remaining = (this.pressedTokenCounts.get(token) ?? 1) - 1;
        if (remaining > 0) this.pressedTokenCounts.set(token, remaining);
        else this.pressedTokenCounts.delete(token);
      }
    }
    this.syncActionState(this.readBindings());
  };

  private readonly handleFocusLost = (): void => {
    const shouldNotify = !this.focusLost;
    this.focusLost = true;
    this.clear();
    if (shouldNotify) this.callbacks.onFocusLost?.();
  };

  private readonly handleFocusGained = (): void => {
    this.focusLost = false;
    this.clear();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) this.handleFocusLost();
    else this.handleFocusGained();
  };

  private readBindings(): Record<InputAction, string> {
    let configured: KeyBindingMap | undefined;
    try {
      configured = this.callbacks.readBindings?.()
        ?? (window.__UR_SETTINGS__?.read() as KeyBindingMap | undefined);
    } catch {
      configured = undefined;
    }
    return { ...DEFAULT_KEY_BINDINGS, ...(configured ?? {}) };
  }

  private syncActionState(bindings: Readonly<Record<InputAction, string>>): void {
    for (const action of INPUT_ACTIONS) {
      const binding = normalizeKey(bindings[action] || DEFAULT_KEY_BINDINGS[action]);
      this.state[action] = (this.pressedTokenCounts.get(binding) ?? 0) > 0;
    }
  }

  public attach(callbacks: InputManagerCallbacks = {}): void {
    this.callbacks = callbacks;
    if (this.attached) {
      this.syncActionState(this.readBindings());
      return;
    }

    // Capture phase prevents unrelated bubbling handlers from swallowing a key.
    // SettingsBridge's earlier capture listener intentionally intercepts keys
    // only while the user is rebinding a control.
    window.addEventListener('keydown', this.handleKeyDown, true);
    window.addEventListener('keyup', this.handleKeyUp, true);
    window.addEventListener('blur', this.handleFocusLost);
    window.addEventListener('focus', this.handleFocusGained);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.attached = true;
    this.syncActionState(this.readBindings());
  }

  public clear(): void {
    this.pressedPhysicalKeys.clear();
    this.tokensByPhysicalKey.clear();
    this.pressedTokenCounts.clear();
    for (const action of INPUT_ACTIONS) this.state[action] = false;
  }

  public get pressedKeyCount(): number {
    return this.pressedPhysicalKeys.size;
  }

  public dispose(): void {
    if (this.attached) {
      window.removeEventListener('keydown', this.handleKeyDown, true);
      window.removeEventListener('keyup', this.handleKeyUp, true);
      window.removeEventListener('blur', this.handleFocusLost);
      window.removeEventListener('focus', this.handleFocusGained);
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.clear();
    this.callbacks = {};
    this.attached = false;
    this.focusLost = false;
  }
}
