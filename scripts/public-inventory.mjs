import fs from 'node:fs/promises';
import path from 'node:path';

// Deliberately enumerate reviewed public files. New assets require an explicit
// inventory change and review; no private export or .env is published by accident.
export const PUBLIC_FILES = Object.freeze([
  'index.html', 'terms.html',
  'assets/Atlas-DHQNhZ1H.js', 'assets/MapView-CtthpP00.js',
  'assets/MapView-qvkd0SPb.css', 'assets/atlas-markers.js',
  'assets/geolocation.js', 'assets/index-C_9D0gYg.js',
  'assets/index-iZUFSccV.css', 'assets/lau-logo.png',
  'assets/maplibre-gl-worker-UMzBwfZH.js', 'assets/pin-interaction.js',
  'assets/visitor-tracking.js',
  'data/directory-version.json', 'data/lebanon-regions.geojson',
  'data/ngos.json', 'data/terrain.json'
]);
export async function assertPublicInventory(root, expected) {
  const files = new Set(expected);
  const dirs = new Set(expected.flatMap(file => {
    const parts = file.split('/');
    return parts.slice(0,-1).map((_, i) => parts.slice(0, i+1).join('/'));
  }));
  const rootStat = await fs.lstat(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) throw Error('Unsafe public root');
  async function walk(relative = '') {
    for (const entry of await fs.readdir(path.join(root, relative), {withFileTypes:true})) {
      const name = relative ? relative + '/' + entry.name : entry.name;
      if (entry.isSymbolicLink()) throw Error('Symlinks are not publishable: ' + name);
      if (entry.isDirectory()) {
        if (!dirs.has(name)) throw Error('Unexpected public directory: ' + name);
        await walk(name);
      } else if (!entry.isFile() || !files.delete(name)) {
        throw Error('Unexpected public file: ' + name);
      }
    }
  }
  await walk();
  if (files.size) throw Error('Missing public files: ' + [...files].join(', '));
}
