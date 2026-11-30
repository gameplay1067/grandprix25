function normalizeKey(key) {
    return key === ' ' ? ' ' : key.toLowerCase();
}
/** Owns keyboard state and releases all keys whenever the window loses focus. */
export class InputManager {
    state = {
        accelerate: false,
        brake: false,
        left: false,
        right: false,
        drift: false,
        nitro: false,
    };
    attached = false;
    callbacks = {};
    handleKeyDown = (event) => {
        const key = normalizeKey(event.key);
        if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
            event.preventDefault();
        }
        this.state[key] = true;
        const bindings = this.callbacks.readBindings?.() ?? window.__UR_SETTINGS__?.read() ?? {};
        for (const [action, boundKey] of Object.entries(bindings)) {
            if (boundKey && normalizeKey(boundKey) === key) {
                this.state[action] = true;
            }
        }
        switch (key) {
            case 'escape':
                this.callbacks.onEscape?.();
                break;
            case 'c':
                this.callbacks.onCameraChange?.();
                break;
            case 'r':
                this.callbacks.onResetVehicle?.();
                break;
            case 'f3':
                this.callbacks.onTogglePerformance?.();
                break;
        }
    };
    handleKeyUp = (event) => {
        const key = normalizeKey(event.key);
        this.state[key] = false;
        const bindings = this.callbacks.readBindings?.() ?? window.__UR_SETTINGS__?.read() ?? {};
        for (const [action, boundKey] of Object.entries(bindings)) {
            if (boundKey && normalizeKey(boundKey) === key) {
                this.state[action] = false;
            }
        }
    };
    handleFocusLost = () => {
        this.clear();
        this.callbacks.onFocusLost?.();
    };
    handleVisibilityChange = () => {
        if (document.hidden)
            this.handleFocusLost();
    };
    attach(callbacks = {}) {
        if (this.attached)
            return;
        this.callbacks = callbacks;
        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);
        window.addEventListener('blur', this.handleFocusLost);
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        this.attached = true;
    }
    clear() {
        for (const key of Object.keys(this.state))
            this.state[key] = false;
    }
    dispose() {
        if (!this.attached)
            return;
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
        window.removeEventListener('blur', this.handleFocusLost);
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        this.clear();
        this.callbacks = {};
        this.attached = false;
    }
}
//# sourceMappingURL=InputManager.js.map