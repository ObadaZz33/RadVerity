// Package the separate Workers AI service without including the site or its credentials.
import { build } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  build: {
    lib: { entry: resolve(root, 'cloudflare/analysis.js'), formats: ['es'] },
    target: 'es2022',
    write: false,
    minify: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const [chunk] = (Array.isArray(result) ? result[0] : result).output;
if (chunk.type !== 'chunk' || chunk.imports.length || chunk.dynamicImports.length) {
  throw new Error('Expected a self-contained AI worker');
}
const output = resolve(root, 'dist/analysis');
mkdirSync(output, { recursive: true });
writeFileSync(resolve(output, 'analysis.js'), chunk.code);
console.log('Built dist/analysis/analysis.js');
