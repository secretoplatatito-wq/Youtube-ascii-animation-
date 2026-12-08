import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectRepositoryTelemetry,
  renderAsciiMotionGardenSvg,
  renderMarkdownPalettesBlock,
  renderMarkdownStatsBlock,
  renderProjectMetricsSvg,
  replaceDynamicSection,
} from './readme-stats-lib.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const telemetry = collectRepositoryTelemetry(rootDir);

const readmePath = path.join(rootDir, 'README.md');
let readme = fs.readFileSync(readmePath, 'utf8');

readme = replaceDynamicSection(readme, 'STATS', renderMarkdownStatsBlock(telemetry));
readme = replaceDynamicSection(readme, 'PALETTES', renderMarkdownPalettesBlock(telemetry.palettes));
fs.writeFileSync(readmePath, readme, 'utf8');

fs.writeFileSync(
  path.join(rootDir, 'assets', 'project-metrics-card.svg'),
  renderProjectMetricsSvg(telemetry),
  'utf8'
);

fs.writeFileSync(
  path.join(rootDir, 'assets', 'ascii-motion-garden.svg'),
  renderAsciiMotionGardenSvg(telemetry),
  'utf8'
);

console.log(
  `Synced README telemetry: v${telemetry.version}, ${telemetry.srcFileCount} src files (${telemetry.srcLineCount} lines), ${telemetry.unitTestCount} tests, ${telemetry.paletteCount} palettes.`
);
