import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Keep the artwork as separate, reviewable files in Git. Only the studio's
// import format needs data URLs, so assemble those locally on demand.
const template = JSON.parse(readFileSync(new URL('template.json', import.meta.url), 'utf8'));
const types = { jpg: 'jpeg', png: 'png', webp: 'webp' };
for (const poster of template.flyers) {
  const file = /^posters\/[a-z0-9-]+\.(jpg|png|webp)$/.exec(poster.src);
  if (!file) throw new Error(`Invalid poster path: ${poster.src}`);
  const data = readFileSync(new URL(poster.src, import.meta.url));
  poster.src = `data:image/${types[file[1]]};base64,${data.toString('base64')}`;
}
const output = new URL('import.json', import.meta.url);
writeFileSync(output, JSON.stringify(template));
console.log(`${template.flyers.length} 张海报已打包到 ${fileURLToPath(output)}`);
