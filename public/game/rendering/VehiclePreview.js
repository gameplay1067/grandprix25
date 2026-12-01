const MAX_PIXEL_RATIO = 1.5;
const IDLE_FRAME_MS = 1000 / 30;
const MIN_ZOOM = 0.72;
const MAX_ZOOM = 1.45;
export function isWebGLAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
    }
    catch {
        return false;
    }
}
export class VehiclePreview {
    three;
    messages;
    canvas;
    frame;
    status;
    hint;
    scene;
    camera;
    turntable;
    target = { x: 0, y: 1, z: 0 };
    renderer = null;
    resizeObserver = null;
    host = null;
    model = null;
    modelKey = '';
    stateValue = 'idle';
    rafId = 0;
    lastRenderAt = 0;
    lastTickAt = 0;
    frames = 0;
    width = 0;
    height = 0;
    radius = 6;
    yaw = 0.75;
    pitch = 0.32;
    zoom = 1;
    autoRotate = true;
    dragging = false;
    dragX = 0;
    dragY = 0;
    resumeAutoAt = 0;
    needsRender = true;
    disposed = false;
    constructor(three, messages) {
        this.three = three;
        this.messages = messages;
        this.frame = document.createElement('div');
        this.frame.className = 'vehicle-preview';
        this.frame.dataset.state = 'idle';
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'vehicle-preview-canvas';
        this.canvas.setAttribute('role', 'img');
        this.status = document.createElement('div');
        this.status.className = 'vehicle-preview-status';
        this.status.setAttribute('aria-live', 'polite');
        this.hint = document.createElement('div');
        this.hint.className = 'vehicle-preview-hint';
        this.frame.append(this.canvas, this.status, this.hint);
        this.scene = new three.Scene();
        this.scene.background = new three.Color(0x08121f);
        this.scene.fog = new three.Fog(0x08121f, 22, 60);
        this.camera = new three.PerspectiveCamera(34, 16 / 9, 0.1, 200);
        this.scene.add(new three.HemisphereLight(0xbdeaff, 0x101725, 1.7));
        const key = new three.DirectionalLight(0xffffff, 2.2);
        key.position.set(-6, 11, -8);
        this.scene.add(key);
        const fill = new three.DirectionalLight(0x8fd8ff, 0.8);
        fill.position.set(7, 5, 8);
        this.scene.add(fill);
        const rim = new three.PointLight(0x2fddff, 90, 30, 2);
        rim.position.set(5, 4, 5);
        this.scene.add(rim);
        const floor = new three.Mesh(new three.CircleGeometry(9, 56), new three.MeshStandardMaterial({ color: 0x101d2b, metalness: 0.62, roughness: 0.42 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.03;
        this.scene.add(floor);
        const ring = new three.Mesh(new three.TorusGeometry(6.6, 0.05, 6, 96), new three.MeshBasicMaterial({ color: 0x1ebdda }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.012;
        this.scene.add(ring);
        this.turntable = new three.Group();
        this.scene.add(this.turntable);
        this.canvas.addEventListener('pointerdown', this.onPointerDown);
        this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
        this.canvas.addEventListener('webglcontextlost', this.onContextLost);
        this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);
        document.addEventListener('visibilitychange', this.onVisibilityChange);
        this.refreshMessages();
    }
    get state() {
        return this.stateValue;
    }
    /** Move the single preview canvas into `host` and start rendering while it is visible. */
    attach(host) {
        if (this.disposed)
            return;
        if (this.host !== host) {
            this.detach();
            this.host = host;
            host.appendChild(this.frame);
            if (typeof ResizeObserver !== 'undefined') {
                this.resizeObserver = new ResizeObserver(() => {
                    this.resize();
                    this.needsRender = true;
                });
                this.resizeObserver.observe(host);
            }
        }
        if (!this.ensureRenderer())
            return;
        if (!this.model)
            this.setState('loading');
        this.resize();
        this.needsRender = true;
        this.start();
    }
    /** Stop rendering and release listeners bound to the current host. The context is kept for reuse. */
    detach() {
        this.stop();
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        if (this.frame.parentElement)
            this.frame.parentElement.removeChild(this.frame);
        this.host = null;
        this.endDrag();
    }
    /**
     * Show `source` (one of the player-car variant roots). The clone shares geometry/materials with
     * the main scene, so swapping models never allocates GPU buffers twice.
     */
    setModel(key, source, label) {
        if (this.disposed)
            return;
        if (key === this.modelKey && this.model) {
            this.canvas.setAttribute('aria-label', label);
            return;
        }
        if (this.model)
            this.turntable.remove(this.model);
        const clone = source.clone(true);
        // Root-cause fix #1: variant roots are hidden in the main scene unless equipped.
        clone.visible = true;
        clone.position.set(0, 0, 0);
        clone.rotation.set(0, 0, 0);
        clone.scale.set(1, 1, 1);
        clone.updateMatrixWorld(true);
        const three = this.three;
        const box = new three.Box3().setFromObject(clone);
        if (!box.isEmpty()) {
            const center = box.getCenter(new three.Vector3());
            const sphere = box.getBoundingSphere(new three.Sphere());
            clone.position.set(-center.x, -box.min.y + 0.02, -center.z);
            this.radius = Math.max(2.5, sphere.radius);
            this.target.y = Math.max(0.6, (box.max.y - box.min.y) * 0.42);
        }
        this.model = clone;
        this.modelKey = key;
        this.turntable.add(clone);
        this.canvas.setAttribute('aria-label', label);
        this.needsRender = true;
        if (this.stateValue !== 'unsupported' && this.stateValue !== 'lost')
            this.setState(this.renderer ? 'loading' : 'idle');
        if (this.host)
            this.start();
    }
    /** Re-read translated status/hint texts (called after a language change). */
    refreshMessages() {
        this.hint.textContent = this.messages.hint();
        this.status.textContent =
            this.stateValue === 'unsupported' ? this.messages.unsupported() : this.stateValue === 'lost' ? this.messages.lost() : this.messages.loading();
    }
    stats() {
        return {
            state: this.stateValue,
            host: this.host?.id ?? null,
            running: this.rafId !== 0,
            frames: this.frames,
            contexts: this.renderer ? 1 : 0,
            modelKey: this.modelKey,
            width: this.width,
            height: this.height,
        };
    }
    dispose() {
        if (this.disposed)
            return;
        this.detach();
        this.disposed = true;
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
        this.canvas.removeEventListener('pointerdown', this.onPointerDown);
        this.canvas.removeEventListener('wheel', this.onWheel);
        this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
        this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
        if (this.model)
            this.turntable.remove(this.model);
        this.model = null;
        this.scene.traverse((node) => {
            const mesh = node;
            // Only the preview's own floor/ring are owned here; car clones share main-scene resources.
            if (mesh.isMesh && node.parent === this.scene) {
                mesh.geometry.dispose();
                const material = mesh.material;
                if (Array.isArray(material))
                    material.forEach((item) => item.dispose());
                else
                    material.dispose();
            }
        });
        // Release the GPU context immediately instead of waiting for garbage collection.
        this.renderer?.forceContextLoss();
        this.renderer?.dispose();
        this.renderer = null;
    }
    ensureRenderer() {
        if (this.renderer)
            return true;
        if (this.stateValue === 'unsupported')
            return false;
        if (!isWebGLAvailable()) {
            this.setState('unsupported');
            return false;
        }
        try {
            const renderer = new this.three.WebGLRenderer({
                canvas: this.canvas,
                antialias: true,
                alpha: false,
                powerPreference: 'low-power',
                failIfMajorPerformanceCaveat: false,
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
            renderer.outputColorSpace = this.three.SRGBColorSpace;
            renderer.toneMapping = this.three.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.2;
            this.renderer = renderer;
            return true;
        }
        catch (error) {
            console.warn('[VehiclePreview] WebGL renderer unavailable', error);
            this.setState('unsupported');
            return false;
        }
    }
    setState(state) {
        this.stateValue = state;
        this.frame.dataset.state = state;
        this.refreshMessages();
    }
    isHostVisible() {
        const host = this.host;
        if (!host || !host.isConnected || document.hidden)
            return false;
        return host.getClientRects().length > 0 && host.offsetWidth > 0 && host.offsetHeight > 0;
    }
    resize() {
        if (!this.renderer || !this.host)
            return;
        const rect = this.host.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        if (rect.width < 2 || rect.height < 2)
            return; // host not laid out yet; ResizeObserver retries.
        if (width === this.width && height === this.height)
            return;
        this.width = width;
        this.height = height;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
        this.renderer.setSize(width, height, false);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }
    start() {
        if (this.rafId || this.disposed)
            return;
        this.lastTickAt = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
    }
    stop() {
        if (this.rafId)
            cancelAnimationFrame(this.rafId);
        this.rafId = 0;
    }
    tick = (now) => {
        this.rafId = 0;
        if (!this.host || this.disposed)
            return;
        // Pause completely while the host screen is hidden or the tab is in the background.
        if (!this.isHostVisible() || !this.renderer || this.stateValue === 'lost') {
            if (!document.hidden && this.host)
                this.rafId = requestAnimationFrame(this.tick);
            return;
        }
        const dt = Math.min(0.1, Math.max(0, (now - this.lastTickAt) / 1000));
        this.lastTickAt = now;
        if (!this.dragging && !this.autoRotate && now >= this.resumeAutoAt)
            this.autoRotate = true;
        if (this.autoRotate && !this.dragging) {
            this.yaw += dt * 0.42;
            this.needsRender = true;
        }
        const interactive = this.dragging;
        if (this.needsRender && (interactive || now - this.lastRenderAt >= IDLE_FRAME_MS - 1))
            this.renderFrame(now);
        this.rafId = requestAnimationFrame(this.tick);
    };
    renderFrame(now) {
        const renderer = this.renderer;
        if (!renderer)
            return;
        this.resize();
        if (this.width < 2 || this.height < 2)
            return;
        const fov = (this.camera.fov * Math.PI) / 180;
        const fitHeight = this.radius / Math.sin(fov / 2);
        const fitWidth = fitHeight / Math.max(0.6, Math.min(1.6, this.camera.aspect));
        // Root-cause fix #2: distance derived from the bounding sphere so every body fits the frame.
        const distance = Math.max(fitHeight, fitWidth * 0.9) * 0.78 * this.zoom;
        const pitch = this.pitch;
        this.camera.position.set(Math.sin(this.yaw) * Math.cos(pitch) * distance, this.target.y + Math.sin(pitch) * distance, Math.cos(this.yaw) * Math.cos(pitch) * distance);
        this.camera.lookAt(this.target.x, this.target.y, this.target.z);
        renderer.render(this.scene, this.camera);
        this.lastRenderAt = now;
        this.needsRender = this.autoRotate;
        this.frames++;
        if (this.model && this.stateValue !== 'ready')
            this.setState('ready');
    }
    onPointerDown = (event) => {
        if (event.button !== 0)
            return;
        this.dragging = true;
        this.autoRotate = false;
        this.dragX = event.clientX;
        this.dragY = event.clientY;
        try {
            this.canvas.setPointerCapture(event.pointerId);
        }
        catch {
            // ignore
        }
        this.canvas.addEventListener('pointermove', this.onPointerMove);
        this.canvas.addEventListener('pointerup', this.onPointerUp);
        this.canvas.addEventListener('pointercancel', this.onPointerUp);
        event.preventDefault();
    };
    onPointerMove = (event) => {
        if (!this.dragging)
            return;
        const dx = event.clientX - this.dragX;
        const dy = event.clientY - this.dragY;
        this.dragX = event.clientX;
        this.dragY = event.clientY;
        this.yaw -= dx * 0.011;
        this.pitch = Math.max(0.08, Math.min(0.95, this.pitch + dy * 0.006));
        this.needsRender = true;
    };
    onPointerUp = () => {
        this.endDrag();
    };
    endDrag() {
        if (!this.dragging)
            return;
        this.dragging = false;
        this.resumeAutoAt = performance.now() + 2600;
        this.canvas.removeEventListener('pointermove', this.onPointerMove);
        this.canvas.removeEventListener('pointerup', this.onPointerUp);
        this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    }
    onWheel = (event) => {
        event.preventDefault();
        this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * (event.deltaY > 0 ? 1.08 : 0.926)));
        this.needsRender = true;
    };
    onContextLost = (event) => {
        event.preventDefault();
        this.setState('lost');
    };
    onContextRestored = () => {
        this.setState(this.model ? 'loading' : 'idle');
        this.width = 0;
        this.height = 0;
        this.needsRender = true;
        if (this.host)
            this.start();
    };
    onVisibilityChange = () => {
        if (!document.hidden && this.host) {
            this.needsRender = true;
            this.start();
        }
    };
}
//# sourceMappingURL=VehiclePreview.js.map