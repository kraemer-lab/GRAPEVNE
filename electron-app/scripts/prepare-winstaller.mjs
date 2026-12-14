import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Squirrel.Windows expects vendor/7z.exe, but electron-winstaller ships
// architecture-suffixed copies and relies on its install script to create the
// aliases. Some package managers (including Yarn 4 in CI) do not run that
// script, so create the aliases explicitly before making Windows installers.
if (process.platform === 'win32') {
  const vendor = join('node_modules', 'electron-winstaller', 'vendor');
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const pairs = [
    [`7z-${arch}.exe`, '7z.exe'],
    [`7z-${arch}.dll`, '7z.dll'],
  ];
  for (const [source, target] of pairs) {
    const sourcePath = join(vendor, source);
    const targetPath = join(vendor, target);
    if (!existsSync(targetPath) && existsSync(sourcePath)) {
      copyFileSync(sourcePath, targetPath);
      console.log(`Prepared ${targetPath} from ${source}`);
    }
  }
}
