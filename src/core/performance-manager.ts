import type { PerformanceMetrics } from './types';

export class PerformanceManager {
  private requestedFps: number;
  private renderTargetFps: number;
  private frameTimestamps: number[] = [];
  private droppedFrames = 0;
  private lastRenderMs = 0;

  constructor(requestedFps = 30, renderTargetFps = 30) {
    this.requestedFps = requestedFps;
    this.renderTargetFps = renderTargetFps;
  }

  public setRequestedFps(fps: number): void {
    this.requestedFps = Math.max(1, fps);
    this.reset();
  }

  public setRenderTargetFps(fps: number): void {
    this.renderTargetFps = Math.max(1, fps);
  }

  public reset(): void {
    this.frameTimestamps = [];
    this.droppedFrames = 0;
    this.lastRenderMs = 0;
  }

  public recordFrame(renderMs: number, wasDropped = false): void {
    const now = performance.now();
    this.lastRenderMs = renderMs;
    if (wasDropped) {
      this.droppedFrames += 1;
    }
    this.frameTimestamps.push(now);
    const cutoff = now - 1500;
    while (this.frameTimestamps.length > 2 && this.frameTimestamps[0] < cutoff) {
      this.frameTimestamps.shift();
    }
  }

  public getMetrics(): PerformanceMetrics {
    let actualFps = 0;
    if (this.frameTimestamps.length >= 2) {
      const spanMs =
        this.frameTimestamps[this.frameTimestamps.length - 1] - this.frameTimestamps[0];
      if (spanMs > 0) {
        actualFps = Math.min(
          this.requestedFps,
          Math.round(((this.frameTimestamps.length - 1) / (spanMs / 1000)) * 10) / 10
        );
      }
    }

    let adaptiveWarning: string | null = null;
    if (
      this.frameTimestamps.length >= 10 &&
      actualFps > 0 &&
      actualFps < this.requestedFps * 0.72
    ) {
      adaptiveWarning = `Live preview at ${actualFps.toFixed(1)} FPS on this device; final rendered export still sustains ${this.renderTargetFps} FPS non-realtime.`;
    }

    return {
      requestedFps: this.requestedFps,
      renderTargetFps: this.renderTargetFps,
      actualFps,
      lastRenderMs: Math.round(this.lastRenderMs * 10) / 10,
      droppedFrames: this.droppedFrames,
      adaptiveWarning,
    };
  }
}
