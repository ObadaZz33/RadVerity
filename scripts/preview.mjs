import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import worker from '../dist/server/index.js';

const address = '127.0.0.1';
const port = 5173;
const origin = `http://${address}:${port}`;
const demo = readFileSync(new URL('../examples/cup-loop.json', import.meta.url), 'utf8');

// Render the real report component with a published example. This route exists only in preview.
async function example() {
  const html = await (await worker.fetch(new Request(origin))).text();
  const head = html.slice(0, html.indexOf('<body>'));
  return new Response(
    `${head}<body>
    <main style="padding: 24px; max-width: 1150px; margin: auto">
      <p>Fictional example · <a href="/" style="color:#46dfbb;text-decoration:underline">Open the assessment</a></p>
      <div id="root"></div>
    </main>
    <script src="/report.js"></script>
    <script>
      const props = ${demo.replaceAll('<', '\\u003c')};
      props.onEdit = () => { location.href = '/'; };
      ReactDOM.createRoot(document.getElementById('root')).render(
        React.createElement(window.RadverityReport.View, props)
      );
    </script>
  </body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}

createServer(async (req, res) => {
  try {
    if (req.headers.host !== new URL(origin).host) {
      res.writeHead(403).end();
      return;
    }
    const options = { method: req.method, headers: req.headers };
    if (!['GET', 'HEAD'].includes(req.method)) {
      options.body = Readable.toWeb(req);
      options.duplex = 'half';
    }
    const request = new Request(origin + req.url, options);
    // Pass no environment bindings, even if the shell has provider credentials.
    const response =
      req.url === '/example' && req.method === 'GET' ? await example() : await worker.fetch(request, {}, {});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end('Preview request failed');
  }
}).listen(port, address, () => {
  console.log(`Assessment  ${origin}/\nExample     ${origin}/example`);
});
