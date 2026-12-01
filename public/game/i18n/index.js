/**
 * GRANDPRIX 26 — lightweight i18n runtime (since 2.2.2) (no dependencies).
 *
 * Rules (2.2.2 spec):
 * - The first-run default language is always English. Browser/OS language is never auto-detected.
 * - The choice is persisted under its own LocalStorage key and never touches other save data.
 * - An unknown/unsupported stored value falls back to English.
 * - A key missing in the active locale falls back to the English text.
 * - Switching language applies instantly (DOM bindings + listeners), no reload.
 */
import { en } from './locales/en.js';
import { ko } from './locales/ko.js';
import { GAME_INFO, GRID_SIZE } from '../core/GameConfig.js';
export const LANGUAGE_STORAGE_KEY = 'ur_language';
export const DEFAULT_LANGUAGE = 'en';
/** Register new languages here (and add a `locales/<code>.ts` typed as `Catalog`). */
const CATALOGS = { en, ko };
export const SUPPORTED_LANGUAGES = Object.keys(CATALOGS);
const HTML_LANG = { en: 'en', ko: 'ko' };
const DATE_LOCALE = { en: 'en-US', ko: 'ko-KR' };
export function isSupportedLanguage(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CATALOGS, value);
}
export function normalizeLanguage(value) {
    return isSupportedLanguage(value) ? value : DEFAULT_LANGUAGE;
}
function readStoredLanguage() {
    try {
        return normalizeLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
    }
    catch {
        return DEFAULT_LANGUAGE;
    }
}
let currentLanguage = typeof window === 'undefined' ? DEFAULT_LANGUAGE : readStoredLanguage();
const listeners = new Set();
export function getLanguage() {
    return currentLanguage;
}
export function getDateLocale(language = currentLanguage) {
    return DATE_LOCALE[language];
}
export function getLanguageLabel(language) {
    return CATALOGS[language][`language.${language}`] ?? language;
}
function format(template, params) {
    if (!params)
        return template;
    return template.replace(/\{(\w+)\}/g, (match, name) => {
        const value = params[name];
        return value === undefined ? match : String(value);
    });
}
/** Returns true when the key exists in the English base catalog. */
export function hasMessage(key) {
    return Object.prototype.hasOwnProperty.call(en, key);
}
/**
 * Translate a key. Accepts dynamic content keys (e.g. `track.3.desc`); when the key is unknown
 * in the active language the English text is used, and when it is unknown everywhere `fallback`
 * (or the key itself) is returned so that nothing renders as `undefined`.
 */
export function t(key, params, fallback) {
    const active = CATALOGS[currentLanguage];
    const base = en;
    const template = active[key] ?? base[key] ?? fallback ?? key;
    return format(template, params ? { ...GLOBAL_PARAMS, ...params } : GLOBAL_PARAMS);
}
/**
 * 2.2.3a: values every message may reference without passing them explicitly, so UI text such as
 * "{aiCount} AI rivals · {gridSize}-car grid" always matches the real race configuration.
 */
const GLOBAL_PARAMS = Object.freeze({
    gameName: GAME_INFO.name,
    version: GAME_INFO.version,
    aiCount: GAME_INFO.aiOpponents,
    gridSize: GRID_SIZE,
});
const RESERVED_DATASET_KEYS = new Set(['i18n', 'i18nHtml', 'i18nAttr']);
/** `data-i18n-count="5"` → `{ count: '5' }` so static markup can use placeholders. */
function datasetParams(element) {
    let params;
    for (const [name, value] of Object.entries(element.dataset)) {
        if (!name.startsWith('i18n') || RESERVED_DATASET_KEYS.has(name) || value === undefined)
            continue;
        const param = name.slice(4);
        if (!param)
            continue;
        params ??= {};
        params[param.charAt(0).toLowerCase() + param.slice(1)] = value;
    }
    return params;
}
/** Apply `data-i18n*` bindings to a subtree. */
export function applyTranslations(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((element) => {
        const key = element.dataset.i18n;
        if (key)
            element.textContent = t(key, datasetParams(element));
    });
    root.querySelectorAll('[data-i18n-html]').forEach((element) => {
        // Only trusted catalog strings are used as HTML (static markup like <b>/<br>).
        const key = element.dataset.i18nHtml;
        if (key)
            element.innerHTML = t(key);
    });
    root.querySelectorAll('[data-i18n-attr]').forEach((element) => {
        const spec = element.dataset.i18nAttr ?? '';
        for (const pair of spec.split(',')) {
            const [attribute, key] = pair.split(':').map((part) => part.trim());
            if (attribute && key)
                element.setAttribute(attribute, t(key));
        }
    });
    if (root === document) {
        document.documentElement.lang = HTML_LANG[currentLanguage];
    }
}
function notifyParent(language) {
    try {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'ur:language', language }, window.location.origin === 'null' ? '*' : window.location.origin);
        }
    }
    catch {
        // Cross-origin parents are not required for the game to work.
    }
}
function commitLanguage(language, persist) {
    if (persist) {
        try {
            window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
        }
        catch {
            // Storage may be unavailable (private mode). The in-memory language still applies.
        }
    }
    if (language === currentLanguage)
        return false;
    currentLanguage = language;
    applyTranslations(document);
    for (const listener of listeners) {
        try {
            listener(language);
        }
        catch (error) {
            console.warn('[i18n] language listener failed', error);
        }
    }
    notifyParent(language);
    return true;
}
/** Change the language, persist it and re-render every bound element instantly. */
export function setLanguage(value) {
    const language = normalizeLanguage(value);
    commitLanguage(language, true);
    return language;
}
export function onLanguageChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
let installed = false;
/**
 * Initialise the DOM side once: applies the stored language, repairs an invalid stored value
 * (without touching any other key) and keeps several open windows/frames in sync.
 */
export function installI18n() {
    if (installed)
        return currentLanguage;
    installed = true;
    currentLanguage = readStoredLanguage();
    try {
        const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (stored !== null && !isSupportedLanguage(stored))
            window.localStorage.setItem(LANGUAGE_STORAGE_KEY, DEFAULT_LANGUAGE);
    }
    catch {
        // ignore
    }
    applyTranslations(document);
    window.addEventListener('storage', (event) => {
        if (event.key === LANGUAGE_STORAGE_KEY)
            commitLanguage(normalizeLanguage(event.newValue), false);
    });
    notifyParent(currentLanguage);
    return currentLanguage;
}
/** Catalog key-parity helper used by the QA script. */
export function catalogKeys(language) {
    return Object.keys(CATALOGS[language]);
}
//# sourceMappingURL=index.js.map