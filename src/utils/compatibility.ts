import type { BrowserCapabilities } from '../core/types';

export async function detectBrowserCapabilities(): Promise<BrowserCapabilities> {
  const secureContext = typeof window !== 'undefined' ? window.isSecureContext : false;
  const webCodecsVideoDecoder = typeof VideoDecoder !== 'undefined';
  const webCodecsVideoEncoder = typeof VideoEncoder !== 'undefined';
  const webCodecsAudioDecoder = typeof AudioDecoder !== 'undefined';
  const webCodecsAudioEncoder = typeof AudioEncoder !== 'undefined';
  const offscreenCanvas = typeof OffscreenCanvas !== 'undefined';
  const webWorkers = typeof Worker !== 'undefined';

  let mp4H264Encode = false;
  let webmVp9Encode = false;
  if (webCodecsVideoEncoder) {
    try {
      const h264 = await VideoEncoder.isConfigSupported({
        codec: 'avc1.42001E',
        width: 640,
        height: 360,
        bitrate: 400_000,
        framerate: 30,
      });
      mp4H264Encode = Boolean(h264.supported);
    } catch {
      mp4H264Encode = false;
    }

    try {
      const vp9 = await VideoEncoder.isConfigSupported({
        codec: 'vp09.00.10.08',
        width: 640,
        height: 360,
        bitrate: 400_000,
        framerate: 30,
      });
      webmVp9Encode = Boolean(vp9.supported);
    } catch {
      webmVp9Encode = false;
    }
  }

  let mp4AacEncode = false;
  let webmOpusEncode = false;
  if (webCodecsAudioEncoder) {
    try {
      const aac = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: 2,
        sampleRate: 48000,
        bitrate: 128_000,
      });
      mp4AacEncode = Boolean(aac.supported);
    } catch {
      mp4AacEncode = false;
    }

    try {
      const opus = await AudioEncoder.isConfigSupported({
        codec: 'opus',
        numberOfChannels: 2,
        sampleRate: 48000,
        bitrate: 96_000,
      });
      webmOpusEncode = Boolean(opus.supported);
    } catch {
      webmOpusEncode = false;
    }
  }

  const mediaRecorderSupported = typeof MediaRecorder !== 'undefined';
  const mediaRecorderMp4 =
    mediaRecorderSupported &&
    (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E,mp4a.40.2') ||
      MediaRecorder.isTypeSupported('video/mp4'));
  const mediaRecorderWebm =
    mediaRecorderSupported &&
    (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ||
      MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ||
      MediaRecorder.isTypeSupported('video/webm'));

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isMobileOrAndroid = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

  return {
    secureContext,
    webCodecsVideoDecoder,
    webCodecsVideoEncoder,
    webCodecsAudioDecoder,
    webCodecsAudioEncoder,
    offscreenCanvas,
    webWorkers,
    mp4H264Encode,
    mp4AacEncode,
    webmVp9Encode,
    webmOpusEncode,
    mediaRecorderSupported,
    mediaRecorderMp4,
    mediaRecorderWebm,
    isMobileOrAndroid,
  };
}
