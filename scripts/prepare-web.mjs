import { cp, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'vite';

const root = process.cwd();
const output = path.join(root, 'www');
async function exists(target) { try { await stat(target); return true; } catch { return false; } }
for (const name of ['index.html', 'vite.config.js', 'package.json']) {
  if (!(await exists(path.join(root, name)))) throw new Error(`Falta el archivo requerido: ${name}`);
}
for (const name of ['assets', 'css', 'src']) {
  if (!(await exists(path.join(root, name)))) throw new Error(`Falta la carpeta requerida: ${name}/`);
}
await build({ configFile: path.join(root, 'vite.config.js') });
await mkdir(path.join(output, 'assets'), { recursive: true });
for (const name of ['icon.svg', 'numi-character.png']) await cp(path.join(root, 'assets', name), path.join(output, 'assets', name));
for (const name of ['manifest.webmanifest', 'sw.js']) {
  if (await exists(path.join(root, name))) await cp(path.join(root, name), path.join(output, name));
}
console.log('NUMI: aplicación web compilada y preparada en ./www.');
