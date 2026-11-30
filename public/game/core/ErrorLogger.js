export function installErrorLogger() {
    const errorLog = [];
    window.__UR_ERROR_LOG__ = errorLog;
    window.addEventListener('error', e => { const row = { time: new Date().toISOString(), type: 'error', message: e.message || 'Unknown error', source: e.filename || '', line: e.lineno || 0 }; errorLog.push(row); (window.ultimateDesktop || window.parent?.ultimateDesktop)?.log?.('error', row); console.error('[ULTIMATE RACING]', row); });
    window.addEventListener('unhandledrejection', e => { const row = { time: new Date().toISOString(), type: 'unhandledrejection', message: String(e.reason?.stack || e.reason || 'Unknown rejection') }; errorLog.push(row); (window.ultimateDesktop || window.parent?.ultimateDesktop)?.log?.('error', row); console.error('[ULTIMATE RACING]', row); });
}
//# sourceMappingURL=ErrorLogger.js.map