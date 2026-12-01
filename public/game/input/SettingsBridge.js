// @ts-nocheck -- preserved legacy compatibility script; typed API boundaries are defined in adjacent modules.
export function installSettingsBridge() {
    /* ULTIMATE RACING desktop settings bridge: shared by Next.js/Electron and browser fallback. */
    (function () {
        const defaults = { accelerate: 'w', brake: 's', left: 'a', right: 'd', drift: ' ', nitro: 'shift' };
        const labels = { space: 'SPACE', shift: 'SHIFT', control: 'CTRL', alt: 'ALT', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', ' ': 'SPACE' };
        const read = () => { try {
            return { ...defaults, ...JSON.parse(localStorage.getItem('ur_key_bindings') || '{}') };
        }
        catch {
            return { ...defaults };
        } };
        const write = map => { try {
            localStorage.setItem('ur_key_bindings', JSON.stringify(map));
        }
        catch (e) {
            console.warn('Key bindings could not be saved', e);
        } };
        const pretty = k => labels[k] || String(k).toUpperCase();
        const desktop = () => window.ultimateDesktop || window.parent?.ultimateDesktop || null;
        let listening = null;
        function refresh() { const map = read(); Object.keys(defaults).forEach(a => { const el = document.getElementById('keyLabel-' + a); if (el)
            el.textContent = pretty(map[a]); }); const fs = document.getElementById('settingFullscreen'); if (fs) {
            if (desktop()?.isFullscreen)
                desktop().isFullscreen().then(v => { fs.checked = !!v; }).catch(() => { });
            else
                fs.checked = !!document.fullscreenElement;
        } const res = document.getElementById('settingResolution'); if (res) {
            const stored = localStorage.getItem('ur_resolution') || 'auto';
            res.value = [...res.options].some(o => o.value === stored) ? stored : 'auto';
        } }
        const bgm = (() => { let ctx = null, bus = null, timer = null, step = 0, enabled = true, master = (localStorage.getItem('ur_sound_enabled') !== 'false' && localStorage.getItem('ur_sound') !== 'false'), volume = .14, interacted = false; const melody = [0, 7, 12, 7, 3, 10, 15, 10, 0, 7, 14, 7, 5, 12, 17, 12]; const scale = [0, 2, 3, 7, 10, 12, 14, 15, 19, 22, 24, 26, 27, 31, 34, 36]; function init() { if (ctx)
            return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC)
            return; ctx = new AC(); bus = ctx.createGain(); bus.gain.value = 0; bus.connect(ctx.destination); } function note(freq, when, dur, amp, type = 'triangle') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, when); g.gain.setValueAtTime(.0001, when); g.gain.exponentialRampToValueAtTime(Math.max(.0002, amp), when + .025); g.gain.exponentialRampToValueAtTime(.0001, when + dur); o.connect(g); g.connect(bus); o.start(when); o.stop(when + dur + .04); } function tick() { if (!ctx || !enabled || !master)
            return; const t = ctx.currentTime + .035; const n = scale[melody[step % melody.length]]; note(110 * Math.pow(2, n / 12), t, .20, .018, 'triangle'); if (step % 2 === 0)
            note(55 * Math.pow(2, Math.floor(n / 12)), t, .34, .025, 'sine'); step++; } function apply() { if (!ctx || !bus)
            return; const target = enabled && master ? volume : 0; bus.gain.setTargetAtTime(target, ctx.currentTime, .18); } function start() { if (!interacted || !enabled || !master || timer)
            return; init(); if (!ctx)
            return; ctx.resume().catch(() => { }); apply(); tick(); timer = setInterval(tick, 250); } function stop() { if (timer) {
            clearInterval(timer);
            timer = null;
        } } function setEnabled(v) { enabled = !!v; if (enabled && master)
            start();
        else {
            stop();
            apply();
        } } function setMaster(v) { master = !!v; if (master && enabled)
            start();
        else {
            stop();
            apply();
        } } function setVolume(v) { volume = Math.max(0, Math.min(.25, Number(v) || 0)); apply(); } return { start, activate() { interacted = true; start(); }, setEnabled, setMaster, setVolume }; })();
        window.__UR_BGM__ = bgm;
        document.addEventListener('pointerdown', () => bgm.activate(), { once: true });
        document.getElementById('settingMusic')?.addEventListener('change', e => { try {
            localStorage.setItem('ur_music_enabled', String(e.target.checked));
        }
        catch { } ; bgm.setEnabled(e.target.checked); });
        document.getElementById('settingSound')?.addEventListener('change', e => bgm.setMaster(e.target.checked));
        document.getElementById('settingVolume')?.addEventListener('input', e => bgm.setVolume(Number(e.target.value) * .19));
        document.getElementById('soundBtn')?.addEventListener('click', () => setTimeout(() => { const enabled = localStorage.getItem('ur_sound_enabled') !== 'false' && localStorage.getItem('ur_sound') !== 'false'; bgm.setMaster(enabled); }, 0));
        document.getElementById('exportErrorLog')?.addEventListener('click', () => { const rows = window.__UR_ERROR_LOG__ || []; const blob = new Blob([JSON.stringify({ game: 'ULTIMATE RACING', version: '2.2.0', exportedAt: new Date().toISOString(), errors: rows }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'ultimate-racing-error-log.json'; a.click(); URL.revokeObjectURL(url); });
        window.__UR_RENDER_ACHIEVEMENTS__ = () => { let stats = {}; try {
            stats = JSON.parse(localStorage.getItem('ur_race_stats') || '{}');
        }
        catch { } ; let records = 0; for (let i = 0; i < 20; i++) {
            try {
                if (Number(localStorage.getItem('ur_best_track_' + i) || 0) > 0)
                    records++;
            }
            catch { }
        } ; const items = [['첫 완주', '레이스 1회 완주', Number(stats.races || 0) >= 1], ['레이싱 베테랑', '레이스 10회 완주', Number(stats.races || 0) >= 10], ['첫 우승', 'AI 그랑프리 우승', Number(stats.wins || 0) >= 1], ['포디엄 피니시', 'AI 그랑프리 TOP 3', Number(stats.podiums || 0) >= 1], ['기록 수집가', '서로 다른 트랙 5개 기록', records >= 5], ['월드 투어', '20개 트랙 모두 기록 등록', records >= 20]]; return items.map(([name, desc, ok]) => `<div class="achievement-card ${ok ? 'unlocked' : 'locked'}"><b>${ok ? '✦' : '◇'} ${name}</b><small>${desc} · ${ok ? '달성 완료' : '잠김'}</small></div>`).join(''); };
        window.__UR_SETTINGS__ = { defaults, read, pretty, refresh, get listening() { return listening; } };
        document.querySelectorAll('[data-bind-action]').forEach(btn => btn.addEventListener('click', () => { listening = btn.dataset.bindAction; document.querySelectorAll('[data-bind-action]').forEach(b => b.classList.toggle('listening', b === btn)); btn.querySelector('kbd').textContent = '키 입력…'; }));
        window.addEventListener('keydown', e => {
            if (!listening)
                return;
            e.preventDefault();
            e.stopImmediatePropagation();
            const k = e.key === ' ' ? ' ' : e.key.toLowerCase();
            if (['escape', 'tab'].includes(k)) {
                listening = null;
                document.querySelectorAll('[data-bind-action]').forEach(b => b.classList.remove('listening'));
                refresh();
                return;
            }
            if (['r', 'c', 'f3', 'f11'].includes(k)) {
                const toast = document.getElementById('toast');
                if (toast) {
                    toast.textContent = 'R / C / F3 / F11 키는 시스템 조작용으로 예약돼 있어';
                    toast.classList.add('show');
                    setTimeout(() => toast.classList.remove('show'), 1600);
                }
                return;
            }
            const map = read();
            const duplicate = Object.keys(map).find(a => a !== listening && map[a] === k);
            if (duplicate) {
                const old = map[listening];
                map[duplicate] = old;
            }
            map[listening] = k;
            write(map);
            listening = null;
            document.querySelectorAll('[data-bind-action]').forEach(b => b.classList.remove('listening'));
            refresh();
            const toast = document.getElementById('toast');
            if (toast) {
                toast.textContent = '키 설정 저장 완료';
                toast.classList.add('show');
                setTimeout(() => toast.classList.remove('show'), 1400);
            }
        }, true);
        document.getElementById('settingResolution')?.addEventListener('change', async (e) => { const v = e.target.value; try {
            localStorage.setItem('ur_resolution', v);
        }
        catch { } ; if (v !== 'auto') {
            const [w, h] = v.split('x').map(Number);
            if (desktop()?.setResolution) {
                await desktop().setResolution(w, h);
            }
            else {
                window.__UR_RENDER_SCALE__ = Math.min(1, Math.sqrt((w * h) / (Math.max(1, innerWidth * innerHeight))));
                window.dispatchEvent(new Event('resize'));
            }
        }
        else {
            window.__UR_RENDER_SCALE__ = 1;
            if (desktop()?.setResolution)
                await desktop().setResolution(0, 0);
            window.dispatchEvent(new Event('resize'));
        } });
        document.getElementById('settingFullscreen')?.addEventListener('change', async (e) => { try {
            if (desktop()?.setFullscreen)
                await desktop().setFullscreen(e.target.checked);
            else if (e.target.checked)
                await document.documentElement.requestFullscreen();
            else if (document.fullscreenElement)
                await document.exitFullscreen();
        }
        catch (err) {
            console.warn('Fullscreen change failed', err);
            e.target.checked = !!document.fullscreenElement;
        } });
        document.addEventListener('fullscreenchange', refresh);
        document.addEventListener('DOMContentLoaded', refresh);
        bgm.setEnabled(localStorage.getItem('ur_music_enabled') !== 'false');
        bgm.setVolume(Number(localStorage.getItem('ur_volume') || .75) * .19);
        refresh();
    })();
}
//# sourceMappingURL=SettingsBridge.js.map