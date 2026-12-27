import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const manifestPath = path.join(process.cwd(), 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest;
try { manifest = await readFile(manifestPath, 'utf8'); }
catch { console.log('NUMI: no se encontró AndroidManifest.xml; se omite el ajuste nativo.'); process.exit(0); }
const permissions = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM'
];
for (const permission of permissions) {
  if (!manifest.includes(`android:name="${permission}"`)) {
    manifest = manifest.replace(/<application\b/, `    <uses-permission android:name="${permission}" />\n\n    <application`);
  }
}
await writeFile(manifestPath, manifest, 'utf8');
console.log('NUMI: permisos de notificaciones configurados en AndroidManifest.xml.');
