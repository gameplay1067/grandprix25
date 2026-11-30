'use client';

/** React host for the existing game DOM. The embedded game runtime remains isolated from React renders. */
export function GameCanvas() {
  return (
    <main className="game-shell" aria-label="ULTIMATE RACING game">
      <iframe
        className="game-frame"
        src="./game/index.html"
        title="ULTIMATE RACING"
        allow="autoplay; fullscreen; gamepad"
        referrerPolicy="no-referrer"
      />
    </main>
  );
}
