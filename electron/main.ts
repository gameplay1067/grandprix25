import { app, BrowserWindow, ipcMain, screen, shell, protocol } from 'electron';
import type { IpcMainEvent } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

interface ResolutionRequest { readonly width?: number; readonly height?: number; }
interface DesktopLogRequest { readonly level?: string; readonly payload?: unknown; }
// 2.2.3a rebrand: the display name is now GRANDPRIX 26, but a packaged app's userData folder is derived from
// productName. Keep the pre-rename folder so LocalStorage saves (coins, cars, records, settings) are preserved.
const LEGACY_PACKAGED_USER_DATA_DIR = 'ULTIMATE RACING';
if (app.isPackaged) app.setPath('userData', path.join(app.getPath('appData'), LEGACY_PACKAGED_USER_DATA_DIR));
protocol.registerSchemesAsPrivileged([{ scheme: 'ur', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

const DEFAULT_SIZE = Object.freeze({ width: 1600, height: 900 });
const STATIC_ROOT = path.resolve(__dirname, '..', 'out');
let mainWindow: BrowserWindow | null = null;

function logDirectory(): string { return path.join(app.getPath('userData'), 'logs'); }
function writeLog(level: string, payload: unknown): void {
  try {
    fs.mkdirSync(logDirectory(), { recursive: true });
    fs.appendFileSync(
      path.join(logDirectory(), 'ultimate-racing.log'),
      `${new Date().toISOString()} [${level}] ${JSON.stringify(payload)}\n`,
      'utf8',
    );
  } catch (error) {
    console.error('Could not write game log:', error);
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    ...DEFAULT_SIZE,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: '#050914',
    autoHideMenuBar: true,
    title: 'GRANDPRIX 26',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());
  void mainWindow.loadURL('ur://app/index.html');
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  // Electron 38: the first argument carries the message details (the positional level/message arguments are deprecated).
  mainWindow.webContents.on('console-message', details => {
    if (details.level === 'warning' || details.level === 'error') {
      writeLog('renderer-console', { level: details.level, message: details.message, line: details.lineNumber });
    }
  });
  mainWindow.webContents.on('render-process-gone', (_event, details) => writeLog('render-process-gone', details));
  mainWindow.on('unresponsive', () => writeLog('window-unresponsive', {}));
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('ur:set-resolution', (_event, request: ResolutionRequest) => {
  if (!mainWindow) return false;
  const { width, height } = request ?? {};
  if (!width || !height) {
    mainWindow.setSize(DEFAULT_SIZE.width, DEFAULT_SIZE.height);
    mainWindow.center();
    return true;
  }
  const display = screen.getDisplayMatching(mainWindow.getBounds());
  const area = display.workAreaSize;
  const nextWidth = Math.max(1024, Math.min(Number(width) || DEFAULT_SIZE.width, area.width));
  const nextHeight = Math.max(640, Math.min(Number(height) || DEFAULT_SIZE.height, area.height));
  mainWindow.setSize(nextWidth, nextHeight);
  mainWindow.center();
  return true;
});

ipcMain.handle('ur:set-fullscreen', (_event, enabled: unknown) => {
  if (!mainWindow) return false;
  mainWindow.setFullScreen(Boolean(enabled));
  return mainWindow.isFullScreen();
});
ipcMain.handle('ur:is-fullscreen', () => Boolean(mainWindow?.isFullScreen()));
ipcMain.on('ur:log', (_event: IpcMainEvent, request: DesktopLogRequest) => {
  writeLog(request?.level || 'info', request?.payload ?? {});
});

app.whenReady().then(async () => {
  await protocol.handle('ur', async request => {
    try {
      const requestUrl = new URL(request.url);
      const decodedPath = decodeURIComponent(requestUrl.pathname || '/index.html');
      const candidate = path.resolve(STATIC_ROOT, `.${decodedPath}`);
      const rootPrefix = `${STATIC_ROOT}${path.sep}`;
      if (candidate !== STATIC_ROOT && !candidate.startsWith(rootPrefix)) {
        return new Response('Forbidden', { status: 403 });
      }
      const stat = await fs.promises.stat(candidate);
      const filePath = stat.isDirectory() ? path.join(candidate, 'index.html') : candidate;
      const content = await fs.promises.readFile(filePath);
      const extension = path.extname(filePath).toLowerCase();
      const contentType: Record<string, string> = {
        '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
        '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
        '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
      };
      return new Response(new Uint8Array(content), {
        status: 200,
        headers: { 'Content-Type': contentType[extension] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
  writeLog('startup', { version: app.getVersion(), platform: process.platform });
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => writeLog('shutdown', {}));
process.on('uncaughtException', error => writeLog('uncaughtException', { message: error.stack || error.message }));
process.on('unhandledRejection', error => writeLog('unhandledRejection', { message: String(error) }));
