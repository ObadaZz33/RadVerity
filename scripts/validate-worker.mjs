import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const workerPath = resolve(root, 'dist/server/index.js');
const manifestPath = resolve(root, 'dist/.openai/hosting.json');
assert.ok(statSync(workerPath).isFile(), 'dist/server/index.js must exist');
assert.ok(statSync(workerPath).size > 0, 'worker bundle must not be empty');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
assert.equal(manifest.static, undefined, 'worker manifest must not retain static.directory');
assert.equal(manifest.d1, 'DB', 'report storage requires the DB binding');
const privateConfig = resolve(root, '.openai/hosting.json');
if (existsSync(privateConfig)) {
  const configured = JSON.parse(readFileSync(privateConfig, 'utf8'));
  assert.ok(configured.project_id, 'configure a project ID before publishing');
  assert.equal(manifest.project_id, configured.project_id);
}
if (manifest.d1) {
  const migrationPath = resolve(root, 'dist/.openai/drizzle');
  assert.ok(existsSync(migrationPath), 'D1 worker artifact must include migrations');
  assert.ok(
    readdirSync(migrationPath).some((name) => name.endsWith('.sql')),
    'D1 worker artifact must include a SQL migration',
  );
}
const module = await import(`${pathToFileURL(workerPath).href}?validate=${Date.now()}`);
assert.equal(typeof module.default?.fetch, 'function', 'worker must export a callable default fetch');
const response = await module.default.fetch(new Request('https://radverity.example/'), {}, {});
assert.equal(response.status, 200, 'worker must serve the application root');
assert.match(await response.text(), /id="root"/, 'application root must contain the React mount point');
const html = await (await module.default.fetch(new Request('https://radverity.example/'), {}, {})).text();
assert.match(
  html,
  /<title>Radverity \| رادفيريتي — تقييم الأفكار والابتكار<\/title>/,
  'worker must serve both brand names in the title',
);
assert.match(html, /<meta name="description" content="رادفيريتي \(Radverity\)/);
assert.match(html, /radverity-dark\.jpeg/, 'worker must include the brand artwork');
assert.match(html, /RadverityReport.View/, 'worker must include the detailed report view');
for (const asset of ['/report.js', '/report.css']) {
  const res = await module.default.fetch(new Request(`https://radverity.example${asset}`), {}, {});
  assert.equal(res.status, 200, `worker must serve ${asset}`);
}
console.log('Worker artifact validated.');

assert.match(html, /<link rel="canonical" href="https:\/\/radverity.com\/">/);
const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
assert.equal(schema.name, 'Radverity');
assert.ok(schema.alternateName.includes('رادفيريتي'));
assert.equal(schema.url, 'https://radverity.com/');
const rawBody = html.slice(html.indexOf('<body>')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.match(rawBody, /What is Radverity\?/);
assert.match(rawBody, /أبعاد الابتكار الأربعة/);
assert.match(rawBody, /<h3 id="what-is-radverity-ar">ما هي رادفيريتي؟<\/h3>/);
for (const [path, type, text] of [
  ['/robots.txt', 'text/plain', 'Sitemap: https://radverity.com/sitemap.xml'],
  ['/sitemap.xml', 'application/xml', '<loc>https://radverity.com/</loc>'],
]) {
  const res = await module.default.fetch(new Request(`https://radverity.com${path}`), {}, {});
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('content-type').startsWith(type));
  assert.ok((await res.text()).includes(text));
}
assert.equal(
  (await module.default.fetch(new Request('https://radverity.com/unknown-page'), {}, {})).status,
  404,
);
console.log('SEO metadata, crawlable content, sitemap, robots and 404 validated.');
