import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export async function assetIntegrity(file) {
  return 'sha384-' + createHash('sha384').update(await fs.readFile(file)).digest('base64');
}
export async function addEntryIntegrity(root, basePath, versions) {
  const file = path.join(root, 'index.html');
  let html = await fs.readFile(file, 'utf8');
  for (const [original, attribute] of [['index-C_9D0gYg.js','src'], ['index-iZUFSccV.css','href']]) {
    const name = versions.get(original);
    if (!name) throw Error('Missing entry asset version');
    const needle = attribute + '="' + basePath + 'assets/' + name + '"';
    if (html.split(needle).length !== 2) throw Error('Expected one entry asset reference');
    const integrity = await assetIntegrity(path.join(root,'assets',name));
    html = html.replace(needle, needle + ' integrity="' + integrity + '"');
  }
  await fs.writeFile(file, html);
}
