import React from 'react';
import { Check, Info, ShieldCheck, X } from 'lucide-react';
import type { BrowserCapabilities } from '../core/types';

interface CompatibilitySectionProps {
  capabilities: BrowserCapabilities | null;
}

export const CompatibilitySection: React.FC<CompatibilitySectionProps> = ({ capabilities }) => {
  const capRows = capabilities
    ? [
        {
          label: 'Secure Context (HTTPS / localhost)',
          supported: capabilities.secureContext,
          detail: 'Required for WebCodecs API and Web Workers.',
        },
        {
          label: 'WebCodecs VideoDecoder / VideoEncoder',
          supported: capabilities.webCodecsVideoDecoder && capabilities.webCodecsVideoEncoder,
          detail: 'Hardware-accelerated non-realtime frame extraction and black-screen muxing.',
        },
        {
          label: 'MP4 Output (H.264 + AAC)',
          supported: capabilities.mp4H264Encode && capabilities.mp4AacEncode,
          detail: 'Direct MP4 export via Mediabunny; switches to WebM if unavailable.',
        },
        {
          label: 'WebM Output (VP9 + Opus)',
          supported: capabilities.webmVp9Encode && capabilities.webmOpusEncode,
          detail: 'Open-standard fallback accepted natively by YouTube.',
        },
        {
          label: 'OffscreenCanvas & Web Workers',
          supported: capabilities.offscreenCanvas && capabilities.webWorkers,
          detail: 'Keeps UI responsive while sampling pixels and building ASCII matrices.',
        },
        {
          label: 'MediaRecorder Fallback',
          supported: capabilities.mediaRecorderSupported,
          detail: 'Backup stream recorder when WebCodecs VideoEncoder is unsupported.',
        },
      ]
    : [];

  return (
    <section
      id="architecture"
      className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* YouTube Caption Architecture Truth Table */}
        <div className="lg:col-span-7 rounded-xl border border-[#202430] bg-[#101218] p-5 sm:p-6">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">
                YouTube Caption Architecture &amp; Format Limits
              </h2>
              <p className="mt-1 text-sm text-[#94A3B8]">
                YouTube Automatic Captions use Automatic Speech Recognition (ASR) on spoken audio and cannot reconstruct visual ASCII art from a black-screen video. To display ASCII art over a black-screen video on YouTube, upload the generated timed caption track manually in YouTube Studio.
              </p>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#202430] text-[#94A3B8]">
                  <th className="py-2.5 pr-4 font-medium">Caption System</th>
                  <th className="py-2.5 pr-4 font-medium">ASCII Art Support</th>
                  <th className="py-2.5 font-medium">Color &amp; Frequency Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#191D28] text-[#CBD5E1]">
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#F1F5F9]">Uploaded YTT / SRV3 (.ytt)</td>
                  <td className="py-3 pr-4 text-emerald-300">Full Color &amp; Center</td>
                  <td className="py-3 text-[#94A3B8]">
                    YouTube native XML (<span className="font-mono text-[#CBD5E1]">ap=&quot;4&quot;</span> centered, <span className="font-mono text-[#CBD5E1]">fs=&quot;1&quot;</span> Courier New, transparent box). Accepted on some Studio accounts; use TTML if Studio rejects <span className="font-mono text-[#CBD5E1]">.ytt</span>.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#F1F5F9]">Uploaded TTML (.ttml)</td>
                  <td className="py-3 pr-4 text-emerald-300">Supported (UTF-8 XML)</td>
                  <td className="py-3 text-[#94A3B8]">
                    Inline <span className="font-mono text-[#CBD5E1]">tts:color</span> spans render color on Desktop Web; the YouTube Android app often forces white text &amp; a bottom box unless Android Caption Style overrides are off.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#F1F5F9]">Uploaded WebVTT (.vtt)</td>
                  <td className="py-3 pr-4 text-emerald-300">Supported (UTF-8)</td>
                  <td className="py-3 text-[#94A3B8]">
                    Full CSS ::cue color &amp; 30 cues/sec in HTML5 players; YouTube honors timing/positioning with partial style support.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#F1F5F9]">Uploaded SubRip (.srt)</td>
                  <td className="py-3 pr-4 text-emerald-300">Supported (Plain Text)</td>
                  <td className="py-3 text-[#94A3B8]">
                    Universal timing compatibility; YouTube strips CSS/HTML color tags so exported SRT is intentionally clean plain text.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#F1F5F9]">YouTube Auto Captions (ASR)</td>
                  <td className="py-3 pr-4 text-red-300">Not Supported</td>
                  <td className="py-3 text-[#94A3B8]">
                    Speech-to-text only; transcribes dialogue/audio cues and cannot read visual video frames.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#F1F5F9]">Device Live Captions</td>
                  <td className="py-3 pr-4 text-red-300">Not Supported</td>
                  <td className="py-3 text-[#94A3B8]">
                    OS/browser accessibility speech transcription; ignores uploaded subtitle files.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Detected Browser Capabilities */}
        <div className="lg:col-span-5 rounded-xl border border-[#202430] bg-[#101218] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-semibold text-[#F8FAFC]">
                  Local Device Capabilities
                </h2>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  Probed live on this browser. All video processing stays local with zero server uploads.
                </p>
              </div>
            </div>

            <div className="mt-5 divide-y divide-[#191D28]">
              {capRows.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-xs font-medium text-[#E2E8F0]">{row.label}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">{row.detail}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-mono shrink-0 ${
                      row.supported ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {row.supported ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Available</span>
                      </>
                    ) : (
                      <>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Fallback</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-[#1D212D] pt-3 text-xs text-[#64748B]">
            Workflow: Upload <span className="font-mono text-[#CBD5E1]">ascii-black-screen.*</span> to YouTube, then open <span className="font-mono text-[#CBD5E1]">studio.youtube.com</span> (use Chrome Desktop site on Android) → Subtitles → Add <strong className="text-[#CBD5E1]">English</strong> → <strong className="text-[#CBD5E1]">Upload file (With timing)</strong> → select <span className="font-mono text-[#CBD5E1]">ascii-animation.ttml</span> (do not paste text).
          </div>
        </div>
      </div>
    </section>
  );
};
