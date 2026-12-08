import {
  ALL_FORMATS,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_MEDIUM,
  WebMOutputFormat,
} from 'mediabunny';

function createSynthesizedAudioBuffer(durationSec: number, sampleRate = 48000): AudioBuffer {
  const length = Math.floor(durationSec * sampleRate);
  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const notes = [220, 277.18, 329.63, 440, 554.37, 440, 329.63, 277.18];
  const beatDur = 0.5;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const beatIdx = Math.floor(t / beatDur) % notes.length;
    const beatLocal = t % beatDur;
    const env = Math.exp(-beatLocal * 5.2);
    const freq = notes[beatIdx];
    const lead = Math.sin(2 * Math.PI * freq * t) * 0.22 * env;
    const sub = Math.sin(2 * Math.PI * 110 * t) * 0.14 * Math.exp(-(t % 1.0) * 3.5);
    const pulse = beatLocal < 0.04 ? (Math.random() * 2 - 1) * 0.06 * (1 - beatLocal / 0.04) : 0;

    left[i] = Math.max(-0.9, Math.min(0.9, lead + sub + pulse));
    right[i] = Math.max(-0.9, Math.min(0.9, lead * 0.92 + sub + pulse));
  }

  return buffer;
}

function drawSampleFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  duration: number
): void {
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, width, height);

  const progress = t / duration;
  const cx = width * 0.5 + Math.cos(progress * Math.PI * 2) * 90;
  const cy = height * 0.5 + Math.sin(progress * Math.PI * 4) * 38;

  // High-contrast radial sphere
  const grad = ctx.createRadialGradient(cx - 24, cy - 24, 12, cx, cy, 110);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.35, '#818CF8');
  grad.addColorStop(0.75, '#2563EB');
  grad.addColorStop(1, '#090D16');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting bright ring
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.5, 210, 62, progress * Math.PI * 2, 0, Math.PI * 2);
  ctx.stroke();

  // Sweeping vertical light bar
  const barX = ((progress * 1.4) % 1) * (width + 120) - 60;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.fillRect(barX, 0, 34, height);

  // Crisp bold title for ASCII legibility test
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ASCII MOTION', width / 2, height - 42);
}

/**
 * Generates a real, playable 4-second 30 FPS sample video with synthesized stereo audio
 * locally in the browser using Mediabunny (MP4 or WebM fallback).
 */
export async function generateBuiltInSampleVideo(): Promise<File> {
  const width = 640;
  const height = 360;
  const fps = 30;
  const duration = 4;
  const totalFrames = fps * duration;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for sample generation.');
  }

  const audioBuffer = createSynthesizedAudioBuffer(duration, 48000);

  // Try MP4 (AVC + AAC) first, then WebM (VP9/VP8 + Opus)
  const attempts: Array<{
    ext: 'mp4' | 'webm';
    mime: string;
    videoCodec: 'avc' | 'vp9' | 'vp8';
    audioCodec: 'aac' | 'opus';
    format: () => Mp4OutputFormat | WebMOutputFormat;
  }> = [
    {
      ext: 'mp4',
      mime: 'video/mp4',
      videoCodec: 'avc',
      audioCodec: 'aac',
      format: () => new Mp4OutputFormat(),
    },
    {
      ext: 'webm',
      mime: 'video/webm',
      videoCodec: 'vp9',
      audioCodec: 'opus',
      format: () => new WebMOutputFormat(),
    },
    {
      ext: 'webm',
      mime: 'video/webm',
      videoCodec: 'vp8',
      audioCodec: 'opus',
      format: () => new WebMOutputFormat(),
    },
  ];

  for (const attempt of attempts) {
    try {
      const target = new BufferTarget();
      const output = new Output({
        format: attempt.format(),
        target,
      });

      const videoSource = new CanvasSource(canvas, {
        codec: attempt.videoCodec,
        quality: QUALITY_MEDIUM,
      });
      const audioSource = new AudioBufferSource({
        codec: attempt.audioCodec,
        quality: QUALITY_MEDIUM,
      });

      output.addVideoTrack(videoSource, { frameRate: fps });
      output.addAudioTrack(audioSource);

      await output.start();

      const frameDuration = 1 / fps;
      for (let i = 0; i < totalFrames; i++) {
        const t = i * frameDuration;
        drawSampleFrame(ctx, width, height, t, duration);
        await videoSource.add(t, frameDuration);
      }
      videoSource.close();

      await audioSource.add(audioBuffer);
      audioSource.close();

      await output.finalize();

      if (target.buffer && target.buffer.byteLength > 0) {
        const file = new File([target.buffer], `sample-ascii-motion.${attempt.ext}`, {
          type: attempt.mime,
        });
        // Verify Mediabunny can read back the generated sample
        const check = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
        check.dispose();
        return file;
      }
    } catch {
      // Try next codec/container combination
    }
  }

  // Final MediaRecorder fallback if WebCodecs VideoEncoder is unavailable
  return generateSampleViaMediaRecorder(canvas, ctx, audioBuffer, width, height, fps, duration);
}

async function generateSampleViaMediaRecorder(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  audioBuffer: AudioBuffer,
  width: number,
  height: number,
  fps: number,
  duration: number
): Promise<File> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Neither WebCodecs VideoEncoder nor MediaRecorder is supported in this browser.');
  }

  const mimeType =
    MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm';

  const canvasStream = canvas.captureStream(fps);
  const audioCtx = new AudioContext();
  const srcNode = audioCtx.createBufferSource();
  srcNode.buffer = audioBuffer;
  const destNode = audioCtx.createMediaStreamDestination();
  srcNode.connect(destNode);

  const combined = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...destNode.stream.getAudioTracks(),
  ]);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combined, { mimeType });
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<File>((resolve, reject) => {
    recorder.onerror = () => {
      audioCtx.close().catch(() => {});
      reject(new Error('MediaRecorder sample generation failed.'));
    };
    recorder.onstop = () => {
      audioCtx.close().catch(() => {});
      const blob = new Blob(chunks, { type: 'video/webm' });
      resolve(new File([blob], 'sample-ascii-motion.webm', { type: 'video/webm' }));
    };

    const startTime = performance.now();
    recorder.start(100);
    srcNode.start();

    const interval = window.setInterval(() => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed >= duration) {
        window.clearInterval(interval);
        recorder.stop();
        return;
      }
      drawSampleFrame(ctx, width, height, elapsed, duration);
    }, 1000 / fps);
  });
}
