import { build } from 'esbuild';
import { readFile, writeFile, rm, mkdir, copyFile } from 'node:fs/promises';
const outdir = 'dist';
await rm(outdir, { force: true, recursive: true });
await mkdir(outdir);
await build({
  entryPoints: ['src/main.js'],
  outdir,
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: true,
  jsx: 'automatic',
  jsxImportSource: 'preact',
  target: 'es2022',
  loader: { '.css': 'text' },
});
await copyFile('src/host.css', outdir + '/host.css');
await writeFile(outdir + '/NOTICE.txt', await readFile('node_modules/preact/LICENSE'));
