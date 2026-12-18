import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('public/widget', { recursive: true, force: true });
await mkdir('public/widget', { recursive: true });
await cp('widget/assets', 'public/widget', { recursive: true });

const options = { bundle: true, minify: true, target: 'es2020', logLevel: 'info' };
await build({
  ...options,
  entryPoints: ['widget/src/loader.ts'],
  outfile: 'public/widget/loader.js',
  loader: { '.css': 'text', '.html': 'text' },
});
await build({
  ...options,
  entryPoints: ['widget/src/runner.ts', 'widget/src/target.ts'],
  outdir: 'public/widget',
  format: 'esm',
  splitting: true,
});

const license = await readFile('node_modules/valibot/LICENSE.md', 'utf8');
await writeFile(
  'public/widget/LICENSES.txt',
  license + '\nqrcode-generator\nCopyright (c) 2009 Kazuhiko Arase\n' + license.slice(license.indexOf('Permission is hereby')),
);
