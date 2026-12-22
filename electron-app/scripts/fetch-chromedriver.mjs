#!/usr/bin/env node
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { downloadArtifact } from '@electron/get';
import JSZip from 'jszip';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(scriptDir, '..');
const electronManifest = JSON.parse(
  await fs.readFile(path.join(appDir, 'node_modules', 'electron', 'package.json'), 'utf8'),
);
const targetDir = path.join(appDir, 'node_modules', '.cache', 'chromedriver');

const zipPath = await downloadArtifact({
  version: electronManifest.version,
  artifactName: 'chromedriver',
  platform: process.env.npm_config_platform || process.platform,
  arch: process.env.npm_config_arch || process.arch,
  quiet: true,
});

const zip = await JSZip.loadAsync(await fs.readFile(zipPath));
let extractedDriver = false;
for (const entry of Object.values(zip.files)) {
  if (entry.dir) continue;

  const relative = entry.name.replaceAll('\\', '/');
  const destination = path.resolve(targetDir, ...relative.split('/'));
  if (destination !== targetDir && !destination.startsWith(`${targetDir}${path.sep}`)) {
    throw new Error(`Refusing to extract outside ${targetDir}: ${entry.name}`);
  }

  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, await entry.async('nodebuffer'));

  const name = path.basename(destination);
  if (name === 'chromedriver' || name === 'chromedriver.exe') {
    if (process.platform !== 'win32') await fs.chmod(destination, 0o755);
    extractedDriver = true;
  }
}

if (!extractedDriver) {
  throw new Error(`Chromedriver executable not found in ${zipPath}`);
}

console.log(`Extracted Chromedriver ${electronManifest.version} to ${targetDir}`);
