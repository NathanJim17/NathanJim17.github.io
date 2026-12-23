// Every relative link, image, video, font and #anchor in dist/ must exist. Run after `npm run build`.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve('dist');
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));
const bad = [];
let checked = 0;
for (const page of files(root).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(page, 'utf8');
  const refs = [
    ...html.matchAll(/(?:href|src|poster|srcset)="([^"]+)"/g),
    ...html.matchAll(/url\(([^)"'#]+\.\w+)\)/g),
    ...html.matchAll(/(?:from |import\(|fetch\()'([^']+)'/g),
  ].map((m) => m[1]);
  for (const ref of new Set(refs)) {
    if (/^(https?:|mailto:|data:)/.test(ref)) continue;
    checked++;
    const [path, hash] = ref.split('#');
    let target = path ? resolve(dirname(page), path) : page;
    if (path === '' && !hash) { if (!/>Résumé</.test(html)) bad.push(`${page}: empty link`); continue; }
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
    if (!target.startsWith(root) || !existsSync(target)) bad.push(`${page}: ${ref} is missing`);
    else if (hash && !readFileSync(target, 'utf8').includes(`id="${hash}"`)) bad.push(`${page}: ${ref} has no matching id`);
  }
}
console.log(`${checked} links and files checked, ${bad.length} broken`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
