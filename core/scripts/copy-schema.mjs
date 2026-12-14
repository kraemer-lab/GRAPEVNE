import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');

const schemaSource = join(root, 'schema');
const schemaTarget = join(here, '..', 'schema');
mkdirSync(schemaTarget, { recursive: true });
cpSync(schemaSource, schemaTarget, { recursive: true });

const runtimeSource = join(root, 'runtime');
const runtimeTarget = join(here, '..', 'runtime');
mkdirSync(runtimeTarget, { recursive: true });
cpSync(runtimeSource, runtimeTarget, { recursive: true });
