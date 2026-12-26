import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { renderClient } from './render-client.mjs';
import { build as viteBuild } from 'vite';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const client = join(dist, 'client');
const server = join(dist, 'server');

rmSync(dist, { recursive: true, force: true });
mkdirSync(client, { recursive: true });
cpSync(join(root, 'public-site'), client, { recursive: true });
renderClient(root, client);
cpSync(join(root, 'public', 'favicon.svg'), join(client, 'favicon.svg'));

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const files = [];
const walk = (directory) => {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
};
walk(client);
const assets = Object.fromEntries(
  files.map((path) => {
    const key = `/${relative(client, path).split(sep).join('/')}`;
    return [
      key,
      {
        base64: readFileSync(path).toString('base64'),
        contentType: contentTypes[extname(path).toLowerCase()] || 'application/octet-stream',
      },
    ];
  }),
);

mkdirSync(server, { recursive: true });
const virtualAssets = '\0virtual:radverity-assets';
await viteBuild({
  root,
  configFile: false,
  publicDir: false,
  plugins: [
    {
      name: 'radverity-assets',
      resolveId(id) {
        return id === 'virtual:radverity-assets' ? virtualAssets : null;
      },
      load(id) {
        return id === virtualAssets ? `export default ${JSON.stringify(assets)};` : null;
      },
    },
  ],
  build: {
    target: 'es2022',
    outDir: 'dist/server',
    emptyOutDir: false,
    minify: true,
    lib: {
      entry: resolve(root, 'worker/index.js'),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});

mkdirSync(join(dist, '.openai'), { recursive: true });
const privateConfig = join(root, '.openai', 'hosting.json');
const manifest = existsSync(privateConfig) ? privateConfig : join(root, 'hosting.example.json');
cpSync(manifest, join(dist, '.openai', 'hosting.json'));
if (existsSync(join(root, 'drizzle'))) {
  cpSync(join(root, 'drizzle'), join(dist, '.openai', 'drizzle'), { recursive: true });
}
console.log(`Built worker with ${files.length} embedded client assets.`);
