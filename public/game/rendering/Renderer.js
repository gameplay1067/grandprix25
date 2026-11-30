/** Computes the pixel ratio used by the main renderer without changing game physics. */
export function getRendererPixelRatio(quality, devicePixelRatio, renderScale = 1) {
    const safeDeviceRatio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
    const ceiling = quality === 'high' ? 1.8 : quality === 'low' ? 1 : 1.45;
    const safeScale = Number.isFinite(renderScale) ? Math.max(0.25, Math.min(1.5, renderScale)) : 1;
    return Math.min(safeDeviceRatio, ceiling) * safeScale;
}
//# sourceMappingURL=Renderer.js.map