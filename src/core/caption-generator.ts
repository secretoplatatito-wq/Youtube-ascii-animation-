import type { AsciiCellRun, AsciiFrame, CaptionSettings } from './types';

export function formatSubtitleTimestamp(seconds: number, separator: '.' | ','): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safe * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const sec = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const min = totalMin % 60;
  const hrs = Math.floor(totalMin / 60);

  return (
    String(hrs).padStart(2, '0') +
    ':' +
    String(min).padStart(2, '0') +
    ':' +
    String(sec).padStart(2, '0') +
    separator +
    String(ms).padStart(3, '0')
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeVttText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizeYoutubeColorHex(hex: string): string {
  const clean = hex.trim().toUpperCase();
  // Pure #FFFFFF triggers white-box / fallback clipping in some Android YouTube renderers
  return clean === '#FFFFFF' ? '#FEFEFE' : clean;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [241, 245, 249];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 241,
    Number.isFinite(g) ? g : 245,
    Number.isFinite(b) ? b : 249,
  ];
}

/**
 * Coalesces neighboring color runs whose RGB channels differ by <= maxDelta so
 * 24-bit deep-color frames stay within YouTube's TTML/YTT span limits while
 * keeping smooth vibrant color transitions intact.
 */
export function coalesceColorRunsForYoutube(
  row: AsciiCellRun[],
  maxDelta = 14
): AsciiCellRun[] {
  if (row.length <= 1) {
    return row.map((r) => ({ ...r, hex: normalizeYoutubeColorHex(r.hex) }));
  }

  const out: AsciiCellRun[] = [];
  let currentHex = normalizeYoutubeColorHex(row[0].hex);
  let [cr, cg, cb] = parseHexRgb(currentHex);
  let textBuf = row[0].text;

  for (let i = 1; i < row.length; i++) {
    const nextHex = normalizeYoutubeColorHex(row[i].hex);
    const [nr, ng, nb] = parseHexRgb(nextHex);
    if (
      nextHex === currentHex ||
      (Math.abs(nr - cr) <= maxDelta &&
        Math.abs(ng - cg) <= maxDelta &&
        Math.abs(nb - cb) <= maxDelta)
    ) {
      textBuf += row[i].text;
    } else {
      out.push({ text: textBuf, hex: currentHex });
      currentHex = nextHex;
      cr = nr;
      cg = ng;
      cb = nb;
      textBuf = row[i].text;
    }
  }
  if (textBuf.length > 0) {
    out.push({ text: textBuf, hex: currentHex });
  }
  return out;
}

export interface CompactCue {
  start: number;
  end: number;
  frame: AsciiFrame;
}

/**
 * Collapse consecutive identical ASCII text frames when deduplication is enabled
 * to avoid redundant cues on static scenes.
 */
export function buildCompactCues(
  frames: AsciiFrame[],
  deduplicate: boolean,
  maxLines: number
): CompactCue[] {
  if (frames.length === 0) return [];

  const slicedFrames = frames.map((frame) => {
    if (frame.lines.length <= maxLines) return frame;
    return {
      ...frame,
      lines: frame.lines.slice(0, maxLines),
      colorRuns: frame.colorRuns.slice(0, maxLines),
    };
  });

  const cues: CompactCue[] = [];
  for (let i = 0; i < slicedFrames.length; i++) {
    const f = slicedFrames[i];
    const start = f.timestamp;
    const end = f.timestamp + Math.max(0.02, f.duration);
    const sig = f.lines.join('\n');

    if (deduplicate && cues.length > 0) {
      const prev = cues[cues.length - 1];
      const prevSig = prev.frame.lines.join('\n');
      if (sig === prevSig && Math.abs(prev.end - start) < 0.08) {
        prev.end = end;
        continue;
      }
    }
    cues.push({ start, end, frame: f });
  }
  return cues;
}

/**
 * Generates standards-compliant UTF-8 WebVTT (.vtt).
 * Includes optional STYLE block for HTML5 monospace playback & color cue classes.
 */
export function generateWebVtt(
  frames: AsciiFrame[],
  settings: CaptionSettings
): { content: string; cueCount: number } {
  const cues = buildCompactCues(
    frames,
    settings.deduplicateIdenticalFrames,
    settings.maxCueLines
  );

  const uniqueColors = new Set<string>();
  if (settings.includeColors) {
    for (const cue of cues) {
      for (const row of cue.frame.colorRuns) {
        for (const run of row) {
          uniqueColors.add(run.hex.replace('#', '').toLowerCase());
        }
      }
    }
  }

  const parts: string[] = ['WEBVTT', 'Kind: captions', 'Language: en', ''];

  if (settings.includeStyleBlock) {
    parts.push('STYLE');
    parts.push('::cue {');
    parts.push('  font-family: "JetBrains Mono", "Courier New", monospace;');
    parts.push('  white-space: pre;');
    parts.push('  background-color: rgba(0, 0, 0, 0.85);');
    parts.push('  color: #f1f5f9;');
    parts.push('}');
    if (settings.includeColors) {
      for (const hex of uniqueColors) {
        parts.push(`::cue(c.c${hex}) { color: #${hex}; }`);
      }
    }
    parts.push('');
  }

  cues.forEach((cue, idx) => {
    const startStr = formatSubtitleTimestamp(cue.start, '.');
    const endStr = formatSubtitleTimestamp(cue.end, '.');
    parts.push(String(idx + 1));
    parts.push(`${startStr} --> ${endStr} line:8% align:center`);

    if (settings.includeColors) {
      const coloredLines = cue.frame.colorRuns.map((row) =>
        row
          .map((run) => {
            const cls = `c${run.hex.replace('#', '').toLowerCase()}`;
            return `<c.${cls}>${escapeVttText(run.text)}</c>`;
          })
          .join('')
      );
      parts.push(...coloredLines);
    } else {
      parts.push(...cue.frame.lines.map(escapeVttText));
    }
    parts.push('');
  });

  return {
    content: parts.join('\n'),
    cueCount: cues.length,
  };
}

/**
 * Generates plain-text SubRip (.srt).
 * Intentionally emits clean plain UTF-8 text without fake CSS/HTML color tags
 * because YouTube's SRT parser strips styling tags.
 */
export function generateSrt(
  frames: AsciiFrame[],
  settings: CaptionSettings
): { content: string; cueCount: number } {
  const cues = buildCompactCues(
    frames,
    settings.deduplicateIdenticalFrames,
    settings.maxCueLines
  );

  const parts: string[] = [];
  cues.forEach((cue, idx) => {
    const startStr = formatSubtitleTimestamp(cue.start, ',');
    const endStr = formatSubtitleTimestamp(cue.end, ',');
    parts.push(String(idx + 1));
    parts.push(`${startStr} --> ${endStr}`);
    parts.push(...cue.frame.lines);
    parts.push('');
  });

  return {
    content: parts.join('\n'),
    cueCount: cues.length,
  };
}

/**
 * Generates W3C TTML 1.0 (.ttml) using YouTube-compatible inline `tts:color` spans.
 * Inline `<span tts:color="#RRGGBB">` avoids YouTube's `<head><styling>` limit
 * that strips or drops color styles when hundreds of 24-bit colors exist.
 */
export function generateTtml(
  frames: AsciiFrame[],
  settings: CaptionSettings
): { content: string; cueCount: number } {
  const cues = buildCompactCues(
    frames,
    settings.deduplicateIdenticalFrames,
    settings.maxCueLines
  );

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<tt xml:lang="en" xml:space="preserve" xmlns="http://www.w3.org/ns/ttml" xmlns:tts="http://www.w3.org/ns/ttml#styling">',
    '  <head>',
    '    <styling>',
    settings.includeColors
      ? '      <style xml:id="asciiBase" tts:fontFamily="monospace" tts:fontSize="100%" tts:backgroundColor="#000000" tts:textAlign="center" />'
      : '      <style xml:id="asciiBase" tts:fontFamily="monospace" tts:fontSize="100%" tts:backgroundColor="#000000" tts:color="#FEFEFE" tts:textAlign="center" />',
    '    </styling>',
    '    <layout>',
    '      <region xml:id="asciiRegion" tts:origin="5% 10%" tts:extent="90% 80%" tts:displayAlign="center" />',
    '    </layout>',
    '  </head>',
    '  <body region="asciiRegion">',
    '    <div style="asciiBase">',
  ];

  cues.forEach((cue, idx) => {
    const begin = formatSubtitleTimestamp(cue.start, '.');
    const end = formatSubtitleTimestamp(cue.end, '.');

    if (settings.includeColors) {
      const rowXml = cue.frame.colorRuns
        .map((row) =>
          coalesceColorRunsForYoutube(row)
            .map((run) => `<span tts:color="${run.hex}">${escapeXml(run.text)}</span>`)
            .join('')
        )
        .join('<br/>');
      lines.push(`      <p xml:id="cue_${idx + 1}" begin="${begin}" end="${end}">${rowXml}</p>`);
    } else {
      const rowXml = cue.frame.lines.map(escapeXml).join('<br/>');
      lines.push(`      <p xml:id="cue_${idx + 1}" begin="${begin}" end="${end}">${rowXml}</p>`);
    }
  });

  lines.push('    </div>');
  lines.push('  </body>');
  lines.push('</tt>');

  return {
    content: lines.join('\n'),
    cueCount: cues.length,
  };
}

/**
 * Generates YouTube Timed Text v3 (.ytt / SRV3 XML) with center-screen window
 * anchor (`ap="4"`), monospace Courier New font (`fs="1"`), transparent box
 * (`bo="0"`), and per-run color `<pen>` definitions.
 */
export function generateYtt(
  frames: AsciiFrame[],
  settings: CaptionSettings
): { content: string; cueCount: number } {
  const cues = buildCompactCues(
    frames,
    settings.deduplicateIdenticalFrames,
    settings.maxCueLines
  );

  const penMap = new Map<string, number>();
  const batchedRowsPerCue: AsciiCellRun[][][] = [];

  let nextPenId = 1;
  if (settings.includeColors) {
    for (const cue of cues) {
      const cueRows: AsciiCellRun[][] = cue.frame.colorRuns.map((row) => {
        const batched = coalesceColorRunsForYoutube(row, 18);
        for (const run of batched) {
          if (!penMap.has(run.hex)) {
            penMap.set(run.hex, nextPenId++);
          }
        }
        return batched;
      });
      batchedRowsPerCue.push(cueRows);
    }
  } else {
    penMap.set('#FEFEFE', 1);
  }

  const lines: string[] = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<timedtext format="3">',
    '  <head>',
    '    <wp id="0" ap="4" ah="50" av="50" />',
    '    <ws id="0" ju="1" />',
  ];

  for (const [hex, penId] of penMap.entries()) {
    lines.push(
      `    <pen id="${penId}" fc="${hex}" fo="254" bc="#000000" bo="0" fs="1" sz="100" />`
    );
  }

  lines.push('  </head>');
  lines.push('  <body>');

  cues.forEach((cue, idx) => {
    const tMs = Math.max(0, Math.round(cue.start * 1000));
    const dMs = Math.max(20, Math.round((cue.end - cue.start) * 1000));

    if (settings.includeColors) {
      const cueRows = batchedRowsPerCue[idx] ?? [];
      const rowXml = cueRows
        .map((row) =>
          row
            .map((run) => {
              const penId = penMap.get(run.hex) ?? 1;
              return `<s p="${penId}">${escapeXml(run.text)}</s>`;
            })
            .join('')
        )
        .join('\n');
      lines.push(`    <p t="${tMs}" d="${dMs}" wp="0" ws="0">${rowXml}</p>`);
    } else {
      const rowXml = cue.frame.lines.map(escapeXml).join('\n');
      lines.push(`    <p t="${tMs}" d="${dMs}" wp="0" ws="0"><s p="1">${rowXml}</s></p>`);
    }
  });

  lines.push('  </body>');
  lines.push('</timedtext>');

  return {
    content: lines.join('\n'),
    cueCount: cues.length,
  };
}

/**
 * Generates human-readable plain-text ASCII storyboard dump (.txt).
 */
export function generatePlainTextPreview(frames: AsciiFrame[]): string {
  const out: string[] = [
    'ASCII Motion Studio — Frame Sequence Preview',
    `Total Frames Sampled: ${frames.length}`,
    '='.repeat(64),
    '',
  ];

  for (const frame of frames) {
    const ts = formatSubtitleTimestamp(frame.timestamp, '.');
    out.push(`[Frame #${frame.index + 1} | ${ts} | ${frame.columns}x${frame.rows}]`);
    out.push(...frame.lines);
    out.push('');
  }

  return out.join('\n');
}
