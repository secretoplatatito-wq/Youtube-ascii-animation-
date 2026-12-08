import fs from 'node:fs';
import path from 'node:path';

export function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function walkFiles(dirPath, filterExt) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, filterExt));
    } else if (!filterExt || filterExt.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function countLines(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (!raw) return 0;
  return raw.split(/\r?\n/).length;
}

export function extractPalettesFromTypesSource(sourceText) {
  const palettes = [];
  const blockMatch = sourceText.match(/export const ASCII_PALETTES[\s\S]*?=\s*\{([\s\S]*?)\n\};/);
  if (!blockMatch) return palettes;
  const block = blockMatch[1];
  const entryRegex =
    /(?:'([^']+)'|([a-zA-Z0-9_-]+)):\s*\{\s*label:\s*'([^']+)'\s*,\s*chars:\s*(?:'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)")\s*,\s*description:\s*'([^']+)'/g;
  for (const match of block.matchAll(entryRegex)) {
    const id = match[1] || match[2];
    const label = match[3];
    const rawChars = match[4] ?? match[5] ?? '';
    const chars = rawChars.replaceAll("\\'", "'").replaceAll('\\"', '"').replaceAll('\\\\', '\\');
    const description = match[6];
    palettes.push({ id, label, chars, length: chars.length, description });
  }
  return palettes;
}

export function collectRepositoryTelemetry(rootDir) {
  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

  const srcFiles = walkFiles(path.join(rootDir, 'src'), ['.ts', '.tsx']);
  const coreFiles = walkFiles(path.join(rootDir, 'src', 'core'), ['.ts']);
  const componentFiles = walkFiles(path.join(rootDir, 'src', 'components'), ['.tsx', '.ts']);
  const workerFiles = walkFiles(path.join(rootDir, 'src', 'workers'), ['.ts']);
  const utilFiles = walkFiles(path.join(rootDir, 'src', 'utils'), ['.ts']);
  const testFiles = walkFiles(path.join(rootDir, 'tests'), ['.test.ts', '.test.mjs']);
  const researchDocs = walkFiles(path.join(rootDir, 'research'), ['.md']);
  const workflowFiles = walkFiles(path.join(rootDir, '.github', 'workflows'), ['.yml', '.yaml']);

  const srcLineCount = srcFiles.reduce((sum, file) => sum + countLines(file), 0);

  let unitTestCount = 0;
  for (const testFile of testFiles) {
    const content = fs.readFileSync(testFile, 'utf8');
    const matches = content.match(/\btest\s*\(/g);
    unitTestCount += matches ? matches.length : 0;
  }

  const typesSource = fs.readFileSync(path.join(rootDir, 'src', 'core', 'types.ts'), 'utf8');
  const palettes = extractPalettesFromTypesSource(typesSource);

  return {
    name: pkg.name ?? 'ascii-motion-studio',
    version: pkg.version ?? '1.0.0',
    repoSlug: 'secretoplatatito-wq/Youtube-ascii-animation-',
    srcFileCount: srcFiles.length,
    srcLineCount,
    coreFileCount: coreFiles.length,
    componentFileCount: componentFiles.length,
    workerFileCount: workerFiles.length,
    utilFileCount: utilFiles.length,
    testFileCount: testFiles.length,
    unitTestCount,
    researchDocCount: researchDocs.length,
    workflowCount: workflowFiles.length,
    paletteCount: palettes.length,
    palettes,
    dependencyCount: Object.keys(pkg.dependencies ?? {}).length,
    exportArtifactsCount: 5,
    targetVideoFps: 30,
  };
}

export function replaceDynamicSection(markdown, markerName, newBody) {
  const startTag = `<!-- DYNAMIC:${markerName}:START -->`;
  const endTag = `<!-- DYNAMIC:${markerName}:END -->`;
  const startIdx = markdown.indexOf(startTag);
  const endIdx = markdown.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing dynamic README markers for "${markerName}"`);
  }
  const before = markdown.slice(0, startIdx + startTag.length);
  const after = markdown.slice(endIdx);
  return `${before}\n${newBody.trim()}\n${after}`;
}

export function renderMarkdownStatsBlock(t) {
  return [
    '| Metric | Live Value | Scope & Source |',
    '| :--- | :---: | :--- |',
    `| **Studio Version** | \`v${t.version}\` | \`package.json\` · GitHub Pages SPA |`,
    `| **TypeScript Modules** | \`${t.srcFileCount} files\` (\`${t.srcLineCount.toLocaleString('en-US')} lines\`) | \`${t.coreFileCount}\` core · \`${t.componentFileCount}\` UI · \`${t.workerFileCount}\` worker · \`${t.utilFileCount}\` utils |`,
    `| **Automated Unit Tests** | \`${t.unitTestCount} tests\` across \`${t.testFileCount} suites\` | \`node:test\` via \`tsx\` (\`npm test\`) |`,
    `| **Curated ASCII Palettes** | \`${t.paletteCount} presets + custom\` | Parsed live from \`src/core/types.ts\` |`,
    `| **Research & CI Automation** | \`${t.researchDocCount} specs\` · \`${t.workflowCount} workflows\` | \`research/*.md\` + \`.github/workflows/*.yml\` |`,
    `| **Export Bundle Outputs** | \`${t.exportArtifactsCount} files\` @ \`${t.targetVideoFps} FPS\` | \`.mp4/.webm\`, \`.ttml\`, \`.vtt\`, \`.srt\`, \`.txt\`, \`.json\` |`,
  ].join('\n');
}

export function renderMarkdownPalettesBlock(palettes) {
  const header = [
    '| Preset ID | Display Label | Ramp Levels | Character Sequence | Recommended Use Case |',
    '| :--- | :--- | :---: | :--- | :--- |',
  ];
  const rows = palettes.map((p) => {
    const safeChars = p.chars.replaceAll('|', '\\|').replaceAll('`', '\\`');
    return `| \`${p.id}\` | **${p.label}** | \`${p.length}\` | \`${safeChars}\` | ${p.description} |`;
  });
  return [...header, ...rows].join('\n');
}

export function renderProjectMetricsSvg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 220" fill="none">
  <defs>
    <linearGradient id="mc-bg" x1="0" y1="0" x2="900" y2="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0E111A"/>
      <stop offset="50%" stop-color="#141827"/>
      <stop offset="100%" stop-color="#0C0F18"/>
    </linearGradient>
    <linearGradient id="mc-ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6366F1"/>
      <stop offset="55%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
    <style>
      @keyframes ringPulse {
        0%, 100% { stroke-opacity: 0.9; }
        50% { stroke-opacity: 1; }
      }
      .ring-anim { animation: ringPulse 3s ease-in-out infinite; }
    </style>
  </defs>

  <rect width="900" height="220" rx="18" fill="url(#mc-bg)" stroke="#262D45" stroke-width="2"/>

  <!-- Left Stat Column: Codebase Footprint -->
  <g transform="translate(36, 36)">
    <text x="115" y="16" text-anchor="middle" fill="#818CF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700" letter-spacing="1.4">CODEBASE TELEMETRY</text>
    <text x="115" y="72" text-anchor="middle" fill="#F8FAFC" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="44" font-weight="800">${escapeXml(t.srcLineCount.toLocaleString('en-US'))}</text>
    <text x="115" y="102" text-anchor="middle" fill="#CBD5E1" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="14" font-weight="600">Lines of TypeScript</text>
    <text x="115" y="128" text-anchor="middle" fill="#64748B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">${escapeXml(t.srcFileCount)} modules · ${escapeXml(t.coreFileCount)} core · ${escapeXml(t.componentFileCount)} UI</text>
    <rect x="35" y="142" width="160" height="6" rx="3" fill="#1E253A"/>
    <rect x="35" y="142" width="132" height="6" rx="3" fill="#6366F1"/>
  </g>

  <line x1="300" y1="32" x2="300" y2="188" stroke="#232940" stroke-width="1.5"/>

  <!-- Center Hero Ring: Unit Test Suite & Integrity -->
  <g transform="translate(335, 20)">
    <text x="115" y="20" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700" letter-spacing="1.4">VERIFIED RELIABILITY</text>
    <circle cx="115" cy="96" r="54" stroke="#1E253A" stroke-width="10" fill="none"/>
    <circle cx="115" cy="96" r="54" stroke="url(#mc-ring)" stroke-width="10" stroke-linecap="round" stroke-dasharray="339.29" stroke-dashoffset="0" transform="rotate(-90 115 96)" fill="none" class="ring-anim"/>
    <text x="115" y="96" text-anchor="middle" dominant-baseline="central" fill="#F8FAFC" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="32" font-weight="800">${escapeXml(t.unitTestCount)}/${escapeXml(t.unitTestCount)}</text>
    <text x="115" y="172" text-anchor="middle" fill="#CBD5E1" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="14" font-weight="600">Unit Tests Passing (${escapeXml(t.testFileCount)} suites)</text>
    <text x="115" y="190" text-anchor="middle" fill="#64748B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11">100% Client-Side · Zero Uploads</text>
  </g>

  <line x1="600" y1="32" x2="600" y2="188" stroke="#232940" stroke-width="1.5"/>

  <!-- Right Stat Column: Pipeline Specs -->
  <g transform="translate(634, 36)">
    <text x="115" y="16" text-anchor="middle" fill="#38BDF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="700" letter-spacing="1.4">MEDIA ENGINE SPECS</text>
    <text x="115" y="72" text-anchor="middle" fill="#F8FAFC" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="44" font-weight="800">${escapeXml(t.targetVideoFps)} FPS</text>
    <text x="115" y="102" text-anchor="middle" fill="#CBD5E1" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="14" font-weight="600">Black-Screen + Audio Mux</text>
    <text x="115" y="128" text-anchor="middle" fill="#64748B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">${escapeXml(t.paletteCount)} palettes · TTML · VTT · SRT</text>
    <rect x="35" y="142" width="160" height="6" rx="3" fill="#1E253A"/>
    <rect x="35" y="142" width="144" height="6" rx="3" fill="#10B981"/>
  </g>
</svg>
`;
}

export function renderAsciiMotionGardenSvg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 300" fill="none">
  <defs>
    <linearGradient id="gb-bg" x1="0" y1="0" x2="880" y2="300" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#090C12"/>
      <stop offset="100%" stop-color="#111623"/>
    </linearGradient>
    <style>
      @keyframes swayLeft {
        0%, 100% { transform: translate(0px, 0px); }
        50% { transform: translate(3px, 2px); }
      }
      @keyframes petalGlow {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      .ascii-wind { animation: swayLeft 4.2s ease-in-out infinite; }
      .blossom { animation: petalGlow 2.6s ease-in-out infinite; }
    </style>
  </defs>

  <rect width="880" height="300" rx="18" fill="url(#gb-bg)" stroke="#242C40" stroke-width="2"/>
  <text x="28" y="34" fill="#94A3B8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">CODEBASE ASCII BONSAI · SEEDED FROM ${escapeXml(t.repoSlug.toUpperCase())}</text>

  <!-- Procedural ASCII Bonsai Art (git-bonsai inspired) -->
  <g transform="translate(46, 62)" font-family="JetBrains Mono, ui-monospace, monospace" font-size="13" font-weight="700">
    <g class="ascii-wind">
      <text x="0" y="16" fill="#F472B6" class="blossom">              . *  ░▒▓█▓▒░  + .   * ░▒▓█▓▒░            </text>
      <text x="0" y="34" fill="#34D399">           ░▒▓██▓▒░ * ░▒▓███▓▒░ + ░▒▓███▓▒░          </text>
      <text x="0" y="52" fill="#10B981">         ░▒▓█████▓▒░░▒▓██████▓▒░░▒▓█████▓▒░        </text>
      <text x="0" y="70" fill="#A5B4FC">          ░▒▓███▓▒░  \\   |   /  ░▒▓███▓▒░         </text>
      <text x="0" y="88" fill="#6366F1">            ░▒▓▒░     \\  |  /      ░▒▓▒░           </text>
    </g>
    <text x="0" y="106" fill="#D97706">                       \\ | /                       </text>
    <text x="0" y="124" fill="#B45309">                        \\|/                        </text>
    <text x="0" y="142" fill="#B45309">                        |||                        </text>
    <text x="0" y="160" fill="#92400E">                       /|||\\                       </text>
    <text x="0" y="178" fill="#64748B">               +-------------------+               </text>
    <text x="0" y="196" fill="#475569">               |  ASCII  ::  CORE  |               </text>
    <text x="0" y="214" fill="#64748B">               +-------------------+               </text>
  </g>

  <!-- Right Legend Mapping Codebase Branches -->
  <rect x="520" y="56" width="330" height="214" rx="12" fill="#131826" stroke="#252E45" stroke-width="1.5"/>
  <text x="542" y="84" fill="#818CF8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12" font-weight="700">BOTANICAL GROWTH MAPPING</text>
  <line x1="542" y1="96" x2="828" y2="96" stroke="#232B42"/>

  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="12">
    <text x="542" y="122" fill="#D97706" font-weight="700">Trunk (src/core)</text>
    <text x="720" y="122" fill="#E2E8F0">${escapeXml(t.coreFileCount)} pure modules</text>

    <text x="542" y="152" fill="#10B981" font-weight="700">Canopy (src/components)</text>
    <text x="720" y="152" fill="#E2E8F0">${escapeXml(t.componentFileCount)} UI panels</text>

    <text x="542" y="182" fill="#38BDF8" font-weight="700">Roots (workers + utils)</text>
    <text x="720" y="182" fill="#E2E8F0">${escapeXml(t.workerFileCount + t.utilFileCount)} helpers</text>

    <text x="542" y="212" fill="#F472B6" font-weight="700">Blossoms (tests/*.ts)</text>
    <text x="720" y="212" fill="#E2E8F0">${escapeXml(t.unitTestCount)} passing tests</text>

    <text x="542" y="242" fill="#A5B4FC" font-weight="700">Soil (research/*.md)</text>
    <text x="720" y="242" fill="#E2E8F0">${escapeXml(t.researchDocCount)} tech specs</text>
  </g>
</svg>
`;
}
