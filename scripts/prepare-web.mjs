import { cp, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const output = path.join(root, 'www');

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

const requiredFiles = ['index.html'];
const requiredDirectories = ['assets', 'css', 'src'];

for (const name of requiredFiles) {
  if (!(await exists(path.join(root, name)))) {
    throw new Error(`Falta el archivo requerido: ${name}`);
  }
}

for (const name of requiredDirectories) {
  const target = path.join(root, name);
  if (!(await exists(target))) {
    throw new Error(`Falta la carpeta requerida: ${name}/`);
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const name of requiredFiles) {
  await cp(path.join(root, name), path.join(output, name));
}

for (const name of requiredDirectories) {
  await cp(path.join(root, name), path.join(output, name), { recursive: true });
}

// Estos dos archivos son opcionales para el empaquetado nativo.
for (const name of ['manifest.webmanifest', 'sw.js']) {
  if (await exists(path.join(root, name))) {
    await cp(path.join(root, name), path.join(output, name));
  }
}

console.log('NUMI: recursos web preparados en ./www para Capacitor.');
