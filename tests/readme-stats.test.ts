import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectRepositoryTelemetry,
  extractPalettesFromTypesSource,
  renderAsciiMotionGardenSvg,
  renderMarkdownPalettesBlock,
  renderMarkdownStatsBlock,
  renderProjectMetricsSvg,
  replaceDynamicSection,
} from '../scripts/readme-stats-lib.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

test('collectRepositoryTelemetry reads real project modules, tests, and palettes', () => {
  const telemetry = collectRepositoryTelemetry(rootDir);
  assert.ok(telemetry.srcFileCount >= 15);
  assert.ok(telemetry.srcLineCount > 1000);
  assert.ok(telemetry.unitTestCount >= 20);
  assert.equal(telemetry.paletteCount, 5);
  assert.equal(telemetry.repoSlug, 'secretoplatatito-wq/Youtube-ascii-animation-');
});

test('extractPalettesFromTypesSource parses escaped quotes cleanly', () => {
  const sample = `
export const ASCII_PALETTES = {
  dense: {
    label: 'Dense ASCII',
    chars: " .'\`^\\",:;Il",
    description: 'Detailed shading ramp.',
  },
};
`;
  const palettes = extractPalettesFromTypesSource(sample);
  assert.equal(palettes.length, 1);
  assert.equal(palettes[0].id, 'dense');
  assert.equal(palettes[0].chars, " .'`^\",:;Il");
});

test('replaceDynamicSection updates only the targeted marker block', () => {
  const md = [
    '# Title',
    '<!-- DYNAMIC:STATS:START -->',
    'old stats',
    '<!-- DYNAMIC:STATS:END -->',
    'footer',
  ].join('\n');

  const updated = replaceDynamicSection(md, 'STATS', 'new stats row');
  assert.match(updated, /# Title/);
  assert.match(updated, /new stats row/);
  assert.doesNotMatch(updated, /old stats/);
  assert.match(updated, /footer/);
});

test('SVG and Markdown telemetry renderers produce well-formed output', () => {
  const telemetry = collectRepositoryTelemetry(rootDir);
  const metricsSvg = renderProjectMetricsSvg(telemetry);
  const gardenSvg = renderAsciiMotionGardenSvg(telemetry);
  const statsTable = renderMarkdownStatsBlock(telemetry);
  const paletteTable = renderMarkdownPalettesBlock(telemetry.palettes);

  assert.ok(metricsSvg.startsWith('<svg ') && metricsSvg.trimEnd().endsWith('</svg>'));
  assert.ok(gardenSvg.startsWith('<svg ') && gardenSvg.trimEnd().endsWith('</svg>'));
  assert.match(statsTable, /Unit Tests/);
  assert.match(paletteTable, /Standard ASCII/);
});
