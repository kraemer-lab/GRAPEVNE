import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const packages = ['core', 'electron-app', 'nodemapper'].map((name) => {
  const manifest = JSON.parse(readFileSync(join(root, name, 'package.json'), 'utf8'));
  return { name, version: manifest.version, license: manifest.license };
});

const versions = new Set(packages.map((pkg) => pkg.version));
const licenses = new Set(packages.map((pkg) => pkg.license));
const errors = [];

if (versions.size !== 1) {
  errors.push(`Package versions differ: ${packages.map((pkg) => `${pkg.name}=${pkg.version}`).join(', ')}`);
}
if (licenses.size !== 1 || !licenses.has('MIT')) {
  errors.push(`Package licences must all be MIT: ${packages.map((pkg) => `${pkg.name}=${pkg.license ?? 'missing'}`).join(', ')}`);
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(`Versions and licences are consistent: ${packages[0].version}, MIT`);
