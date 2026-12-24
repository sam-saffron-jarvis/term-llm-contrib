import * as esbuild from 'esbuild';
import { readFile, writeFile, copyFile, mkdir, readdir, rm } from 'node:fs/promises';
const dist = 'dist';
await rm(dist, { recursive: true, force: true });
await mkdir(dist);
const get = (path) => readFile(path, 'utf8');
await copyFile('src/host.css', dist + '/host.css');
await copyFile(
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  dist + '/inter.woff2',
);
await esbuild.build({
  entryPoints: ['src/main.js'],
  // Build against the same source as Skills with our own locked dependencies.
  // The shipped dist/ does not require that extension to be installed.
  plugins: [
    {
      name: 'studio-common',
      setup(build) {
        build.onResolve({ filter: /^common\/[a-z]+\.(css|js)$/ }, ({ path }) => ({
          path: path.slice(7),
          namespace: 'studio-common',
        }));
        build.onLoad({ filter: /.*/, namespace: 'studio-common' }, async ({ path }) => ({
          contents: (await get('../term-skills/src/' + path)).replaceAll(
            'SkillsInter',
            'AgentStudioInter',
          ),
          resolveDir: process.cwd(),
          loader: path.endsWith('.css') ? 'text' : 'js',
        }));
      },
    },
  ],
  outdir: dist,
  splitting: true,
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
  loader: { '.css': 'text' },
  define: { 'process.env.NODE_ENV': '"production"' },
});
const notices = new Set();
for (const file of (await readdir('node_modules', { recursive: true })).sort()) {
  if (/\/licen[cs]e(\.txt|\.md)?$/i.test(file) && !/esbuild|@types/.test(file))
    notices.add((await get('node_modules/' + file)).trim());
}
await writeFile(dist + '/NOTICE.txt', [...notices].join('\n\n'));
