import { convertRgbaToAsciiFrame } from './ascii-engine';
import type { AsciiConversionSettings, AsciiFrame } from './types';
import type { WorkerConvertRequest, WorkerConvertResponse } from '../workers/frame-worker';

export class FrameProcessor {
  private worker: Worker | null = null;
  private samplingCanvas: HTMLCanvasElement | OffscreenCanvas | null = null;
  private samplingCtx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
  private nextRequestId = 1;
  private pending = new Map<
    number,
    { resolve: (frame: AsciiFrame) => void; reject: (err: unknown) => void }
  >();
  private lastLuminance: Uint8Array | undefined;

  constructor(preferWorker = true) {
    if (preferWorker && typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker(new URL('../workers/frame-worker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.onmessage = (event: MessageEvent<WorkerConvertResponse>) => {
          const entry = this.pending.get(event.data.id);
          if (entry) {
            this.pending.delete(event.data.id);
            if (event.data.frame.luminanceBuffer) {
              this.lastLuminance = event.data.frame.luminanceBuffer;
            }
            entry.resolve(event.data.frame);
          }
        };
        this.worker.onerror = () => {
          // Disable worker cleanly and fall back to main-thread conversion
          this.terminateWorker();
        };
      } catch {
        this.worker = null;
      }
    }
  }

  private ensureSamplingContext(cols: number, rows: number) {
    if (!this.samplingCanvas) {
      if (typeof OffscreenCanvas !== 'undefined') {
        this.samplingCanvas = new OffscreenCanvas(cols, rows);
      } else {
        this.samplingCanvas = document.createElement('canvas');
        this.samplingCanvas.width = cols;
        this.samplingCanvas.height = rows;
      }
      this.samplingCtx = this.samplingCanvas.getContext('2d', {
        willReadFrequently: true,
      }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    }

    if (this.samplingCanvas.width !== cols || this.samplingCanvas.height !== rows) {
      this.samplingCanvas.width = cols;
      this.samplingCanvas.height = rows;
    }
    return this.samplingCtx;
  }

  public resetTemporalState(): void {
    this.lastLuminance = undefined;
  }

  public sampleImageSource(
    source: CanvasImageSource,
    columns: number,
    rows: number
  ): ImageData | null {
    const ctx = this.ensureSamplingContext(columns, rows);
    if (!ctx) return null;
    ctx.clearRect(0, 0, columns, rows);
    ctx.drawImage(source, 0, 0, columns, rows);
    return ctx.getImageData(0, 0, columns, rows);
  }

  public async convertImageSource(
    source: CanvasImageSource,
    settings: AsciiConversionSettings,
    meta: { index: number; timestamp: number; duration: number }
  ): Promise<AsciiFrame> {
    const imageData = this.sampleImageSource(source, settings.columns, settings.rows);
    if (!imageData) {
      throw new Error('Unable to acquire 2D canvas context for frame sampling.');
    }

    if (this.worker) {
      const id = this.nextRequestId++;
      const rgbaCopy = new Uint8ClampedArray(imageData.data);
      const prevCopy = this.lastLuminance ? new Uint8Array(this.lastLuminance) : undefined;

      const transfer: Transferable[] = [rgbaCopy.buffer];
      if (prevCopy) {
        transfer.push(prevCopy.buffer);
      }

      const payload: WorkerConvertRequest = {
        id,
        rgbaBuffer: rgbaCopy.buffer,
        width: settings.columns,
        height: settings.rows,
        settings,
        meta: {
          index: meta.index,
          timestamp: meta.timestamp,
          duration: meta.duration,
          previousLuminance: prevCopy?.buffer,
        },
      };

      return new Promise<AsciiFrame>((resolve, reject) => {
        this.pending.set(id, { resolve, reject });
        this.worker!.postMessage(payload, transfer);
      });
    }

    const frame = convertRgbaToAsciiFrame(
      imageData.data,
      settings.columns,
      settings.rows,
      settings,
      {
        index: meta.index,
        timestamp: meta.timestamp,
        duration: meta.duration,
        previousLuminance: this.lastLuminance,
      }
    );
    this.lastLuminance = frame.luminanceBuffer;
    return frame;
  }

  private terminateWorker(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [, entry] of this.pending) {
      entry.reject(new Error('Frame worker terminated.'));
    }
    this.pending.clear();
  }

  public dispose(): void {
    this.terminateWorker();
    this.samplingCanvas = null;
    this.samplingCtx = null;
    this.lastLuminance = undefined;
  }
}
