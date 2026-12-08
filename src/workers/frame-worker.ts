import { convertRgbaToAsciiFrame } from '../core/ascii-engine';
import type { AsciiConversionSettings, AsciiFrame } from '../core/types';

export interface WorkerConvertRequest {
  id: number;
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
  settings: AsciiConversionSettings;
  meta: {
    index: number;
    timestamp: number;
    duration: number;
    previousLuminance?: ArrayBuffer;
  };
}

export interface WorkerConvertResponse {
  id: number;
  frame: AsciiFrame;
}

self.onmessage = (event: MessageEvent<WorkerConvertRequest>) => {
  const { id, rgbaBuffer, width, height, settings, meta } = event.data;
  const rgba = new Uint8ClampedArray(rgbaBuffer);
  const prevLum = meta.previousLuminance ? new Uint8Array(meta.previousLuminance) : undefined;

  const frame = convertRgbaToAsciiFrame(rgba, width, height, settings, {
    index: meta.index,
    timestamp: meta.timestamp,
    duration: meta.duration,
    previousLuminance: prevLum,
  });

  const transferables: Transferable[] = [];
  if (frame.luminanceBuffer) {
    transferables.push(frame.luminanceBuffer.buffer);
  }

  const response: WorkerConvertResponse = { id, frame };
  self.postMessage(response, { transfer: transferables });
};
