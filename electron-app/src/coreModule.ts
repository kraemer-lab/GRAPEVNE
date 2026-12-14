import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

type CoreModule = Record<string, (...args: any[]) => any>;

let corePromise: Promise<CoreModule> | null = null;

const candidates = () => [
  path.join(__dirname, '..', 'core', 'dist', 'index.js'),
  path.join(__dirname, '..', '..', 'core', 'dist', 'index.js'),
];

export const Core = (): Promise<CoreModule> => {
  if (!corePromise) {
    const modulePath = candidates().find((candidate) => fs.existsSync(candidate));
    if (!modulePath) {
      return Promise.reject(new Error('Unable to locate the GRAPEVNE core build'));
    }
    corePromise = import(pathToFileURL(modulePath).href) as Promise<CoreModule>;
  }
  return corePromise;
};
