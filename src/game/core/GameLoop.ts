export type FixedStepCallback = (deltaSeconds: number) => void;

/** Fixed-timestep accumulator with bounded catch-up to avoid a spiral of death. */
export class FixedTimestepLoop {
  private accumulator = 0;

  public constructor(
    public readonly fixedDeltaSeconds: number,
    public readonly maxCatchUpSteps: number,
  ) {
    if (!Number.isFinite(fixedDeltaSeconds) || fixedDeltaSeconds <= 0) {
      throw new RangeError('fixedDeltaSeconds must be a positive finite number');
    }
    if (!Number.isInteger(maxCatchUpSteps) || maxCatchUpSteps < 1) {
      throw new RangeError('maxCatchUpSteps must be a positive integer');
    }
  }

  public advance(
    frameDeltaSeconds: number,
    onStep: FixedStepCallback,
    shouldContinue: () => boolean,
  ): number {
    const safeFrameDelta = Number.isFinite(frameDeltaSeconds)
      ? Math.max(0, frameDeltaSeconds)
      : 0;
    const maxAccumulated = this.fixedDeltaSeconds * this.maxCatchUpSteps;
    this.accumulator = Math.min(this.accumulator + safeFrameDelta, maxAccumulated);

    let steps = 0;
    while (
      this.accumulator + 1e-10 >= this.fixedDeltaSeconds &&
      steps < this.maxCatchUpSteps &&
      shouldContinue()
    ) {
      onStep(this.fixedDeltaSeconds);
      this.accumulator = Math.max(0, this.accumulator - this.fixedDeltaSeconds);
      steps += 1;
    }
    return steps;
  }

  public reset(): void {
    this.accumulator = 0;
  }

  public get interpolationAlpha(): number {
    return this.accumulator / this.fixedDeltaSeconds;
  }
}
