import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import type { VideoMetadata } from './types';
import { getFileExtension } from '../utils/validation';

import { getMediaErrorDescription } from './diagnostics';

async function inspectViaHtmlVideo(file: File): Promise<{
  duration: number;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(`Timed out reading metadata for "${file.name}".`));
    }, 15000);

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
    };

    video.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;
      cleanup();
      resolve({ duration, width, height });
    };

    video.onerror = () => {
      if (settled) return;
      settled = true;
      const detail = getMediaErrorDescription(video.error);
      cleanup();
      reject(
        new Error(
          `Browser cannot decode "${file.name}". ${detail}`
        )
      );
    };

    video.src = url;
  });
}

export async function inspectVideoFile(file: File): Promise<VideoMetadata> {
  const ext = getFileExtension(file.name);

  try {
    const input = new Input({
      formats: ALL_FORMATS,
      source: new BlobSource(file),
    });

    try {
      const format = await input.getFormat();
      const duration = await input.computeDuration();
      const videoTrack = await input.getPrimaryVideoTrack();
      const audioTrack = await input.getPrimaryAudioTrack();

      if (!videoTrack) {
        throw new Error(
          `No decodable video track found inside "${file.name}". Audio-only files are not supported.`
        );
      }

      const width = videoTrack.displayWidth || videoTrack.codedWidth;
      const height = videoTrack.displayHeight || videoTrack.codedHeight;
      const canDecodeVideo = await videoTrack.canDecode();
      const canDecodeAudio = audioTrack ? await audioTrack.canDecode() : false;

      let estimatedFps: number | null = null;
      try {
        const stats = await videoTrack.computePacketStats(120);
        if (stats && Number.isFinite(stats.averagePacketRate) && stats.averagePacketRate > 0) {
          estimatedFps = Math.round(stats.averagePacketRate * 100) / 100;
        }
      } catch {
        estimatedFps = null;
      }

      return {
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || `video/${ext || 'mp4'}`,
        containerName: format.name,
        duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
        width,
        height,
        estimatedFps,
        videoCodec: videoTrack.codec ?? null,
        hasAudio: Boolean(audioTrack),
        audioCodec: audioTrack?.codec ?? null,
        audioChannels: audioTrack?.numberOfChannels ?? null,
        audioSampleRate: audioTrack?.sampleRate ?? null,
        canDecodeVideoWithWebCodecs: canDecodeVideo,
        canDecodeAudioWithWebCodecs: canDecodeAudio,
        inspectionEngine: 'mediabunny',
      };
    } finally {
      input.dispose();
    }
  } catch (err) {
    // Fallback to native HTMLVideoElement metadata check if Mediabunny container parsing fails
    const htmlMeta = await inspectViaHtmlVideo(file);
    return {
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || `video/${ext || 'mp4'}`,
      containerName: ext.toUpperCase() || 'Video',
      duration: htmlMeta.duration,
      width: htmlMeta.width,
      height: htmlMeta.height,
      estimatedFps: null,
      videoCodec: null,
      hasAudio: true, // Unknown in HTML5 metadata fallback; verified at export
      audioCodec: null,
      audioChannels: null,
      audioSampleRate: null,
      canDecodeVideoWithWebCodecs: false,
      canDecodeAudioWithWebCodecs: false,
      inspectionEngine: 'html-video-fallback',
    };
  }
}
