import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const targetDir = join(root, 'resources', 'micromamba');

const platform = process.platform;
const arch = process.arch;
const keys = {
  'darwin-arm64': 'micromamba-osx-arm64',
  'darwin-x64': 'micromamba-osx-64',
  'linux-x64': 'micromamba-linux-64',
  'linux-arm64': 'micromamba-linux-aarch64',
  'win32-x64': 'micromamba-win-64.exe',
};
const key = `${platform}-${arch}`;
const artifact = keys[key];
if (!artifact) {
  throw new Error(`Unsupported micromamba platform: ${key}`);
}

const filename = platform === 'win32' ? 'micromamba.exe' : 'micromamba';
const target = join(targetDir, filename);
if (existsSync(target) && process.env.GRAPEVNE_FORCE_MICROMAMBA_FETCH !== '1') {
  console.log(`micromamba already present: ${target}`);
  process.exit(0);
}

const version = process.env.GRAPEVNE_MICROMAMBA_VERSION ?? '2.10.0-0';
const checksumName = platform === 'win32' ? 'micromamba-win-64.sha256' : `${artifact}.sha256`;
const base = `https://github.com/mamba-org/micromamba-releases/releases/download/${version}`;

const download = async (url) => {
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`Unable to download ${url}: HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
};

mkdirSync(targetDir, { recursive: true });
console.log(`Downloading micromamba ${version}: ${base}/${artifact}`);
const [binary, checksumBytes] = await Promise.all([
  download(`${base}/${artifact}`),
  download(`${base}/${checksumName}`),
]);
const expected = checksumBytes.toString('utf8').trim().split(/\s+/)[0].toLowerCase();
const actual = createHash('sha256').update(binary).digest('hex');
if (actual !== expected) {
  throw new Error(`micromamba checksum mismatch: expected ${expected}, got ${actual}`);
}
writeFileSync(target, binary);
if (platform !== 'win32') chmodSync(target, 0o755);
console.log(`Wrote ${target} (${binary.length} bytes, sha256 ${actual})`);
