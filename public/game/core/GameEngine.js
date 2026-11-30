import { installSettingsBridge } from '../input/SettingsBridge.js';
import { installCanvasFallback } from '../fallback/CanvasFallback.js';
import { installErrorLogger } from './ErrorLogger.js';
import { startMainEngine } from '../runtime/MainEngine.js';
let started = false;
export async function startGameEngine() {
    if (started)
        return;
    started = true;
    installErrorLogger();
    installSettingsBridge();
    installCanvasFallback();
    try {
        await startMainEngine();
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        window.activateUltimateRacingFallback?.(message);
        console.error('[ULTIMATE RACING] Engine startup failed:', error);
    }
}
//# sourceMappingURL=GameEngine.js.map