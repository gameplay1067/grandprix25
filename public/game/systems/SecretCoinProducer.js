/**
 * 2.2.4 Secret Coin Producer.
 *
 * Hidden developer-style menu: clicking the main-menu coin chip 6 times in a row reveals a "Password"
 * entry; the correct password opens the "secret coin producer" screen, which edits the real game
 * balance (`ur_economy_v1` -> economy.coins) through callbacks supplied by the runtime.
 *
 * All texts in this feature are intentionally fixed English strings and are never routed through i18n.
 */
export const SECRET_CLICK_TARGET = 6;
/** Clicks must follow each other within this gap to count as "in a row" (prevents slow accidental reveals). */
export const SECRET_CLICK_MAX_GAP_MS = 2000;
export const SECRET_PASSWORD = 'incorrect';
export const SECRET_TEXT = Object.freeze({
    menuLabel: 'password',
    passwordTitle: 'password',
    wrongPassword: 'password is incorrect',
    producerTitle: 'secret coin producer',
});
/** Largest balance the producer accepts (well inside Number.MAX_SAFE_INTEGER and JSON-safe). */
export const SECRET_MAX_COINS = 999_999_999;
export const SECRET_QUICK_AMOUNTS = Object.freeze([100, 1000, 10000, 100000]);
/** Whitespace around the input is ignored and comparison is case-insensitive. */
export function normalizeSecretPassword(value) { return String(value ?? '').trim().toLowerCase(); }
export function isSecretPasswordCorrect(value) { return normalizeSecretPassword(value) === SECRET_PASSWORD; }
/** Strict integer parsing: digits only (commas/underscores/spaces allowed as separators). */
export function parseCoinAmount(raw) {
    const text = String(raw ?? '').trim().replace(/[,_\s]/g, '');
    if (text === '')
        return { ok: false, error: 'enter an amount' };
    if (text.startsWith('-'))
        return { ok: false, error: 'negative amounts are not allowed' };
    if (!/^\+?\d+$/.test(text))
        return { ok: false, error: 'amount must be a whole number' };
    const value = Number(text);
    if (!Number.isFinite(value) || !Number.isSafeInteger(value))
        return { ok: false, error: 'amount is out of range' };
    if (value > SECRET_MAX_COINS)
        return { ok: false, error: `amount must be ${SECRET_MAX_COINS.toLocaleString('en-US')} or less` };
    return { ok: true, value };
}
export function applyCoinOperation(balance, op, amount) {
    const before = Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
    if (!Number.isSafeInteger(amount) || amount < 0)
        return { ok: false, before, after: before, error: 'invalid amount' };
    if (op === 'add') {
        if (amount === 0)
            return { ok: false, before, after: before, error: 'amount must be greater than 0' };
        const after = before + amount;
        if (after > SECRET_MAX_COINS)
            return { ok: false, before, after: before, error: `balance cannot exceed ${SECRET_MAX_COINS.toLocaleString('en-US')}` };
        return { ok: true, before, after };
    }
    if (op === 'subtract') {
        if (amount === 0)
            return { ok: false, before, after: before, error: 'amount must be greater than 0' };
        if (amount > before)
            return { ok: false, before, after: before, error: 'cannot subtract more than the current balance' };
        return { ok: true, before, after: before - amount };
    }
    if (op === 'set') {
        if (amount > SECRET_MAX_COINS)
            return { ok: false, before, after: before, error: `balance cannot exceed ${SECRET_MAX_COINS.toLocaleString('en-US')}` };
        return { ok: true, before, after: amount };
    }
    return { ok: false, before, after: before, error: 'unknown operation' };
}
/** Counts consecutive clicks; any reset() (other menu, leaving the main menu) starts over. */
export class SecretClickCounter {
    target;
    maxGapMs;
    count = 0;
    last = -Infinity;
    constructor(target = SECRET_CLICK_TARGET, maxGapMs = SECRET_CLICK_MAX_GAP_MS) {
        this.target = target;
        this.maxGapMs = maxGapMs;
    }
    /** Returns true exactly when the click completes the sequence. */
    click(now) {
        if (now - this.last > this.maxGapMs)
            this.count = 0;
        this.last = now;
        this.count += 1;
        if (this.count >= this.target) {
            this.count = 0;
            this.last = -Infinity;
            return true;
        }
        return false;
    }
    reset() { this.count = 0; this.last = -Infinity; }
    get value() { return this.count; }
}
const fmt = (value) => Math.max(0, Math.floor(value)).toLocaleString('en-US');
/** Wire DOM once. Guarded with a flag on the root element so listeners can never be registered twice. */
export function installSecretCoinProducer(doc, host) {
    const root = doc.getElementById('menuScreen');
    const chip = root?.querySelector('[data-coin-chip]') ?? null;
    const entry = doc.getElementById('secretPasswordEntry');
    const form = doc.getElementById('secretPasswordForm');
    const input = doc.getElementById('secretPasswordInput');
    const error = doc.getElementById('secretPasswordError');
    const producer = doc.getElementById('secretCoinScreen');
    if (!root || !chip || !entry || !form || !input || !error || !producer)
        return null;
    if (root.dataset.secretInstalled === '1')
        return null;
    root.dataset.secretInstalled = '1';
    const counter = new SecretClickCounter();
    let unlocked = false;
    const $ = (id) => doc.getElementById(id);
    const current = $('secretCoinCurrent'), before = $('secretCoinBefore'), after = $('secretCoinAfter'), status = $('secretCoinStatus');
    const amountInput = $('secretCoinAmount');
    const hideEntry = () => { entry.hidden = true; entry.setAttribute('aria-hidden', 'true'); };
    hideEntry();
    chip.addEventListener('click', event => {
        event.stopPropagation();
        if (counter.click(performance.now())) {
            entry.hidden = false;
            entry.removeAttribute('aria-hidden');
        }
    });
    // Any other click inside the main menu (another card, profile, background) breaks the sequence.
    root.addEventListener('click', event => {
        const target = event.target;
        if (target && (chip.contains(target) || entry.contains(target)))
            return;
        counter.reset();
    });
    entry.addEventListener('click', event => { event.stopPropagation(); counter.reset(); hideEntry(); host.navigate('secretPassword'); });
    const setError = (text) => { error.textContent = text; error.hidden = text === ''; };
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (isSecretPasswordCorrect(input.value)) {
            unlocked = true;
            input.value = '';
            setError('');
            host.navigate('secretCoins');
        }
        else {
            // Fixed English text in every language.
            setError(SECRET_TEXT.wrongPassword);
            input.select();
        }
    });
    input.addEventListener('input', () => { if (!error.hidden)
        setError(''); });
    const show = (b, a, message, isError) => {
        if (before)
            before.textContent = fmt(b);
        if (after)
            after.textContent = fmt(a);
        if (status) {
            status.textContent = message;
            status.dataset.state = isError ? 'error' : 'ok';
        }
    };
    const refresh = () => { if (current)
        current.textContent = fmt(host.getCoins()); };
    const run = (op, raw) => {
        const b = host.getCoins();
        const parsed = parseCoinAmount(raw);
        if (!parsed.ok) {
            show(b, b, parsed.error, true);
            refresh();
            return;
        }
        const result = applyCoinOperation(b, op, parsed.value);
        if (!result.ok) {
            show(result.before, result.before, result.error ?? 'not applied', true);
            refresh();
            return;
        }
        if (!host.setCoins(result.after)) {
            show(b, host.getCoins(), 'save failed - balance unchanged', true);
            refresh();
            return;
        }
        const verb = op === 'add' ? 'added' : op === 'subtract' ? 'subtracted' : 'set';
        show(result.before, host.getCoins(), `${verb}: ${fmt(result.before)} -> ${fmt(host.getCoins())}`, false);
        refresh();
    };
    producer.querySelectorAll('[data-secret-quick]').forEach(button => {
        button.addEventListener('click', () => { host.click?.(); run('add', button.dataset.secretQuick); });
    });
    producer.querySelectorAll('[data-secret-op]').forEach(button => {
        button.addEventListener('click', () => { host.click?.(); run(button.dataset.secretOp, amountInput?.value); });
    });
    return {
        resetMenu() { counter.reset(); hideEntry(); },
        refresh() { refresh(); show(host.getCoins(), host.getCoins(), '', false); },
        preparePasswordScreen() { input.value = ''; setError(''); },
        lock() { unlocked = false; },
        get clicks() { return counter.value; },
        get unlocked() { return unlocked; },
    };
}
//# sourceMappingURL=SecretCoinProducer.js.map