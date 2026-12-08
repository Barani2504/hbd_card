import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('src', 'config', 'assets.manifest.ts');
const src = fs.readFileSync(manifestPath, 'utf8');

// Extract ASSET_MANIFEST entries cleanly via dynamic ts strip or regex match
const entryRegex = /\{[\s\S]*?id:\s*'([^']+)'[\s\S]*?url:\s*'([^']*)'[\s\S]*?title:\s*(?:'([^']*)'|"([^"]*)")[\s\S]*?author:\s*'([^']*)'[\s\S]*?sourceUrl:\s*'([^']*)'[\s\S]*?license:\s*'([^']*)'(?:[\s\S]*?modified:\s*'([^']*)')?[\s\S]*?kind:\s*'([^']+)'[\s\S]*?\}/g;

const glbs = [];
const embeds = [];
const procedural = [];

for (const m of src.matchAll(entryRegex)) {
  const item = {
    id: m[1],
    url: m[2],
    title: m[3] || m[4] || '',
    author: m[5],
    sourceUrl: m[6],
    license: m[7],
    modified: m[8] || '',
    kind: m[9],
  };
  if (item.kind === 'glb') glbs.push(item);
  else if (item.kind === 'embed') embeds.push(item);
  else procedural.push(item);
}

const lines = [
  '# 3D Model, Embed & Audio Credits',
  '',
  'Generated automatically from `src/config/assets.manifest.ts`. Only CC-BY-4.0 `.glb` files and CC0 procedural/audio assets are redistributed in this build.',
  '',
  '## 3D Models (`public/models/`)',
  '',
  '| File | Title | Author | Source URL | License | Modifications |',
  '| --- | --- | --- | --- | --- | --- |',
  ...glbs.map(
    (g) =>
      `| \`${path.basename(g.url)}\` | **${g.title}** | ${g.author} | ${g.sourceUrl} | ${g.license} | ${g.modified || 'none'} |`
  ),
  '',
  '## Procedural Geometry (CC0)',
  '',
  ...procedural.map((p) => `- **${p.title}** (${p.license})`),
  '',
  '## Interactive Embeds',
  '',
  ...embeds.map((e) => `- **${e.title}** by ${e.author} — ${e.sourceUrl} (${e.license})`),
  '',
  '## Audio',
  '',
  '- All sound effects and ambient melodies are synthesized locally via Web Audio API / CC0 buffers.',
  '',
];

const outPath = path.resolve('public', 'models', 'CREDITS.md');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} with ${glbs.length} GLBs, ${procedural.length} procedural, ${embeds.length} embed.`);
